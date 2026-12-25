#!/usr/bin/env python3
"""Bitburner Remote API bridge (Python 3.10+; read-only by default).

Install: create a dedicated Python virtual environment and install
         "websockets>=15,<17" inside it (see README.md, optional bridge).
Setup:   <venv-python> tools/remote-api-bridge.py --init
Run:     <venv-python> tools/remote-api-bridge.py
Game:    Options > Remote API > hostname 127.0.0.1, configured port > Connect

Config lives outside the source checkout by default. Change its sources list
to export any approved game text/JSON files. The bridge reads existing files;
it does not launch scripts or change the game unless explicitly started with
--deploy. See the README for the separate workshop test profile.

To opt in to cloud access, create an INITIALIZED private GitHub repository,
install GitHub CLI and authenticate locally (gh auth login), then set
"github_repo" in the config to "owner/private-repository". Only the configured
files are published, at the repo root. Public/internal repos are rejected.
No credentials, runtime reports or user-specific repo names belong in source.
"""
import argparse
import asyncio
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time
from urllib.parse import quote
from websockets.asyncio.server import serve
from websockets.exceptions import ConnectionClosed

DEFAULT_CONFIG = Path.home() / ".bitburner-bridge" / "config.json"
DEFAULTS = {
    "port": 12526,
    "interval_seconds": 60,
    "output_directory": "reports",
    "github_repo": None,
    "sources": [
        {
            "server": "home",
            "filename": "/data/manager/ai-diagnostic.json",
            "name": "ai-diagnostic.json",
            "format": "json",
        }
    ],
}
NAME = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,127}")
REPO = re.compile(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+")


def read_config(path):
    cfg = json.loads(path.read_text(encoding="utf-8-sig"))
    if not isinstance(cfg, dict):
        raise ValueError("Config must be a JSON object.")
    port = cfg.get("port", 12526)
    interval = cfg.get("interval_seconds", 60)
    if type(port) is not int or not 1024 <= port <= 65535:
        raise ValueError("port must be an integer from 1024 to 65535.")
    if type(interval) is not int or interval < 10:
        raise ValueError("interval_seconds must be an integer of at least 10.")
    sources = cfg.get("sources")
    if not isinstance(sources, list):
        raise ValueError("sources must be a list.")
    names = set()
    for source in sources:
        if not isinstance(source, dict):
            raise ValueError("Each source must be an object.")
        name = source.get("name")
        filename = source.get("filename")
        server = source.get("server", "home")
        if not isinstance(name, str) or not NAME.fullmatch(name) or name.lower() in names:
            raise ValueError("Source names must be unique, simple local filenames.")
        # NTFS reserves these device filenames, including with extensions.
        if re.fullmatch(r"(?i)(con|prn|aux|nul|com[1-9]|lpt[1-9])", name.split(".")[0]) or name.endswith("."):
            raise ValueError("Invalid Windows-compatible source name: " + name)
        if not isinstance(filename, str) or not filename or not isinstance(server, str) or not server:
            raise ValueError("Each source requires a remote filename and server.")
        if source.get("format", "text") not in ("text", "json"):
            raise ValueError("Source format must be text or json.")
        names.add(name.lower())
    repo = cfg.get("github_repo")
    if repo is not None and (not isinstance(repo, str) or not REPO.fullmatch(repo)):
        raise ValueError("github_repo must be null or owner/repository.")
    output = cfg.get("output_directory", "reports")
    if not isinstance(output, str) or not output:
        raise ValueError("output_directory must be a path.")
    deployment = cfg.get("deployment")
    origins = cfg.get("allowed_origins")
    if origins is not None and (not isinstance(origins, list) or not origins or
                                any(not isinstance(x, str) or not x or x == "*" for x in origins)):
        raise ValueError("allowed_origins must contain explicit WebSocket origins.")
    if deployment is not None:
        validate_deployment(deployment)
        if names & {"deployment-state.json", "deployment-backups"}:
            raise ValueError("Report names conflict with deployment state or backups.")
        if not origins:
            raise ValueError("Deployment requires explicit allowed_origins.")
    if not sources and deployment is None:
        raise ValueError("Configure at least one source or a deployment.")
    if not sources and repo:
        raise ValueError("Private publication requires report sources.")
    return port, interval, (path.parent / Path(output).expanduser()).resolve(), repo, sources, deployment, origins


def validate_deployment(cfg):
    if not isinstance(cfg, dict) or not isinstance(cfg.get("repository"), str) or not REPO.fullmatch(cfg["repository"]):
        raise ValueError("deployment.repository must be owner/repository.")
    ref = cfg.get("ref", "main")
    if not isinstance(ref, str) or not ref or len(ref) > 200:
        raise ValueError("deployment.ref must be a branch, tag or commit.")
    files = cfg.get("files")
    if not isinstance(files, list) or not files or len(files) > 200:
        raise ValueError("deployment.files must contain 1 to 200 explicit mappings.")
    targets = set()
    for entry in files:
        if not isinstance(entry, dict):
            raise ValueError("Each deployment mapping must be an object.")
        source, target = entry.get("source"), entry.get("target")
        if (not isinstance(source, str) or any(not NAME.fullmatch(part) or part in (".", "..") for part in source.split("/"))
                or not source.endswith(".js")):
            raise ValueError("Deployment sources must be repository JavaScript paths.")
        if (not isinstance(target, str) or not NAME.fullmatch(target) or not target.endswith(".js")
                or target.lower() in targets or re.fullmatch(r"(?i)(con|prn|aux|nul|com[1-9]|lpt[1-9])", target.split(".")[0])):
            raise ValueError("Deployment targets must be unique simple JavaScript filenames.")
        targets.add(target.lower())



def git_blob_sha(content):
    return hashlib.sha1(b"blob " + str(len(content)).encode() + b"\0" + content).hexdigest()


def atomic_write(path, content):
    if path.is_file() and path.read_bytes() == content:
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, temp = tempfile.mkstemp(prefix=".bridge-", dir=path.parent)
    try:
        with os.fdopen(fd, "wb") as stream:
            stream.write(content)
        os.replace(temp, path)
    finally:
        Path(temp).unlink(missing_ok=True)
    return True


def gh_api(endpoint, body=None):
    command = ["gh", "api", "--hostname", "github.com", endpoint]
    if body is not None:
        command += ["--method", "PUT", "--input", "-"]
    process = subprocess.run(
        command, input=json.dumps(body) if body is not None else None,
        text=True, encoding="utf-8", capture_output=True, timeout=45, check=False,
    )
    if process.returncode:
        raise RuntimeError("GitHub CLI request failed; check authentication, permissions and repo setup.")
    return json.loads(process.stdout)


def publish(repo, name, content):
    # Check privacy on every changed publication. Never publish to public repos.
    meta = gh_api("repos/" + repo)
    if meta.get("private") is not True or meta.get("visibility") != "private":
        raise RuntimeError("Publishing refused: repository must be private.")
    base = "repos/" + repo + "/contents"
    listing = gh_api(base)
    if not isinstance(listing, list):
        raise RuntimeError("Expected an initialized repository.")
    existing = next((entry for entry in listing if entry.get("name") == name), None)
    if existing and existing.get("type") != "file":
        raise RuntimeError("Destination is not a regular file.")
    if existing and existing.get("sha") == git_blob_sha(content):
        return False
    body = {
        "message": "Update Bitburner snapshot: " + name,
        "content": base64.b64encode(content).decode("ascii"),
    }
    if existing:
        body["sha"] = existing["sha"]
    gh_api(base + "/" + name, body)
    return True


class RemoteAPI:
    def __init__(self, socket):
        self.socket = socket
        self.request_id = 0

    async def request(self, method, params):
        self.request_id += 1
        request = {"jsonrpc": "2.0", "id": self.request_id, "method": method, "params": params}
        await self.socket.send(json.dumps(request))
        response = json.loads(await asyncio.wait_for(self.socket.recv(), timeout=20))
        if not isinstance(response, dict) or response.get("id") != self.request_id:
            raise RuntimeError("Unexpected Remote API response.")
        if "error" in response:
            raise RuntimeError("Game rejected " + method + " for " + str(params.get("filename", params.get("server"))))
        return response.get("result")

    async def get_file(self, server, filename):
        result = await self.request("getFile", {"server": server, "filename": filename})
        if not isinstance(result, str):
            raise RuntimeError("Invalid file content.")
        return result

    async def list_files(self):
        result = await self.request("getFileNames", {"server": "home"})
        if not isinstance(result, list) or any(not isinstance(x, str) for x in result):
            raise RuntimeError("Invalid file listing.")
        # Bitburner may report absolute filenames; deployment targets are root files.
        return {name.removeprefix("/"): name for name in result}

    async def push_file(self, filename, content):
        result = await self.request("pushFile", {"server": "home", "filename": filename, "content": content})
        if result != "OK":
            raise RuntimeError("Game did not acknowledge deployment.")


def fetch_deployment(cfg):
    base = "repos/" + cfg["repository"]
    commit = gh_api(base + "/commits/" + quote(cfg.get("ref", "main"), safe="")).get("sha")
    if not isinstance(commit, str) or not re.fullmatch(r"[0-9a-f]{40}", commit):
        raise RuntimeError("Could not resolve deployment to a commit.")
    files = []
    for entry in cfg["files"]:
        meta = gh_api(base + "/contents/" + quote(entry["source"], safe="/") + "?ref=" + commit)
        if meta.get("type") != "file" or meta.get("encoding") != "base64":
            raise RuntimeError("Expected a regular, base64-encoded source file.")
        data = base64.b64decode("".join(meta["content"].split()), validate=True)
        if len(data) > 1024 * 1024 or git_blob_sha(data) != meta.get("sha"):
            raise RuntimeError("Source hash/size validation failed: " + entry["source"])
        files.append((entry["target"], data.decode("utf-8")))
    return commit, files


async def deploy_files(api, cfg, output, action):
    commit, files = await asyncio.to_thread(fetch_deployment, cfg)
    print("Deployment source: " + cfg["repository"] + " @ " + commit, flush=True)
    state_path = output / "deployment-state.json"
    state = json.loads(state_path.read_text(encoding="utf-8")) if state_path.exists() else {}
    if not isinstance(state, dict) or any(not isinstance(k, str) or not isinstance(v, str) or
                                          not re.fullmatch(r"[0-9a-f]{40}", v) for k, v in state.items()):
        raise RuntimeError("Invalid deployment state; refusing to write.")
    # Preflight all files first; distinguish a missing file from a failed getFile.
    listing = await api.list_files()
    plans = []
    for target, desired in files:
        current = await api.get_file("home", listing[target]) if target in listing else None
        key = cfg["repository"] + ":" + target
        digest = git_blob_sha(desired.encode("utf-8"))
        current_hash = git_blob_sha(current.encode("utf-8")) if current is not None else None
        if current == desired:
            status = "CURRENT"
        elif current is None:
            status = "NEW"
        elif state.get(key) == current_hash:
            status = "UPDATE"
        else:
            status = "PROTECTED"
        plans.append((status, key, target, current, desired, digest))
        print(f"{status:9} {target}", flush=True)
    if action == "dry-run":
        print("Dry run only: no game files or deployment state written.", flush=True)
        return
    backup = output / "deployment-backups" / str(time.time_ns())
    for status, key, target, current, desired, digest in plans:
        if status == "PROTECTED":
            continue
        if status in ("NEW", "UPDATE"):
            # Recheck before each write; Remote API has no compare-and-swap.
            latest = await api.list_files()
            observed = await api.get_file("home", latest[target]) if target in latest else None
            if observed != current:
                print("PROTECTED " + target + " changed after preflight", flush=True)
                continue
            if current is not None:
                atomic_write(backup / target, current.encode("utf-8"))
            await api.push_file(target, desired)
            latest = await api.list_files()
            if target not in latest or await api.get_file("home", latest[target]) != desired:
                raise RuntimeError("Deployment read-back verification failed: " + target)
        state[key] = digest
        atomic_write(state_path, (json.dumps(state, indent=2, sort_keys=True) + "\n").encode("utf-8"))
    print("Deployment completed; protected files left untouched. No scripts started.", flush=True)


async def read_source(api, source):
    text = await api.get_file(source.get("server", "home"), source["filename"])
    if source.get("format", "text") == "json":
        json.loads(text)  # Refuse malformed/incomplete JSON rather than overwrite last good file.
    return text.encode("utf-8")


async def run_bridge(port, interval, output, repo, sources, deployment=None, origins=None, action=None):
    connected = False
    deployment_attempted = False
    published = {}
    if repo:
        # Fail before accepting a game connection if configured destination isn't private.
        meta = await asyncio.to_thread(gh_api, "repos/" + repo)
        if meta.get("private") is not True or meta.get("visibility") != "private":
            raise RuntimeError("Publishing refused: repository must be private.")

    async def handle(socket):
        nonlocal connected, deployment_attempted
        if connected:
            await socket.close(code=1013, reason="Already connected")
            return
        connected = True
        print("Game connected.", flush=True)
        api = RemoteAPI(socket)
        try:
            if action and not deployment_attempted:
                deployment_attempted = True
                try:
                    await deploy_files(api, deployment, output, action)
                except (ConnectionClosed, asyncio.TimeoutError):
                    raise
                except Exception as error:
                    print("Deployment failed; restart to retry: " + str(error), flush=True)
            while True:
                for source in sources:
                    name = source["name"]
                    try:
                        content = await read_source(api, source)
                    except (ConnectionClosed, asyncio.TimeoutError):
                        raise
                    except Exception as error:
                        print(f"{name}: read failed ({error})", flush=True)
                        continue
                    try:
                        if await asyncio.to_thread(atomic_write, output / name, content):
                            print(f"Saved {name} ({len(content):,} bytes)", flush=True)
                        if repo:
                            digest = git_blob_sha(content)
                            if published.get(name) != digest:
                                changed = await asyncio.to_thread(publish, repo, name, content)
                                published[name] = digest
                                print(f"{name}: {'published' if changed else 'already current'}", flush=True)
                    except Exception as error:
                        print(f"{name}: export failed ({error})", flush=True)
                # Detect closed connections during the sleep rather than holding
                # the only connection slot until the next polling interval.
                try:
                    await asyncio.wait_for(socket.wait_closed(), timeout=interval)
                    break
                except asyncio.TimeoutError:
                    pass
        except ConnectionClosed:
            pass
        except asyncio.TimeoutError:
            print("Game response timed out; reconnect.", flush=True)
            await socket.close(code=1011, reason="RPC timeout")
        finally:
            connected = False
            print("Game disconnected.", flush=True)

    async with serve(handle, "127.0.0.1", port, max_size=16 * 1024 * 1024, origins=origins):
        print(f"Listening on 127.0.0.1:{port}; output: {output}", flush=True)
        print("Private GitHub publishing: " + (repo or "disabled"), flush=True)
        print("Deployment: " + (action or "disabled"), flush=True)
        await asyncio.Future()


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--config", type=Path, default=DEFAULT_CONFIG, help="Path to external JSON configuration")
    parser.add_argument("--init", action="store_true", help="Create starter configuration and exit")
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--dry-run", action="store_true", help="Preview configured deployment on next connection")
    modes.add_argument("--deploy", action="store_true", help="Deploy configured files once on next connection")
    args = parser.parse_args()
    path = args.config.expanduser().resolve()
    try:
        if args.init:
            if args.dry_run or args.deploy:
                parser.error("--init cannot be combined with deployment modes.")
            path.parent.mkdir(parents=True, exist_ok=True)
            with path.open("x", encoding="utf-8") as stream:
                json.dump(DEFAULTS, stream, indent=2)
                stream.write("\n")
            print("Created config: " + str(path))
            return
        if not path.is_file():
            parser.error("Config not found. Run with --init first.")
        config = read_config(path)
        action = "dry-run" if args.dry_run else "deploy" if args.deploy else None
        if action and config[5] is None:
            parser.error("Configure deployment before using --dry-run or --deploy.")
        asyncio.run(run_bridge(*config, action=action))
    except KeyboardInterrupt:
        pass
    except (OSError, ValueError, RuntimeError, subprocess.SubprocessError) as error:
        parser.exit(1, str(error) + "\n")


if __name__ == "__main__":
    main()
