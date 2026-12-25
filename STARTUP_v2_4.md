# Operator quick start — suite v3.0

The filename is retained for existing bookmarks and links.

**Contains spoilers.** New learners should start with [Bitburner Workshop](https://github.com/MooMF/bitburner-workshop).
This is an operating guide for the installed full suite; `run help.js` is an optional orientation.
See [complete command reference](docs/HELP_COMMANDS.md) for topic help, effects
and optional systems. The [current full manual](MANUAL.md) covers every script;
[architecture](ARCHITECTURE.md) explains the existing approach and
[troubleshooting](TROUBLESHOOTING.md) describes operating and recovery checks.
The older versioned architecture manual is historical.

## Bootstrapping, updating, and learning

From home in Bitburner:

```text
wget https://raw.githubusercontent.com/MooMF/bitburner-scripts/main/bitburnerFiles/update.js update.js
run update.js --dry
run update.js
run help.js
```

Only bootstrap `update.js` once. Future installs are `run update.js`; if necessary
restore the prior local version with `run update.js --rollback`. No game restart
is needed. Rerun startup when ready to replace running managed workers.
Tutorial alerts are opt-in: `run help.js --watch`.

## Normal full startup

After a reset or to clean/redeploy managed workers:

```text
run startup.js true false
```

The command cleans managed and sharing processes, optionally buys/upgrades
servers, deploys, assigns remote targets, enables controlled spare-RAM sharing
by default and opens the unified console. It does not buy servers by default.
A new learner can instead deploy core workers with `run upload.js` and
`run assign-targets.js 0.5 2 true`.

Full positional signature and current defaults, from `startup.js`:

| Position | Argument | Default |
|---|---|---|
| 1 | clean | true |
| 2 | buyServers | false |
| 3 | buySpendRatio | 0.75 |
| 4 | assignMinRam | 0.5 |
| 5 | assignPerHost | 2 |
| 6 | assignAllowMoneyHosts | true |
| 7 | startRent | true |
| 8 | rentMaxSharePct | 60 |
| 9 | rentReserveGb | 0.5 |
| 10 | rentIncludeHome | false |
| 11 | rentLoopMs | 10000 |
| 12 | consoleMode | overview |

Example with no server purchases and no share manager:

```text
run startup.js true false 0.75 0.5 2 true false
```

After changing capacity or assignments, check the console. Startup's current
arguments are hard-coded defaults unless explicitly overridden;
`run info-startup-config.js` produces diagnostic recommendations, not an
automatic change to startup.

## Console

`check-infection.js` is the canonical implementation; `manager-console.js` is
a backward-compatible alias. Examples:

```text
run check-infection.js
run check-infection.js runtime
run check-infection.js security
run check-infection.js money
run check-infection.js payouts
run check-infection.js share
run check-infection.js xp
run check-infection.js actions
run check-infection.js server <name>
run logview.js <host>
```

Generate a diagnostic for external analysis:

```text
run info-diagnostic.js
```

This writes `/data/manager/ai-diagnostic.json`. The optional bridge described in
[infrastructure guide](INFRASTRUCTURE.md) exports a configured
snapshot; rerun the diagnostic when you want fresh data.

## Purchased/cloud servers

Preview a plan without buying:

```text
run buy-servers.js 0.4 pserv- true
```

Spend using a 40% budget:

```text
run buy-servers.js 0.4
run startup.js true false
```

Or perform purchase and redeployment in one intentional command:
`run startup.js true true 0.4`. The owned-server registry is
`/data/purchased-servers.json`; runtime detection is API-first with registry
fallback (not a naming prefix).

## Remote assignment and sharing

Direct assignment defaults are different from those supplied by startup:

```text
run assign-targets.js 1 4 false true 128 8
```

In order: minWorkerRam, maxAssignmentsPerHost, allowMoneyHosts,
forceRemoteSmallTargets, localRamThreshold, reserveGb. The command stops and
reassigns previous remote managers; adjust for current RAM and targets.

Sharing arguments, in order: maximum share percent, reserve GB, include home,
loop milliseconds.

```text
run rent-capacity.js 60 0.5 false 10000
run clean.js share
```

Use the latter only when intentionally stopping the sharing workload.
`run clean.js managed` and `run clean.js workers` also interrupt their targeted
processes; `run clean.js all` is a broader framework cleanup.

## Optional operations

### Coding contracts

Review before submissions:

```text
run info-contracts.js
run info-contract-triage.js
run test-contract-fixtures.js
run test-contract-dummies.js 3
run solve-contracts.js --dry
```

Fixture and dummy tests do not submit real discovered contracts. Only use
`run solve-contracts.js --live` when ready to submit answers; filters include
`--type`, `--server` and `--file`. After a reset, rerun inventory and triage
rather than acting on stale handles.

### Market

```text
run check-infection.js marketing
run startup.js --marketing
run stock-trader.js
```

The named startup flag only chooses the detailed console view. Trading defaults
to dry-run; actual orders require `--live`, continuous orders require
`--live --loop`. Inspect `run help-market.js` and API access first.

### Progression

```text
run info-player.js
run backdoor-check.js status
run backdoor-check.js routes
```

Use topic help for optional commands and discoverability. The player's available
APIs govern what is possible. Planned systems are not activated by startup.

## Source-control policy

GitHub is authoritative; the game is a live integration test environment,
and the local checkout hosts infrastructure. Commit reviewed changes, install
with the updater, then validate and iterate. Do not commit personal config,
generated game state, or private telemetry. See [README](README.md) for the
operational suite and contributor policy.
