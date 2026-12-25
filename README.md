# Bitburner Scripts

**Learning to program? Start with [Bitburner Workshop](https://github.com/MooMF/bitburner-workshop)** — a separate, spoiler-light collection of practical investigations, progressive hints and optional worked explanations. No programming experience is assumed.

This repository contains the evolving operational script suite for [Bitburner](https://github.com/bitburner-official/bitburner-src). **Everything below may contain gameplay spoilers.** You do not need this suite to complete the Workshop.

<details>
<summary><strong>Reveal operational suite documentation (spoilers)</strong></summary>

## Suite v3.0

[Release notes and migration guide](docs/releases/v3.0.md) · [Operator quick start](STARTUP_v2_4.md) · [Command reference](docs/HELP_COMMANDS.md)

The suite is a collection of Netscript tools for coordinating workloads, managing
available game resources, monitoring progress and inspecting game state. It
started as a small set of scripts and has evolved through playing, measuring,
debugging and AI-assisted development. It remains a work in progress, not a
complete or optimal solution to the game.

## Install or update

From the game's Terminal on `home`:

```text
home
wget https://raw.githubusercontent.com/MooMF/bitburner-scripts/main/bitburnerFiles/update.js update.js
run update.js --dry
run update.js
```

The updater resolves a GitHub commit, verifies Git blob hashes, installs only
changed/new tracked JavaScript under `bitburnerFiles/` and backs up replaced
files. It does not execute scripts, remove unrelated files, or overwrite game
runtime data.

For future updates, run `update.js --dry` to preview and `update.js` to install
(in the Terminal use `run update.js --dry` and `run update.js`).
If necessary, `run update.js --rollback` restores the last local update.
No game restart is required. Existing running workers are not redeployed
automatically.

## Operate the suite

To clean and redeploy managed workloads, without purchasing servers:

```text
run startup.js true false
```

This replaces managed processes and enables the default spare-RAM sharing
manager. Read the [operator quick start](STARTUP_v2_4.md) for configurable
arguments and effects before running it.

Monitor and inspect:

```text
run check-infection.js
run info-diagnostic.js
```

The management console provides runtime status. The diagnostic script writes a
JSON report under `/data/manager/` for inspection or optional external export.
See the [complete command reference](docs/HELP_COMMANDS.md) for subject-specific
help scripts, read-only reports and optional operations. Review each command's
effect before running it; some deliberately spend resources or interrupt work.

The existing in-game `help.js` remains available as a capability-aware suite
orientation and learning index. Run `help.js --all` (via the Terminal's
`run help.js --all`) only if you want to reveal all subjects. Optional milestone
notifications use `run help.js --watch`. The separate Workshop is the default
starting point for learning programming.

## Documentation and repository layout

| Location | Responsibility |
|---|---|
| [`bitburnerFiles/`](bitburnerFiles/) | Executable in-game scripts |
| [`STARTUP_v2_4.md`](STARTUP_v2_4.md) | Current operational quick start; filename retained for compatibility |
| [`docs/HELP_COMMANDS.md`](docs/HELP_COMMANDS.md) | Full command reference and topic help |
| [`docs/SCRIPT_DEPENDENCIES.md`](docs/SCRIPT_DEPENDENCIES.md) | Script architecture and dependency diagram |
| [`docs/releases/`](docs/releases/) | Release notes |
| [`tools/`](tools/) | Optional local infrastructure and tests |
| [`workshop-solutions/`](workshop-solutions/) | **Workshop answer spoilers:** isolated reference fixes and explanations, never installed by the normal updater |

The [v2.4 architecture manual](Bitburner_Script_Suite_v2_4_Manual.txt) is retained
for historical context; use the current command reference for changed interfaces.

## Development approach

GitHub is the source of truth. The game is the integration-test environment;
the local checkout supplies optional infrastructure. Commit reviewed changes,
deploy, verify in the game and iterate. A main-branch commit may still need
live-game validation.

Keep scripts generic, configuration-driven and self-explaining. Document
dependencies, defaults, command effects and validation status. Keep credentials,
personal paths, private repository names, generated reports and game state
out of the public repository.

Real bugs and inefficiencies encountered during development can become
standalone exercises in the independent Workshop. Keep those investigations
and hints there; store worked answers separately under
`workshop-solutions/`.

## Optional: Remote API bridge

The bridge exports selected game files for external tooling or AI-assisted
analysis. By default it is read-only and does not run scripts or change the game.
Generate a fresh report
with `run info-diagnostic.js` in the game; the bridge polls the existing file.

Clone this repository locally (or use an existing checkout), and run the
following from its root. Use a dedicated Python virtual environment to avoid
dependency conflicts (Python 3.10+).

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

Use `--init` once; it creates `~/.bitburner-bridge/config.json`. For later
infrastructure updates, pull the Git repository locally and restart the bridge.

In the game, open **Options → Remote API**, enter hostname `127.0.0.1`,
port `12526` (default), turn off WSS, and connect. The bridge listens only on
loopback. Reports default to `~/.bitburner-bridge/reports/`.

The configuration controls port, polling interval, output directory and source
server/file mappings. By default it reads only
`/data/manager/ai-diagnostic.json` on `home`, every 60 seconds.

**Optional private GitHub publication:** install and authenticate GitHub CLI
(`gh auth login`), create an initialized **private** repository of your choice,
then set `github_repo` in your local config to `"owner/private-repository"`.
Restart the bridge. It refuses public/internal destinations and publishes only
configured files, on change. Leave `github_repo` as `null` for local-only
operation. Grant any external analysis tool access separately if desired.

The updater, read-only bridge and private diagnostic handoff have been validated in a live
Bitburner session.

**Optional tutorial test environment:** the [browser workshop deployment profile](docs/REMOTE_API_TEST_ENV.md)
uses a separate port and configuration, pinned GitHub source, explicit `--dry-run` / `--deploy`,
read-back verification, backups and protection against overwriting edited scripts.
It never executes scripts or installs solutions. The deployment mode is mock-tested;
the browser connection has been confirmed, but full deployment regression testing is ongoing.

</details>
