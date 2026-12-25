# Complete operational command reference (spoilers)

**New to programming?** Start with the separate [Bitburner Workshop](https://github.com/MooMF/bitburner-workshop).
The installed suite's optional orientation is `run help.js`. This page intentionally describes later systems; it is not a
checklist of things a new player should immediately do.

## Tutorial commands

| Command | Behaviour |
|---|---|
| `run help.js` | List currently unlocked lessons and suggest the next unfinished exercise |
| `run help.js --lesson <id>` | Read an available lesson, including code examples and exercises |
| `run help.js --done <id>` | Self-assess exercise completion; saves local tutorial progress |
| `run help.js --watch` | Optional notification watcher; checks milestones every 30 seconds |
| `run help.js --watch --interval 60` | Adjust watcher interval (10–3600 seconds) |
| `run help.js --json` | Export only currently unlocked lesson information |
| `run help.js --all` | Explicitly reveal locked/advanced lessons |
| `run help.js --all --lesson <id>` | Read any lesson, including spoilers |

The watcher establishes a quiet baseline the first time it runs, then notifies
once for each newly available lesson, including new milestones reached while
it was stopped. It saves only progress under `/data/tutorial/progress.json`,
never starts workers, purchases resources, submits answers or places orders.
Stop it with the PID printed at launch. It must be restarted if stopped.
To reset tutorial progress intentionally, stop the watcher, back up and remove
that file, then restart help. Capability detection uses available game state,
not a claim to know everything the player has personally discovered. Unlock
thresholds are teaching choices, not all formal game prerequisites.

Tutorial visibility, progress and notification behavior are covered by offline
mock tests (`node tests/tutorial-help.test.mjs` from the repository root). The tutorial
index and watcher startup, updater, and local/private diagnostic bridge were
validated in a live game. An actual new-milestone toast still needs live validation.

## Deployment and operating commands

| Command | Effect |
|---|---|
| `run update.js --dry` | Compare local files to tracked upstream JavaScript |
| `run update.js` | Verified download/install; backs up originals |
| `run update.js --rollback` | Restore last installation locally |
| `run upload.js` | Root/deploy across the network; may restart workers |
| `run assign-targets.js 1 4 false true 128 8` | Reassign remote target managers; may stop previous remote workers |
| `run startup.js true false` | Clean/redeploy the full framework and start share manager; no server buying |
| `run startup.js true true 0.4` | As above, with optional server buying (spends in-game money) |
| `run buy-servers.js 0.4 pserv- true` | Dry-run a server purchase/upgrade plan |
| `run buy-servers.js 0.4` | Execute purchase/upgrade plan, spending up to the configured fraction |
| `run clean.js strays` / `managed` / `workers` / `share` / `all` | Stop selected framework processes; effects differ by mode |
| `run rent-capacity.js 60 0.5 false 10000` | Manage sharing from spare RAM |
| `run xp-farm.js` | Specialist XP-farming workload; inspect subject help before use |

The one-shot `hack.js`, `grow.js` and `weaken.js` are normal worker entrypoints
for `process.js`. `iteration.js`, `infect*.js` and `start-processes.js` are
internal/optional or legacy paths, not normal startup commands. See
[SCRIPT_DEPENDENCIES.md](SCRIPT_DEPENDENCIES.md) and
[LEGACY_SCRIPT_AUDIT.md](LEGACY_SCRIPT_AUDIT.md).

## Management and diagnostics

`check-infection.js` is the canonical console; `manager-console.js` forwards
arguments to it for compatibility.

```text
run check-infection.js
run check-infection.js runtime
run check-infection.js money
run check-infection.js security
run check-infection.js payouts
run check-infection.js share
run check-infection.js xp
run check-infection.js actions
run check-infection.js server <name>
run check-infection.js marketing
run logview.js <host>
```

Focused reports: `info-runtime.js`, `info-money.js`, `info-security.js`,
`info-payouts.js`, `info-share.js`, `info-player.js`, `info-stock.js`,
`info-startup-config.js`, `session-gains.js` and `info-diagnostic.js`.
Run a report with `run <script-name>`. Many reports write JSON under
`/data/manager/`; `info-diagnostic.js` writes `ai-diagnostic.json`. The
optional local bridge reads that file, not the entire game state automatically,
and exports only configured files. It does not generate reports. The startup
configuration report offers advice; current startup still uses its own supplied
arguments and defaults.

## Optional operations

- Contracts: `run info-contracts.js`, `run info-contract-triage.js`,
  `run test-contract-fixtures.js`, `run test-contract-dummies.js 3`,
  `run solve-contracts.js --dry`. Real submission requires `--live`;
  use `--type`, `--server`, or `--file` to restrict scope.
- Market: `run info-stock.js`, `run check-infection.js marketing`,
  `run startup.js --marketing` (console mode only, not trading).
  `run stock-trader.js` defaults to dry-run; `--live` places orders and
  `--live --loop` repeats. All actual trading is opt-in.
- Progression: `run info-player.js`, `run backdoor-check.js status`,
  `run backdoor-check.js routes`, `run info-progression-gaps.js`,
  `run info-infiltration.js`, `run faction-control.js`.
  Automation capabilities vary by player access; inspect subject help first.
- Darknet swarm: design proposal only, not a production system.

## Subject-specific help

Each `help-<subject>.js` is an explicit full reference for its topic and may
mention later capabilities. It does not execute the listed commands. It marks
referenced scripts `[OK]`, `[MISSING]` or `[DOC]`.

| Subject | Run | Covers |
|---|---|---|
| Market | `run help-market.js` | TIX / 4S reporting, strategy, order modes, market console |
| Contracts | `run help-contracts.js` | inventory, triage, 30 solvers, fixtures, dummy tests, safe live flag |
| Network | `run help-network.js` | startup, rooting, deployment, assignments, workers, optional infection |
| Servers | `run help-servers.js` | purchased servers, allocation, cleanup, startup recommendations |
| Share | `run help-share.js` | spare-RAM sharing, XP farm, faction share |
| Diagnostics | `run help-diagnostics.js` | unified console modes, child reports, logview, AI handoff |
| Progression | `run help-progression.js` | backdoors, factions, player stats, Dark Web, infiltration |
| Darknet | `run help-darknet.js` | planned (not installed) swarm architecture |
| Contracts alias | `run contract-help.js` | forwards to `help-contracts.js` |

Optional flags on canonical topic pages: `--short`, `--missing`, `--json`.

```text
run help-network.js --short
run help-contracts.js --missing
run help-diagnostics.js --json
```

See [current operator quick start](../STARTUP_v2_4.md) for parameters and
[base-game operations](BASE_GAME_OPERATIONS.md) for advanced details.
