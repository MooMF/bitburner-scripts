# Operator quick start — v3.0 suite

**Gameplay spoilers.** New programmers should start with the independent [Bitburner Workshop](https://github.com/MooMF/bitburner-workshop).

This guide is for a player deliberately installing the complete operational suite. See [manual](MANUAL.md) for arguments and side effects; [troubleshooting](TROUBLESHOOTING.md) for symptoms and recovery.

## 1. Install on home

In the in-game Terminal:

```text
home
wget https://raw.githubusercontent.com/MooMF/bitburner-scripts/main/bitburnerFiles/update.js update.js
run update.js --dry
run update.js
```

The first wget is only needed to bootstrap the updater. Check the reported changed/new script count and commit. This installs the tracked suite scripts on home, not the separate Workshop or its solutions. It does not run the framework. Do not replace customized tracked scripts without preserving your version.

## 2. Run the framework

```text
run startup.js true false
```

This stops managed money/share workloads, deploys the current payload, assigns remote target controllers, starts controlled sharing and opens the console. No server purchases occur. It needs enough free home RAM to run startup and child scripts. If there are few rooted hosts, little RAM or a lack of game access, the results may be limited.

For no share manager on a clean deployment:

```text
run startup.js true false 0.75 0.5 2 true false
```

The full positional arguments and defaults are in [manual: startup.js](MANUAL.md#startupjs--standard-orchestration-one-shot-home). Alternatively, perform the core sequence separately to inspect each phase:

```text
run clean.js managed
run clean.js share
run upload.js
run assign-targets.js 0.5 2 true
run check-infection.js
```

Wait for each one-shot stage to finish. This manual sequence doesn't start sharing. It is a replacement of the framework, not a non-disruptive inspection.

## 3. Observe current state

```text
run check-infection.js
run check-infection.js runtime
run check-infection.js money
run check-infection.js security
run check-infection.js payouts
run check-infection.js actions
```

Use the console's overview, runtime inventory, money readiness, security pressure, payout estimates and suggestions. These are snapshots; rerun to refresh. A mature fleet normally alternates preparation and hacking rather than hacking continuously. Note root count, managed/unmanaged targets and real RAM, not just a global percentage.

Drill into a server using its actual name:

```text
run check-infection.js server foodnstuff
run logview.js foodnstuff
```

If the first command lists a remote worker host, pass that host to logview instead. Kill logview's PID to stop the watcher.

Measure progress with:

```text
run session-gains.js
run session-gains.js watch 10000
```

For a private external report, run `run info-diagnostic.js` (writes /data/manager/ai-diagnostic.json). The optional bridge in [infrastructure](INFRASTRUCTURE.md) reads that report but does not create it.

## 4. Acquire more access or RAM

After obtaining new in-game access programs, rerun startup to discover/root newly eligible hosts.

For optional purchases/upgrades, inspect before committing resources:

```text
run buy-servers.js 0.4 pserv- true
```

This previews the spending plan (no purchases; it still refreshes registry metadata and clears a restart marker). When you intend to spend up to 40% of current cash:

```text
run buy-servers.js 0.4
run startup.js true false
```

Purchases/upgrades are not part of normal startup unless requested. Upgrade stops work on the affected host; the redeploy redistributes work. Direct stand-alone defaults differ from startup defaults; consult [manual](MANUAL.md).

## 5. Update and recover

```text
run update.js --dry
run update.js
run startup.js true false
```

No game restart is required. Running processes do not automatically change to the new files. If an update itself must be reversed:

```text
run update.js --rollback
run startup.js true false
```

Rollback is the last updater backup, not a game save rollback. For an augmentation/reset, check available files/programs, run the updater if needed and redeploy; regenerate diagnostics after the reset. If scripts fail to start, inspect startup and child logs rather than repeatedly clearing everything.

## 6. Optional tools

In-game command guides: `run help-network.js`, `run help-servers.js`, `run help-diagnostics.js`, `run help-share.js`, `run help-contracts.js`, `run help-market.js`, `run help-progression.js`. The suite orientation `run help.js` lists currently available lessons; `--watch` is optional.

Advanced operations are not needed for startup. Use the [full command index](docs/HELP_COMMANDS.md) and [manual](MANUAL.md) to understand their effects. Contract submission and market orders require explicit live flags; faction work and automatic backdoors are separate intentional actions. A market dashboard does not start a trader.

## Where next?

- [Manual](MANUAL.md): every script, parameters and side effects.
- [Architecture](ARCHITECTURE.md): deployment, decision loops and reporting.
- [Troubleshooting](TROUBLESHOOTING.md): diagnosing and recovering without guessing.
- [Infrastructure](INFRASTRUCTURE.md): optional external tooling; no local checkout required to run this game suite.
- [Extended operator reference](STARTUP_v2_4.md): retained current commands for existing bookmarks.
