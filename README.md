# Bitburner Scripts

This is basically an experiment.

I have around 25+ years of software development experience, and with the ever closer AI revolution coming, I decided to use Bitburner as a vehicle to experiment with AI prompting for code generation.

## Why Bitburner?

Bitburner makes a useful sandbox for this because it uses vanilla JavaScript alongside a well-defined API. That gives AI-generated code a relatively constrained environment in which it can be designed, tested, diagnosed, and iterated.

## Did I write any of the code?

Yes.

I wrote the original bare-bones versions of what I considered the core subset of scripts, then passed them into GPT and let her rip.

Over time, the scripts have been refined, split into more focused components, and extended with diagnostic tooling intended to provide actionable feedback both to the player and back to the AI.

The core suite is **Version 2.4**, with additional base-game operations under active validation.

It includes:

- automated startup and recovery;
- network deployment and rooting;
- remote target assignment;
- persistent weaken/grow/hack management;
- purchased-server management;
- controlled spare-RAM `share()` use;
- operational dashboards and diagnostics;
- coding-contract discovery, triage and solving;
- critical backdoor/progression tracking.

## Documentation

Quick start:

```text
STARTUP_v2_4.md
```

Full architecture and operating manual:

```text
Bitburner_Script_Suite_v2_4_Manual.txt
```

## Development approach

GitHub is the source of truth. Bitburner is the live integration/test environment,
and the local checkout hosts optional infrastructure. Commit source changes,
deploy them into the game, then validate using diagnostics. A main-branch commit
may still need live-game validation.

| Location | Responsibility |
|---|---|
| `bitburnerFiles/` | JavaScript installed in Bitburner |
| `tools/` | Optional local infrastructure, not installed in the game |
| Local or private storage | Generated reports, configuration and runtime state |

**Contributor convention:** keep the project generic and usable by any player or
clone. Expose environment-specific choices through configuration, document
dependencies, commands, defaults and testing status, and never include personal
machine paths, credentials, private repository names or telemetry in public
source. Generated game data is excluded through `.gitignore`.

## Install and update game scripts

On `home` in Bitburner's terminal:

```text
wget https://raw.githubusercontent.com/MooMF/bitburner-scripts/main/bitburnerFiles/update.js update.js
run update.js --dry
run update.js
```

The updater downloads this upstream repository's tracked JavaScript from a fixed
commit, checks Git blob hashes, installs changed/new files and retains a local
backup. It leaves runtime data and unrelated scripts alone. For forks, review
the repository setting in `update.js` before using it.

For future updates use `run update.js`; use `run update.js --rollback` to restore
the previous local scripts (Git history stays unchanged).

Start or redeploy the framework when ready:

```text
run startup.js true false
run help-network.js
```

No game restart is required for new files.

## Optional: read-only diagnostic bridge

The bridge exports selected game files for external tooling or AI-assisted
analysis. It does not run scripts or change the game. Generate a fresh report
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

The updater, bridge and private diagnostic handoff have been validated in a live
Bitburner session.

## What this repository is

This is not intended as an example of perfect code, nor as a demonstration of my coding skill.

It is an experiment in using an AI as a development collaborator inside a bounded software system.

I invite people to read the code, critique it, experiment with it, and improve the script library.

+MooMF

## Extended base-game operations

The contract library now covers all 30 known contract types, with fixture and
in-game dummy-contract test harnesses. **Real contract submission is opt-in**:
`solve-contracts.js --dry` computes without submitting; `--live` attempts.

Stock reporting is available through `manager-console.js marketing` (alias
`market`). The existing startup command accepts `--marketing`, which selects
the detailed market console but does not activate live trading.

See [Base-game operations](docs/BASE_GAME_OPERATIONS.md) and
[Darknet swarm proposal](docs/DARKNET_SWARM_DESIGN.md).

## Script dependency audit and in-game help

The management console now runs directly in `check-infection.js`.
`manager-console.js` remains a backwards-compatible command alias.

Run `help-market.js`, `help-contracts.js`, `help-network.js`,
`help-servers.js`, `help-share.js`, `help-diagnostics.js`,
`help-progression.js`, or `help-darknet.js` to inspect usage inside the game.

- [Dependency diagram](docs/SCRIPT_DEPENDENCIES.md)
- [Static script sweep / legacy candidates](docs/LEGACY_SCRIPT_AUDIT.md)
- [Help command index](docs/HELP_COMMANDS.md)
