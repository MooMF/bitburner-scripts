#!/usr/bin/env python3
"""Read-only Bitburner Remote API bridge (Python 3.10+).

Install: create a dedicated Python virtual environment and install
         "websockets>=15,<17" inside it (see README.md, optional bridge).
Setup:   <venv-python> tools/remote-api-bridge.py --init
Run:     <venv-python> tools/remote-api-bridge.py
Game:    Options > Remote API > hostname 127.0.0.1, configured port > Connect

Config lives outside the source checkout by default. Change its sources list
to export any approved game text/JSON files. The bridge reads existing files;
it does not launch scripts or change the game.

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
    if not isinstance(sources, list) or not sources:
        raise ValueError("Configure at least one source.")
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
    return port, interval, (path.parent / Path(output).expanduser()).resolve(), repo, sources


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

    async def get_file(self, server, filename):
        self.request_id += 1
        request = {
            "jsonrpc": "2.0", "id": self.request_id, "method": "getFile",
            "params": {"server": server, "filename": filename},
        }
        await self.socket.send(json.dumps(request))
        response = json.loads(await asyncio.wait_for(self.socket.recv(), timeout=20))
        if not isinstance(response, dict) or response.get("id") != self.request_id:
            raise RuntimeError("Unexpected Remote API response.")
        if "error" in response:
            raise RuntimeError("Game did not return this file: " + filename)
        result = response.get("result")
        if not isinstance(result, str):
            raise RuntimeError("Invalid file content.")
        return result


async def read_source(api, source):
    text = await api.get_file(source.get("server", "home"), source["filename"])
    if source.get("format", "text") == "json":
        json.loads(text)  # Refuse malformed/incomplete JSON rather than overwrite last good file.
    return text.encode("utf-8")


async def run_bridge(port, interval, output, repo, sources):
    connected = False
    published = {}
    if repo:
        # Fail before accepting a game connection if configured destination isn't private.
        meta = await asyncio.to_thread(gh_api, "repos/" + repo)
        if meta.get("private") is not True or meta.get("visibility") != "private":
            raise RuntimeError("Publishing refused: repository must be private.")

    async def handle(socket):
        nonlocal connected
        if connected:
            await socket.close(code=1013, reason="Already connected")
            return
        connected = True
        print("Game connected.", flush=True)
        api = RemoteAPI(socket)
        try:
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

    async with serve(handle, "127.0.0.1", port, max_size=16 * 1024 * 1024):
        print(f"Listening on 127.0.0.1:{port}; output: {output}", flush=True)
        print("Private GitHub publishing: " + (repo or "disabled"), flush=True)
        await asyncio.Future()


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--config", type=Path, default=DEFAULT_CONFIG, help="Path to external JSON configuration")
    parser.add_argument("--init", action="store_true", help="Create starter configuration and exit")
    args = parser.parse_args()
    path = args.config.expanduser().resolve()
    try:
        if args.init:
            path.parent.mkdir(parents=True, exist_ok=True)
            with path.open("x", encoding="utf-8") as stream:
                json.dump(DEFAULTS, stream, indent=2)
                stream.write("\n")
            print("Created config: " + str(path))
            return
        if not path.is_file():
            parser.error("Config not found. Run with --init first.")
        asyncio.run(run_bridge(*read_config(path)))
    except KeyboardInterrupt:
        pass
    except (OSError, ValueError, RuntimeError, subprocess.SubprocessError) as error:
        parser.exit(1, str(error) + "\n")


if __name__ == "__main__":
    main()
