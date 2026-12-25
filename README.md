# Bitburner Scripts

**Learning to program? Start with [Bitburner Workshop](https://github.com/MooMF/bitburner-workshop)** — a separate, spoiler-light collection of practical investigations, progressive hints and optional worked explanations. No programming experience is assumed.

This repository contains the evolving operational script suite for [Bitburner](https://github.com/bitburner-official/bitburner-src). **Everything below may contain gameplay spoilers.** You do not need this suite to complete the Workshop.

<details>
<summary><strong>Reveal operational suite documentation (spoilers)</strong></summary>

## Suite v3.0

[Release notes and migration guide](docs/releases/v3.0.md) · [Operator quick start](QUICKSTART.md) · [Full manual](MANUAL.md) · [Command reference](docs/HELP_COMMANDS.md)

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
manager. Read the [operator quick start](QUICKSTART.md) for configurable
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
| [`QUICKSTART.md`](QUICKSTART.md) | Install, operate, monitor and update |
| [`MANUAL.md`](MANUAL.md) | Every current script: usage, parameters, purpose, approach and effects |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Current architecture, algorithms, pseudocode, data flow and design rationale |
| [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md) | Expected behavior, diagnostics and recovery |
| [`INFRASTRUCTURE.md`](INFRASTRUCTURE.md) | Reproducible optional local bridge and test environments |
| [`STARTUP_v2_4.md`](STARTUP_v2_4.md) | Extended operator reference; filename retained for compatibility |
| [`docs/HELP_COMMANDS.md`](docs/HELP_COMMANDS.md) | Full command reference and topic help |
| [`docs/SCRIPT_DEPENDENCIES.md`](docs/SCRIPT_DEPENDENCIES.md) | Script architecture and dependency diagram |
| [`docs/releases/`](docs/releases/) | Release notes |
| [`tools/`](tools/) | Optional local infrastructure and tests |
| [`workshop-solutions/`](workshop-solutions/) | **Workshop answer spoilers:** isolated reference fixes and explanations, never installed by the normal updater |

The [v2.4 architecture manual](Bitburner_Script_Suite_v2_4_Manual.txt) is retained
for historical context, alongside the [v2.3 manual at its original tag](https://github.com/MooMF/bitburner-scripts/blob/v2.3/Bitburner_Script_Suite_v2_3_Manual.txt). Use the current manual for active interfaces.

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

The bridge exports configured game files for external tooling. By default it
is read-only, uses a local loopback connection, and does not run scripts or
change the game. The optional infrastructure can be rebuilt from this repository;
no local checkout is required for the ordinary in-game suite.

See [infrastructure setup](INFRASTRUCTURE.md) for Windows/Linux/macOS commands,
configuration, optional private diagnostics publishing, and validation status.
The separate [browser workshop test profile](docs/REMOTE_API_TEST_ENV.md) has
explicit deployment controls and protects learner-edited files.

</details>
