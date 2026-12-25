import asyncio
import base64
import contextlib
import importlib.util
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("bridge", Path(__file__).with_name("remote-api-bridge.py"))
bridge = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bridge)

class FakeAPI:
    def __init__(self, files=None):
        self.files = dict(files or {})
        self.writes = []
    async def list_files(self):
        return {k: k for k in self.files}
    async def get_file(self, server, filename):
        return self.files[filename]
    async def push_file(self, filename, content):
        self.writes.append(filename)
        self.files[filename] = content

class DeploymentTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.output = Path(self.temp.name)
        self.cfg = {"repository": "example/workshop", "files": [{"source":"a.js","target":"a.js"}]}
        self.desired = [("a.js", "new")]
    async def invoke(self, api, mode="deploy"):
        with patch.object(bridge,"fetch_deployment",return_value=("a"*40,self.desired)), contextlib.redirect_stdout(io.StringIO()):
            await bridge.deploy_files(api,self.cfg,self.output,mode)
    async def test_dry_run_writes_nothing(self):
        api = FakeAPI()
        await self.invoke(api,"dry-run")
        self.assertEqual(api.writes, [])
        self.assertEqual(list(self.output.iterdir()), [])
    async def test_new_update_backup_and_edited_protection(self):
        api = FakeAPI({"unrelated.js":"keep"})
        await self.invoke(api)
        self.assertEqual(api.files["a.js"], "new")
        self.desired = [("a.js", "second")]
        await self.invoke(api)
        self.assertEqual(api.files["a.js"], "second")
        backups = list((self.output/"deployment-backups").glob("*/a.js"))
        self.assertEqual([p.read_text() for p in backups], ["new"])
        api.files["a.js"] = "learner edit"
        self.desired = [("a.js", "third")]
        await self.invoke(api)
        self.assertEqual(api.files["a.js"], "learner edit")
        self.assertEqual(api.writes, ["a.js","a.js"])
        self.assertEqual(api.files["unrelated.js"], "keep")
    async def test_untracked_existing_is_protected_and_identical_adopted(self):
        api = FakeAPI({"a.js":"learner edit"})
        await self.invoke(api)
        self.assertEqual(api.writes, [])
        api.files["a.js"] = "new"
        await self.invoke(api)
        self.assertEqual(api.writes, [])
        self.desired = [("a.js","second")]
        await self.invoke(api)
        self.assertEqual(api.writes, ["a.js"])
    async def test_readback_failure_preserves_previous_state(self):
        api = FakeAPI()
        async def no_write(filename, content):
            return
        api.push_file = no_write
        with self.assertRaisesRegex(RuntimeError,"verification failed"):
            await self.invoke(api)
        self.assertFalse((self.output/"deployment-state.json").exists())
    async def test_preflight_race_is_protected(self):
        api = FakeAPI()
        calls = 0
        async def listing():
            nonlocal calls
            calls += 1
            if calls == 2:
                api.files["a.js"] = "new learner file"
            return {k:k for k in api.files}
        api.list_files = listing
        await self.invoke(api)
        self.assertEqual(api.writes, [])
    async def test_invalid_state_fails_closed(self):
        api = FakeAPI()
        (self.output/"deployment-state.json").write_text('{"bad":null}')
        with self.assertRaisesRegex(RuntimeError,"Invalid deployment state"):
            await self.invoke(api)
        self.assertEqual(api.writes, [])

class ConfigTests(unittest.TestCase):
    def test_legacy_diagnostics_config(self):
        with tempfile.TemporaryDirectory() as folder:
            file = Path(folder)/"config.json"
            file.write_text(json.dumps(bridge.DEFAULTS))
            config = bridge.read_config(file)
            self.assertEqual(config[0],12526)
            self.assertIsNone(config[5])
            self.assertIsNone(config[6])
    def test_workshop_config_and_origin_required(self):
        example = Path(__file__).with_name("remote-api-workshop.example.json")
        self.assertEqual(bridge.read_config(example)[0],12527)
        cfg = json.loads(example.read_text())
        del cfg["allowed_origins"]
        with tempfile.TemporaryDirectory() as folder:
            file = Path(folder)/"config.json"
            file.write_text(json.dumps(cfg))
            with self.assertRaisesRegex(ValueError,"origins"):
                bridge.read_config(file)
    def test_unsafe_mappings_rejected(self):
        for target in ("../escape.js","CON.js","a.exe","data/a.js"):
            with self.assertRaises(ValueError):
                bridge.validate_deployment({"repository":"x/y","files":[{"source":"a.js","target":target}]})
    def test_pins_and_checks_content(self):
        config = {"repository":"x/y","ref":"feature/lesson","files":[{"source":"dir/a.js","target":"a.js"}]}
        data = b"export async function main(ns) {}"
        replies = [{"sha":"a"*40},{"type":"file","encoding":"base64","content":base64.b64encode(data).decode(),"sha":bridge.git_blob_sha(data)}]
        with patch.object(bridge,"gh_api",side_effect=replies) as gh:
            commit,files=bridge.fetch_deployment(config)
        self.assertEqual(commit,"a"*40)
        self.assertEqual(files,[("a.js",data.decode())])
        self.assertIn("feature%2Flesson",gh.call_args_list[0].args[0])
        self.assertTrue(gh.call_args_list[1].args[0].endswith("?ref="+"a"*40))
        replies[1]["sha"]="b"*40
        with patch.object(bridge,"gh_api",side_effect=replies), self.assertRaisesRegex(RuntimeError,"hash"):
            bridge.fetch_deployment(config)

if __name__ == "__main__":
    unittest.main()
