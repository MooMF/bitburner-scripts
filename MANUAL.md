# Operations manual — full script suite (v3.0)

**Gameplay spoilers.** For the independent, beginner-friendly learning path, use [Bitburner Workshop](https://github.com/MooMF/bitburner-workshop). This manual describes the operational suite, not Workshop exercises.

This is a reference for the scripts in [bitburnerFiles/](bitburnerFiles/), reviewed against source at `d908c261eeaeb4d4c6726dadf88fb10c473adb92` (v3.0 development line). It is a source review, not a claim that every mode has passed live testing. See [quick start](QUICKSTART.md), [architecture](ARCHITECTURE.md), [troubleshooting](TROUBLESHOOTING.md) and [complete command reference](docs/HELP_COMMANDS.md).

## Conventions

- Commands are Bitburner Terminal commands, normally on `home`. All operation is inside the game.
- Square brackets denote optional arguments; omit the brackets when typing. Use explicit preceding positional arguments to override a later argument.
- RAM is in GB; milliseconds are used for refresh/sleep intervals. Ratios such as 0.85 are fractions; parameters named maxSharePct or XP maxUsePct take 0–100 percentages.
- **One-shot** commands finish after an action/report; **manager** commands persist; **worker** commands are normally launched by another script. Libraries are imported, not run.
- Read-only reports may write report files, but do not spend resources or start production work. A dry run is not necessarily free of local metadata changes.
- The normal suite does not purchase servers by default, trade automatically, submit real contracts automatically, or require Singularity access. Sharing is enabled by default.

## 1. Lifecycle, deployment and capacity

### update.js — source installation (one-shot; home)

```text
run update.js [--dry | --rollback | --help]
```

Resolves upstream main to a single commit, retrieves the tree, selects tracked JavaScript within bitburnerFiles excluding generated directories, compares Git blob hashes, downloads and verifies changed scripts before applying them. Saves original file contents/existence to `/data/updater/last-backup.json`; rollback restores that last local installation. Rejects concurrent updaters and detects local changes made during download. It does not prune unused files or start/stop workers.

**Normal use:** review --dry, install, then deliberately redeploy using startup. Local edits to tracked suite files can be replaced by the maintained version; back them up separately. Do not confuse rollback of files with rollback of the game save, transactions or running processes.

### startup.js — standard orchestration (one-shot; home)

```text
run startup.js true false
run startup.js [clean] [buyServers] [buySpendRatio] [assignMinRam] [assignPerHost] [assignAllowMoneyHosts] [startRent] [rentMaxSharePct] [rentReserveGb] [rentIncludeHome] [rentLoopMs] [consoleMode]
```

| Argument | Default | Effect |
|---|---:|---|
| clean | true | Run managed and share cleanup before deployment |
| buyServers | false | Opt in to purchasing/upgrading servers |
| buySpendRatio | 0.75 | Fraction of starting cash available to buyer |
| assignMinRam | 0.5 | Minimum worker-host RAM eligibility |
| assignPerHost | 2 | Maximum remote targets per worker host |
| assignAllowMoneyHosts | true | Permit money-producing hosts to act as workers |
| startRent | true | Start/restart spare-capacity manager |
| rentMaxSharePct | 60 | Share manager's host usage ceiling, as a percentage |
| rentReserveGb | 0.5 | Additional share reserve per host |
| rentIncludeHome | false | Allow home in share pool |
| rentLoopMs | 10000 | Share rebalance interval |
| consoleMode | overview | Management console display; alternatively use --marketing |

Validates required entrypoints; waits for cleanup, optional buyer, upload and assignments; restarts share manager if enabled; clears restart marker; opens console. The assignment helper receives only the first three assignment arguments, so its other defaults still apply. `clean=false` is **not** non-disruptive: upload and assignment replace managed processes anyway. `startRent=false` skips launching the manager; with clean false an existing manager can survive. Inspect child logs before trusting the final completion message. It does not consume info-startup-config recommendations automatically.

### upload.js — central deployment (one-shot; home)

```text
run upload.js [runWorm=false]
```

Scans the reachable normal game network, checks/attempts root with available in-game programs, skips inaccessible servers, stops named managed processes and removes their managed files on each rooted remote host, then copies the current payload from home. Starts one local process manager for money-bearing hosts, starts iteration for file inventory, and optionally starts the legacy infection chain. Checks launch failures and prints counts. Root access is not the same as the ability to run a worker or successfully hack a target.

**Effect:** remote redeployment interrupts existing managed work and replaces remote managed scripts. The ordinary startup always invokes this with the optional worm disabled. Run again after obtaining new access or after installing new scripts.

### assign-targets.js — remote target allocation (one-shot; home)

```text
run assign-targets.js [minWorkerRam=1] [maxAssignmentsPerHost=4] [allowMoneyHosts=false] [forceRemoteSmallTargets=true] [localRamThreshold=128] [reserveGb=8]
```

Destroys old remote manager assignments and associated workers; builds a new set of eligible rooted workers sorted with preference for owned capacity; copies the controller and workers; finds money targets needing remote management, including eligible small local targets; ranks targets; selects a host with capacity, assignment slots and reserve headroom; starts `process.js target`. Prints successful, rejected and failed assignments. Owned detection is API-first with registry fallback, never solely a filename prefix. The reserve here governs assignment eligibility; the launched process has its own defaults.

**Caution:** reallocation can kill a local manager before replacement succeeds. A larger assignment allowance is not automatically better: controllers still compete for RAM. Inspect runtime and per-target logs.

### buy-servers.js — fleet expansion (one-shot; home)

```text
run buy-servers.js [spendRatio=0.5] [prefix=pserv-] [dryRun=false] [tail=true] [minRam=8]
run buy-servers.js 0.4 pserv- true
```

Uses available purchased/cloud API, queries count and RAM limits, budgets a fraction of current cash (clamped to 0.01–1), proposes the largest affordable power-of-two purchases while slots remain, then affordable upgrades. The live path stops processes on upgraded servers before upgrading. Updates `/data/purchased-servers.json`; changed live capacity produces `restart-required.txt`. Run startup afterward to put capacity back to work.

Dry-run skips purchases/upgrades and their process kills, but **does refresh the initial registry and clears an existing restart marker**. Its simulated fleet is not a complete live-equivalent forecast. Keep a cash reserve and do not run alongside live trading or other large spending. Prefix is only a naming choice for new purchases.

### clean.js — selective stop (one-shot; home)

```text
run clean.js [strays|workers|share|managed|all]
```

Default strays stops named upload scripts on remote hosts. Workers stops hack/grow/weaken on remote hosts; controllers can recreate them. Share (alias rent/rental/sharing) stops rent-capacity and rent-share, including home. Managed stops the named remote staged infection, controllers, cataloguer, hack/grow/weaken and share workers, but not home rent manager. All expands the fixed cleanup list and includes home; it is **not killall** and does not include every newer specialist manager (e.g. stock-trader, faction-control, xp-farm or help watcher). Stops process instances by name/PID, not arbitrary files. Does not roll back game actions or delete runtime/history data.

### start-processes.js — old standalone launch/recovery (one-shot; home)

```text
run start-processes.js [waitMs=1000]
```

Scans remote hosts, checks root, money, controller file/RAM/running state, attempts to start missing local process controllers and prints outcomes after waiting. Does not install a fresh payload or compute remote assignments. Not invoked by normal startup; retain for compatibility until manual uses are known.

## 2. Money controllers and workers

### process.js — target feedback controller (persistent; remote worker host)

```text
run process.js [target=execution-host] [securityBuffer=5] [moneyTargetRatio=0.85] [hackTargetRatio=0.10] [sleepMs=5000] [reserveGb=8] [maxUsePct=0.98]
```

Normally started by upload/assign-targets, not manually. Refuses home as execution host. Checks target existence/root and host capacity. Each interval:

1. Read target security, money and hacking analysis.
2. If security exceeds minimum + buffer, choose weaken; estimate threads to remove excess down to minimum.
3. Otherwise, if money is below readiness ratio × max money, choose grow; estimate threads toward **maximum** money, not just the readiness threshold.
4. Otherwise, estimate hack threads for the requested fraction (at least one thread; if analysis is zero, weaken instead).
5. Stop incompatible one-shot worker actions for this target on the same host.
6. If desired worker isn't already running, bound requested threads by available RAM, reserve and utilisation ceiling. Start one worker, record the result, sleep and repeat.

Writes `/data/process-<target>.json` on the execution host and may write `/data/process-error-<target>.txt` for fatal state. It is a reactive policy, not optimal time-aligned batching. Other simultaneous controllers or XP workers can affect observed state; reserve and actual thread granularity can make a small host idle. See the architecture for a full decision walkthrough.

### hack.js, grow.js, weaken.js — one-shot workers (internal)

```text
run hack.js [target]
run grow.js [target]
run weaken.js [target]
```

All default to the execution hostname; respectively await one in-game hack, grow or weaken operation, then finish. Threads are selected at launch, not inside the script. Deploy to the actual execution host before launching. A worker host can be different from its target. Hack may obtain money and raises security; grow increases target money and security; weaken reduces security and earns hacking XP. The manager owns repeat decisions. Avoid manually launching competing workers for managed targets.

### iteration.js — remote file catalogue (one-shot; internal)

Normally started once by upload on each remote host. Enumerates files, skips generated folders/temporary names, records file/copy metadata and attempts to copy selected file types to home; writes `/found/<host>_files.json` and copies the catalogue back to home. It still attempts copies of .cct as well as .txt/.lit; this predates the current original-handle contract workflow and is a known cleanup candidate. Do **not** depend on those copies for solving contracts. A catalogue's copied flag is not definitive proof of a usable contract handle.

## 3. Spare RAM, sharing and experience

### rent-capacity.js — share allocation manager (persistent)

```text
run rent-capacity.js [maxSharePct=60] [reserveGb=1024] [includeHome=false] [loopMs=10000]
run rent-capacity.js 60 0.5 false 10000
```

Scans eligible rooted capacity; copies rent-share when absent. Separates existing share RAM from non-share RAM. Computes desired threads from (percentage ceiling × total RAM − non-share used − reserve), rounded down to worker RAM. Starts/resizes/removes share workers; avoids very small changes (at least 10 threads and about 2% for normal resizing). Reports to `/data/manager/rent-capacity.json`. The standalone 1024 GB reserve differs from startup's 0.5 GB. A default standalone launch on a small fleet may do nothing.

**Sharing is a game faction-reputation multiplier, not direct cash rental income.** Use one share manager at a time. Stop with `run clean.js share`; stop faction-control separately if active.

### rent-share.js — persistent share worker (internal)

Repeatedly awaits ns.share(), then yields briefly. Thread count controls committed RAM. Started by rent-capacity or faction-control; no required arguments. Kill the owning manager before the workers if you want sharing to remain stopped.

### xp-farm.js — spare-RAM XP manager (persistent; home)

```text
run xp-farm.js [target] [reserveGb=1024] [includeHome=false] [loopMs=10000] [maxUsePct=60]
run xp-farm.js stop
```

Chooses a target when omitted; requires root and weaken worker. Chooses eligible rooted hosts (home excluded unless opted in), allocates spare RAM to weaken workers carrying an XP marker, and periodically writes `/data/manager/xp-farm.json`. Intended for XP, not stolen money. Kill the running manager PID first, then use stop (aliases clean/kill) to remove marked workers; stop alone does not stop the persistent manager. Prefer stopping sharing first so there is headroom. A manager and XP worker sharing a target/host can interfere.

### faction-control.js — experimental faction/spare capacity manager (persistent; home)

```text
run faction-control.js [reserveGb=8] [targetUsePct=0.98] [loopMs=10000] [minThreads=1] [includeHome=false] [strategy=auto] [preferredFaction=""] [workType=hacking] [focus=false]
```

Strategies are auto/share/faction/idle; work types hacking/field/security. Evaluates current faction state and strategy, optionally tries to start faction work via Singularity, and rebalances rent-share workers across eligible hosts. Missing API access limits what it can do. Unlike normal startup, this may affect player work; explicitly choose it and monitor current activity. Because it kills/recreates the same share worker type, do not run concurrently with rent-capacity. Stop the manager PID and clean share workers when leaving this mode.

## 4. Console and diagnostic tools

Run on home so that related JSON reports are accessible. Each is a snapshot unless explicitly a watcher; a tail window remaining visible does not imply a running process.

### check-infection.js — canonical console (one-shot)

```text
run check-infection.js [overview|money|security|payouts|runtime|share|xp|actions|server|market|marketing] [maxRows or serverName]
```

Runs five child reports with silent and timestamp arguments, waits up to 10 seconds, reads their JSON with fallback when missing/stale, and prints the selected view. Market mode refreshes only info-stock and reads latest trader results. XP view reads the latest XP report; it does not launch the farm. Overview combines conditions and recommended actions. Recommendations are advisory, not executed. For example `run check-infection.js server foodnstuff` drills into one game server.

### manager-console.js — compatibility alias (one-shot)

Starts check-infection with the same arguments. The current implementation lives in check-infection.js, **not** manager-console.js as in v2.3/v2.4.

### Focused reports (one-shot)

The first five accept `silent` as the first argument to suppress the tail; the second argument is a caller stamp/placeholder for custom positional thresholds, not a target. Defaults are independent of modified worker settings.

| Script and arguments | Report under /data/manager/ | What to inspect |
|---|---|---|
| info-runtime.js [silent] | runtime.json | Discovered/rooted hosts; payload missing, worker processes, remote/local managers, RAM |
| info-money.js [silent] [stamp] [moneyTargetRatio=0.85] | money.json | Current/max target money, ready/low thresholds, manager and active worker context |
| info-security.js [silent] [stamp] [securityBuffer=5] | security.json | Current/min security, excess, pressure and weaken times |
| info-payouts.js [silent] [stamp] [securityBuffer=5] [moneyTargetRatio=0.85] [hackTargetRatio=0.10] | payouts.json | Estimated preparation/action times and payouts; not guaranteed income |
| info-share.js [silent] [stamp] [reserveGb=8] [includeHome=false] | share.json | Current share workers/threads/RAM, reported share power, unused owned capacity |
| info-diagnostic.js [reportFile=/data/manager/ai-diagnostic.json] [securityBuffer=5] [moneyTargetRatio=0.85] [hackTargetRatio=0.10] | ai-diagnostic.json (default) | Broad server, runtime, player and suggestion snapshot suitable for private external analysis |
| info-player.js [summary\|full] | player.json | Skills, reset state, money sources, programs/progression and available augmentation information; full/all includes a fuller player object |

Each traverses or samples current game state, builds a structured report, and prints a summary. Diagnostic advice is heuristic, not an automatic action engine. A report generated before reset or redeployment is not authoritative for the new runtime. Do not commit personal snapshots; see infrastructure.

### info-startup-config.js — advisory policy evaluation (one-shot)

```text
run info-startup-config.js [silent] [normal|money-first|no-share|no-buy|reports]
```

Without silent, the first argument can be the mode. Reads existing money/security/runtime/payout/share/contract/diagnostic reports, assesses conditions, writes `/data/manager/startup-config.json` with recommendations. Does not refresh every input automatically or change settings. Compare proposed settings with actual deployment policy; startup currently does not read this file.

### logview.js — process log monitoring (persistent)

```text
run logview.js [host=execution-host] [refreshMs=3000] [maxLinesPerScript=40]
```

Enumerates relevant running processes on selected host and refreshes their log lines in a tail window. Useful when a target row has no manager/worker or a PID appears to do nothing. A remote target may be managed elsewhere; choose the **worker host** for logs. Kill its PID to stop refreshing.

### session-gains.js — measurement over time (one-shot or persistent watch)

```text
run session-gains.js
run session-gains.js watch 10000
run session-gains.js reset
```

Captures cash, skill/XP, available income-source and other metrics. Compares baseline and previous snapshot for total change and rates. Writes `/data/session-gains-baseline.json` and `/data/session-gains-last.json`. Reset/clear replaces the comparison baseline intentionally; it does not reset game statistics. Use the same interval/policy when comparing experiments; distinguish net cash after purchases from gross income.

## 5. Coding contract pipeline

This subsystem contains substantial solution spoilers. It is not required for normal money automation. All commands run on home. Do not use real submissions as a solver test.

### info-contracts.js and info-contract-triage.js (one-shot, no attempts)

```text
run info-contracts.js [limit=50]
run info-contract-triage.js [limit=50]
```

Both accept `silent [limit]`. Inventory scans .cct handles across the network, validates each using the game API, groups similar contracts by data signature for reporting and preserves actual handles in solveQueue; output contracts.json. Triage reads that inventory, ranks by coverage/complexity and prepares a compact view, output contracts-triage.json. Triage is advisory; current solver reads **contracts.json**, not the triage queue. Refresh inventory after reset, a success, or changed files.

### contract-solvers.js — pure shared library (not runnable)

Exports SOLVERS, SUPPORTED_TYPES and solveContract(type,data). Maps known type names to deterministic solving functions; unknown types throw. Shared by inventory, triage, executor and tests, avoiding separate drifting coverage tables. Current catalogue covers 30 types. Coverage is not proof of correctness on all inputs.

### solve-contracts.js — restricted one-shot submission

```text
run solve-contracts.js [--dry | --live] [--type substring] [--server hostname] [--file filename] [--silent]
```

Defaults dry, even with no flags; --dry-run is an alias. Reads the inventory's handles, revalidates existence/type/tries and retrieves **live** data. Deduplicates by server+filename, computes a solution for supported types, calls attempt only in live mode. Writes contracts-solve-results.json with status, computed answers, errors and rewards. A failed live attempt can consume a try. Never blindly repeat a rejection; fix and test first. Dry-run does not validate the answer with the game.

### test-contract-fixtures.js and test-contract-dummies.js — test utilities

```text
run test-contract-fixtures.js
run test-contract-dummies.js [samples=3] [typeSubstring]
```

Fixtures compare deterministic inputs/expected results (no game attempts), writing contracts-fixture-tests.json. Dummy tests request game-supported types, create dummy files on home, solve and submit **only those dummy handles**, reporting pass/fail/unsupported in contracts-dummy-tests.json; keeps failed dummies for investigation. Samples are clamped to 1–20 per type. Run fixtures then dummy tests before live. A type can be missing coverage or have untested edge cases.

## 6. In-game market (optional)

### info-stock.js — read-only snapshot (one-shot)

No arguments. Requires TIX API for symbol/position data; adds forecasts/volatility if 4S TIX API is available. Captures bid/ask, long/short positions and player cash in stocks.json. Does not purchase access or place orders. `run check-infection.js marketing` combines this with the latest trader report.

### stock-trader.js — optional in-game order manager (one-shot or loop)

```text
run stock-trader.js [--live] [--loop] [--reserve 1000000000] [--max-position 0.15] [--max-exposure 0.7] [--entry 0.60] [--exit 0.52]
```

Requires TIX + 4S TIX API. Default is a single dry decision pass; --loop repeats at stock updates (dry or live). --live is required for real orders. Long-only by design; --long-only is accepted but not needed. Existing shorts are reported elsewhere and left untouched.

Estimates capital = cash plus marked long positions; computes available budget from reserve and aggregate exposure limit; considers exits below exit forecast then high-forecast entries sorted by forecast, bounded by per-position fraction, available shares, budget and commission. Records actions and execution status in stock-trader.json. Dry mode does not simulate sale proceeds. The strategy is a starting policy, not a tested optimal strategy. Do not run with other large cash consumers without coordination; stop a loop by PID. Startup marketing flag selects a view only.

## 7. Player progression

### backdoor-check.js — route/access report or deliberate action (one-shot)

```text
run backdoor-check.js [status|routes|auto] [--world]
```

Scans fresh, finds rooted eligible servers not already backdoored, builds routes, indicates AutoLink availability and prints manual commands. Status/routes do not install backdoors. Auto attempts Singularity connection/installation where available; otherwise use manual routes. Writes backdoor.json. The world daemon is excluded by default; --world explicitly includes it and can expose end-of-node progression. Back up your save and understand the consequences before intentionally including it in auto mode.

### info-infiltration.js and info-progression-gaps.js — discovery (one-shot)

No arguments. Infiltration lists possible locations and API details, records errors in infiltration.json; does not automate minigames. Progression gaps checks the in-game program inventory, missing programs and API-dependent automation limitations, writes progression-gaps.json. Dark Web program purchases and darknet exploration are distinct systems. Neither command performs purchases, crimes or advanced gameplay.

## 8. Legacy optional propagation

The ordinary upload copies these scripts as part of a historical payload, but does not invoke them unless runWorm is true. Prefer the central deployment route. They are maintained for compatibility, not a recommended parallel deployment engine.

| Script | Arguments | Purpose and side effects |
|---|---|---|
| infect.js | [parent] | Remote staged orchestrator; ensures stage scripts present, visits neighbors excluding home and parent, waits for root/deploy/start stages; separate branch is not a globally deduplicated traversal |
| infect-root.js | target | Attempts in-game port access and root on target using programs on home |
| infect-deploy.js | target | Checks root, skips hosts with process.js active; stops/removes managed payload then copies from home |
| infect-start.js | target [parent=execution-host] | Starts infect.js, iteration.js and (money host) process.js if files/RAM allow; checks matching already-running args |

These operations use the Bitburner simulated network only. They can consume RAM or replace managed processes. See legacy audit and dependency diagram before modifying/removing them.

## 9. In-game help and orientation

### help.js — capability-aware suite orientation (one-shot or watcher)

```text
run help.js
run help.js --lesson <id>
run help.js --done <id>
run help.js --watch [--interval seconds]
run help.js --json
run help.js --all
```

Detects available capabilities, lists unlocked lessons and next suggested unfinished one, tracks self-reported completion under /data/tutorial/progress.json. Optional watcher checks milestones (30s default; 10–3600s) and emits notifications once for new unlocks after a quiet initial baseline. Optional --all exposes future subjects. Does not launch production work. Stop watcher by PID. The independent Workshop remains the beginner route; help.js is the suite's own orientation.

### Subject help scripts (one-shot, documentation only)

All support --short, --missing and --json. Print available commands/descriptions with [OK], [MISSING] or [DOC] markers; do not run the displayed commands. --missing helps spot incomplete installations. Use run help-<subject>.js.

| Script | Topic |
|---|---|
| help-network.js | Deployment, management, workers, legacy propagation |
| help-servers.js | Capacity, assignments, cleanup, recommended configuration |
| help-share.js | Share, XP and faction use |
| help-diagnostics.js | Console/report tools and data handoff |
| help-contracts.js | Contracts, solver coverage, tests and submission flags |
| contract-help.js | Forwards to help-contracts.js, including supplied arguments |
| help-market.js | TIX/4S, trader flags and market console |
| help-progression.js | Player status, backdoors, other areas |
| help-darknet.js | Design-only future architecture, not installed darknet automation |

## 10. Scope and maintenance

The suite describes the implementation as it stands. Darknet has a design document only; there is no production gang, corporation, Hacknet/hash, sleeve, Bladeburner or infiltration-minigame automation in this script set. Review commands/defaults, file outputs, limitations, tests and dependencies whenever scripts change. Do not represent design proposals as existing behavior.

Historical references: [v2.4 manual](Bitburner_Script_Suite_v2_4_Manual.txt) and [v2.3 manual at the original tag](https://github.com/MooMF/bitburner-scripts/blob/v2.3/Bitburner_Script_Suite_v2_3_Manual.txt). Use history for rationale, not outdated commands.
