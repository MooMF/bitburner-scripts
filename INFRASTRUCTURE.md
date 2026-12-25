# Optional local infrastructure

**Operational documentation (may contain spoilers).** The full suite runs inside the game without any local checkout or Python service. The infrastructure is reproducible from this repository; it is optional for maintainer testing and report export.

## Environment boundaries

| Environment | Purpose | Authoritative source |
|---|---|---|
| GitHub repository | Maintained suite code, docs, tests and releases | main or selected release tag |
| Bitburner game | Installed scripts and live integration testing | Deployed copy, separate runtime/save state |
| Local source checkout | Python bridge, tests and infrastructure tooling | Pull changes from GitHub |
| Separate browser workshop test | Independent game save, spoiler-light exercises | Workshop repository; separate config/port |
| Optional private diagnostics repository | Report handoff only | Generated selected game reports, never the suite source |

Do not publish personal configuration, game saves, credentials, generated reports, deployment state or private repository names into the public script repository. The public source contains only reusable implementation and example configuration.

## Install the bridge from a fresh clone

```sh
git clone https://github.com/MooMF/bitburner-scripts.git
cd bitburner-scripts
```

Python 3.10+ and a dedicated virtual environment are required for the bridge. Install the version range documented in the implementation; isolation avoids changing unrelated applications' dependencies.

**Windows (PowerShell):**

```powershell
python -m venv "$HOME/.bitburner-bridge/venv"
& "$HOME/.bitburner-bridge/venv/Scripts/python.exe" -m pip install "websockets>=15,<17"
& "$HOME/.bitburner-bridge/venv/Scripts/python.exe" tools/remote-api-bridge.py --init
& "$HOME/.bitburner-bridge/venv/Scripts/python.exe" tools/remote-api-bridge.py
```

**Linux/macOS:**

```sh
python3 -m venv "$HOME/.bitburner-bridge/venv"
"$HOME/.bitburner-bridge/venv/bin/python" -m pip install "websockets>=15,<17"
"$HOME/.bitburner-bridge/venv/bin/python" tools/remote-api-bridge.py --init
"$HOME/.bitburner-bridge/venv/bin/python" tools/remote-api-bridge.py
```

Initialize once. The default config is ~/.bitburner-bridge/config.json. The bridge listens on 127.0.0.1:12526 and stores approved reports under ~/.bitburner-bridge/reports/. While listening, open the game's **Options → Remote API**, set hostname 127.0.0.1, port 12526, WSS off, then connect. The game initiates the WebSocket connection.

Generate an initial report in the game:

```text
run info-diagnostic.js
```

Look for Game connected and a saved report message in the local bridge. The report does not need to be copied into chat manually if a separate, authorized report handoff is configured.

## Configuration and data flow

A fresh --init produces a configuration equivalent to:

```json
{
  "port": 12526,
  "interval_seconds": 60,
  "output_directory": "reports",
  "github_repo": null,
  "sources": [
    {
      "server": "home",
      "filename": "/data/manager/ai-diagnostic.json",
      "name": "ai-diagnostic.json",
      "format": "json"
    }
  ]
}
```

Port must be an integer 1024–65535; polling interval at least 10 seconds. Output paths are resolved relative to the config parent unless absolute. Each source specifies game host, filename, unique simple local filename and format json/text. Only selected sources are exported, with JSON validated where configured. Keep the service bound to loopback; the default service reads existing files only and cannot generate a diagnostic itself. The config file is outside the checkout by default; use --config to select another file.

Data flow: game script writes report → game Remote API returns requested content to bridge → bridge saves it locally → optional private GitHub publication on change. Re-run the in-game diagnostic as needed to make the report current.

## Optional private publication

Install GitHub CLI and authenticate locally using `gh auth login`. Create an initialized **private** repository of your choice. Set github_repo in the external config to your own owner/repository. Leave it null for local-only operation. The bridge refuses public/internal destinations, publishes only configured report files and does not write them to the public script repository. No token needs to appear in the config or source.

Start the bridge normally; review its output for the destination and report publication result. Grant any external analysis tool access to the private repository separately. A published snapshot is not an automatic guarantee that an assistant or other tool has access to that repository.

## Separate workshop web test profile

The optional test deployment mode is deliberately separate from normal diagnostic export. Follow [REMOTE_API_TEST_ENV.md](docs/REMOTE_API_TEST_ENV.md) for the exact copy of the public example, port 12527, explicit origin allowlist, dry-run and deployment sequence. It uses `tools/remote-api-workshop.example.json` to select the Workshop repo and permitted starter mappings; does not use main suite scripts or worked solutions as source.

- Separate config, port and output directory per game; keep game saves separate.
- Deployment requires explicit --dry-run / --deploy and a restricted origin. It reads GitHub source at a resolved commit, verifies hashes, and protects pre-existing/learner-edited files. It only writes allowlisted JavaScript on home, read-back verifies and records provenance/backups; it never runs scripts.
- On an existing file with unknown provenance, it reports PROTECTED rather than overwriting. Preserve learner changes and use a fresh save or a deliberate reset of that file.
- Deployment is once per bridge process, on next connection. A failure can partially apply; inspect logs, don't edit concurrently.
- Default diagnostic mode is read-only with no deployment unless opted in. Keep browser security enabled.

Read-only bridge and private report export have been live validated. Browser connection has been confirmed; the deployment mode has mock coverage, and complete browser regression testing is still ongoing. Do not claim broader validation without observing it.

## Update infrastructure and validate

From the local checkout:

```sh
git pull --ff-only
```

Stop the bridge using Ctrl+C and restart it using the virtual environment command above. Existing config and reports remain outside the checkout. The game suite uses its independent update.js path; copying local code by hand is not the standard deployment path.

Offline checks from repository root (Python dependencies in the dedicated environment):
```sh
python -m unittest discover -s tools -p test_remote_api_bridge.py -v
node tests/tutorial-help.test.mjs
```

Use the repository tests and release automation for source validation; in-game fixtures/dummies and actual integration test in an appropriate game save for behavior (see [manual](MANUAL.md)). GitHub publication is not equivalent to a complete game test. Docs-only changes do not require installing/restarting game scripts.

## Troubleshoot setup

If the game is offline, check listener output, port, game connection, config, and correct profile. On Windows `Test-NetConnection 127.0.0.1 -Port 12526` can distinguish missing listener from game connection problems. For web test profile use 12527 instead. Do not expose the bridge publicly or disable browser security. If the official browser game prompts for local network access, approve only the intended origin. If a dependency is incompatible with another Python project, revisit the isolated venv instead of changing global dependencies. For private publication, verify repository visibility and gh auth status before retrying.

See [troubleshooting](TROUBLESHOOTING.md) for game diagnostics and [release notes](docs/releases/) for changes in the suite.
