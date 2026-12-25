# Separate browser tutorial test environment

Use the browser edition of Bitburner on the same computer as the optional
Python bridge. Keep the Steam game and its existing diagnostic configuration
unchanged. Export a save backup before starting. The browser has independent
save storage; use the [release game](https://bitburner-official.github.io/).

This profile is for **maintainers testing the tutorial chain**, not normal
learners. It reads the Workshop repository, not the suite or solutions.
The default bridge remains read-only unless explicitly launched with
`--deploy` and an allowlisted deployment configuration.

## Windows (PowerShell)

From the existing bitburner-scripts local infrastructure checkout:

```powershell
git pull --ff-only
$p = "$HOME/.bitburner-bridge/workshop.json"
if (!(Test-Path $p)) {
    Copy-Item tools/remote-api-workshop.example.json $p
}
$python = "$HOME/.bitburner-bridge/venv/Scripts/python.exe"
& $python tools/remote-api-bridge.py --config $p --dry-run
```

This assumes the existing bridge virtual environment (Python 3.10+,
`websockets>=15,<17`) and GitHub CLI (`gh auth login`) are set up.
If not, follow the [bridge setup](../README.md#optional-remote-api-bridge).
On Linux/macOS use the same config file and
`$HOME/.bitburner-bridge/venv/bin/python`, with `cp -n` to copy it once.

In the **browser game**, open **Options → Remote API**:

- Hostname: `127.0.0.1`
- Port: `12527`
- Use WSS: off
- Connect. The browser may ask for local network permission; grant it only to
  the official game origin. Do not disable browser security settings.

The bridge accepts only the configured origin, binds to loopback and allows
one connected game. It will print a single dry-run plan after connection.
`NEW`, `UPDATE` and `CURRENT` indicate eligible entries;
`PROTECTED` means an existing file differs from the last deployed copy (or
was already present with unknown provenance).

Stop the dry-run process with Ctrl+C. Then run:

```powershell
& $python tools/remote-api-bridge.py --config $p --deploy
```

Reconnect the browser. After a successful deployment:

```text
run workshop.js
run workshop.js 01
run workshop-01-neighbours.js
```

Test subsequent exercises with their printed commands. The test profile
preloads the guide and the five starter files; do not re-download over edited
work. For the normal learner experience, use a fresh browser save and download
only the guide, then each exercise explicitly.

## Design and safety

- Deployment reads the configured GitHub repository and ref using GitHub CLI,
  resolves the ref to a single commit, and validates each selected source's
  Git blob hash. The local checkout supplies infrastructure, not script source.
- The explicit file mappings are the deployment allowlist. Only JavaScript
  files on the game's home server are deployed. No solutions, arbitrary remote
  files, script execution, deletion, runtime state or saves are touched.
- An existing script with unknown provenance or learner edits is never replaced.
  Matching existing files can be tracked without writing. Tracked unchanged files
  can be updated; previous versions are backed up under
  `workshop-test/deployment-backups/`. The per-profile
  `deployment-state.json` stores only deployed content hashes.
- Each update is read-back verified. A failed deployment can be partially applied;
  inspect the log before retrying. There is no compare-and-swap in the game API,
  so avoid editing scripts during deployment.
- Dry-run makes no game or deployment-state writes. A configured report export
  may still run as normal; the workshop profile has no report sources.
- Deployment only attempts once per bridge process, on its first connection.
  Restart with the explicit mode to try again. Without a deployment flag, only
  configured diagnostics run. An origin restriction is required for deployment.
- Keep per-environment port, output directory and config distinct. Copy and
  edit the public example locally; do not commit private runtime data.
  No GitHub publication is configured for this profile.

If an intentionally edited tutorial script must be reset, preserve it first
under another filename in the game; explicitly remove the original in the game
and redeploy, or use a fresh browser save. There is deliberately no force flag.

## Testing

```sh
python -m unittest discover -s tools -p test_remote_api_bridge.py -v
```

The deployment tests use mock game and GitHub responses. Browser/Steam
integration of the new deployment mode must still be verified live.
