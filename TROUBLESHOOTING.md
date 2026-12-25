# Troubleshooting and operating observations

**Gameplay spoilers.** Current suite reference: [quick start](QUICKSTART.md), [manual](MANUAL.md), [architecture](ARCHITECTURE.md).

The default system is a feedback loop, not a guarantee of continuous cash generation. Check before intervening; many operations replace processes, reset measurement baselines or consume game resources.

## Start with a fresh snapshot

```text
run check-infection.js overview
run check-infection.js runtime
run check-infection.js actions
run info-diagnostic.js
```

Use the runtime view for actual processes and deployment; actions is advice, not a list of performed fixes. The diagnostic JSON is independent of the console and must be regenerated for an up-to-date external report. If console children fail to start, stale snapshots may be displayed. Check timestamps in reports and the child-launch warnings. If home RAM is low, run focused reports individually when space permits.

## What good looks like

| View | Healthy tendency | Investigate when |
|---|---|---|
| Overview | Number of rooted servers and managed targets grows as capabilities unlock; active preparation/hack work | Rooted money targets remain unmanaged despite eligible host capacity |
| Runtime | Current payload exists on active hosts, controllers have workers or a clear reason for waiting | Missing payload, repeated launch failures, idle managers, stale remote assignments |
| Money | Some targets being restored and others ready for hacking; changes over time | Money never recovers on managed targets, or continually falls without recovery |
| Security | Excess security tends down during preparation; may rise during grow/hack | Persistently high excess without appropriate weaken workers |
| Payouts | Reasonable estimated readiness/cycle times relative to available workers | Estimates are implausible, target never becomes ready, or actual results diverge |
| Share | Intended manager active, controlled share allocation, spare RAM left for core actions | Share monopolises RAM, competing managers churn worker PIDs, no share power when expected |
| XP | Selected target and marked workers present during deliberate XP mode | Manager/worker reports stale, no feasible threads, or money work starved |
| Actions | Suggested next observations narrow the problem | Repeated identical recommendations despite changes; inspect inputs and thresholds |
| Market | Accessible data, correct positions, latest report corresponds to chosen mode | Stale trader signals, missing APIs, or unexpected live orders |

There is no universal good RAM utilisation percentage. Early play can have very few rooted hosts; later much capacity can be owned but deliberately unallocated. A low fleet-wide percentage may reflect ineligible or tiny hosts, reserves, or a home-heavy denominator. High utilisation can be a problem if no manager has enough RAM to launch a necessary worker. Consider the per-host view and thread sizes.

## Symptom → checks → intervention

### New scripts do not appear, or old versions still run

1. On home, `run update.js --dry`. Verify the commit and tracked script count.
2. If missing/changed scripts are listed, run update.js and inspect verification errors.
3. If no changes are found but a command differs, check path, actual source commit and host. The updater installs on home only.
4. If the file is updated but remote processes still behave as before, use `run startup.js true false` to replace managed workloads intentionally. This is not needed to run a new standalone command on home.
5. If installation fails, don't restart on incomplete source. Inspect the error; rollback is available via `run update.js --rollback` for the last backed-up update, then redeploy.

Updates never prune old/untracked files, so extra filenames in ls are not evidence of a failed install. No restart of Bitburner is required.

### Startup prints completion but little is running

- In the startup tail inspect each phase; an unsuccessful child may have printed a warning.
- Check available home RAM, missing child scripts, root/access, target eligibility and actual host RAM. Run `run help-network.js --missing` and runtime view.
- Run deployment or assignment independently to see its detailed output. These are disruptive: wait for each, and only run after choosing to reconfigure.
- If newly obtained programs or a capacity upgrade changed the fleet, rerun normal startup (buy false). Confirm the resulting runtime view rather than relying on the marker alone.

### Target has no income / a controller appears idle

```text
run check-infection.js server foodnstuff
```

Replace the example with the target under investigation. Find the actual controller's execution host; `run logview.js <worker-host>` and inspect process and worker PIDs/args. Check the per-target /data/process-*.json or error report on that host. Target money may be low, security may require multiple long weaken operations, or a small host may lack worker RAM. The controller's default 8 GB reserve can prevent action even though the manager fits.

If no suitable remote host is available, review assignment policy and game capacity. If a manager is active but cannot launch, adding more managers may make matters worse. Do not manually hack a controlled target just because a single snapshot shows no hack worker. Compare successive snapshots over at least the estimated action time.

### Money low / security high

A low-money target is normal during preparation. The controller repairs security above its threshold first; growing also increases security, so it may return to weaken before hacking. Payout estimates are not exact schedules. Check whether workers remain active long enough to finish and whether actual money/security is moving. A high hack fraction, repeated independent manual workers or constant reassignments can cause churn.

If settings were customised, pass corresponding thresholds to the focused reporters (see manual) before treating default readiness indicators as authoritative. Use logs and actual state, not a default report threshold, to diagnose your custom policy.

### Share or XP takes too much RAM / no share threads

View `run check-infection.js share` and `run info-share.js`. Compare target worker RAM requirements to the share manager ceiling and reserve. Standalone rent-capacity defaults to a large 1024 GB reserve; startup uses 0.5 GB. A reserve larger than a host's capacity naturally selects zero.

To stop normal sharing intentionally:
```text
run clean.js share
```
A separately running faction-control can recreate share threads; stop its PID as well. To stop XP, kill the running xp-farm manager PID and then run `run xp-farm.js stop`. Killing the workers alone does not stop its loop. Review a fresh runtime report before restarting one chosen allocation mode.

### Purchased server upgraded but idle

Check the buyer log and owned registry; upgrades kill processes on the affected host. Redeploy after a successful purchase/upgrade, then inspect assignment successes and failures. If you ran a dry plan, no real new capacity exists; its registry/marker writes are not proof of purchase. Don't buy more merely because a remote assignment hasn't been restarted.

### Contracts absent, invalid or rejected

Refresh inventory after reset or changed files:
```text
run info-contracts.js
run info-contract-triage.js
run test-contract-fixtures.js
run test-contract-dummies.js 3
run solve-contracts.js --dry
```
Different servers may hold similar contracts with separate rewards. The executor revalidates live handles, not copies or prior answers. If unsupported or failed, inspect the recorded type and input, fix the library and run matching dummy/fixture tests. Never repeatedly use --live on a rejected answer. Tests use dummy files, not real discovered contracts.

### Market view unavailable / orders differ from dry-run

Check TIX/4S access using info-stock.js; no scripts purchase these capabilities for you. Dry trader requires both TIX and 4S TIX. The marketing dashboard is not a trader. Dry decisions use current cash and do not simulate sale proceeds; quotes and game state can change between cycles. Check stock-trader.json and available cash before using live mode. Kill a live loop by PID. The buyer and trader do not coordinate cash reserves with one another.

### Backdoors or faction operations unavailable

Run backdoor-check.js status/routes and info-player.js. These reports are useful without Singularity. Auto backdoor installation and faction work are API-gated; do not repeatedly invoke unavailable features. Follow printed manual route where appropriate. Do not opt into world-daemon operations unintentionally.

## Comparing runs

Use session-gains before and after a meaningful period of steady operation; watch mode periodically compares the current snapshot against baseline and previous. Report actual cash change separately from income-source rates and money spent. Do not reset the baseline mid-experiment. A change in skill, new access, server capacity, market trades or reset can make two measurements non-comparable. Change one setting at a time when possible.

## External diagnostic problems

- No report file: generate `run info-diagnostic.js` on home. Bridge polls an existing file, not gameplay itself.
- Report stale: rerun the diagnostic and wait for the configured polling interval; inspect bridge output.
- Remote API offline: confirm the bridge is listening on the exact configured loopback port, WSS disabled, and game connected. Separate browser and desktop use separate ports/profiles.
- Python dependency conflict: use the dedicated virtual environment, not the system Python.
- Publication refused: verify the explicitly configured destination is initialized and private, and the local GitHub CLI is authenticated. Don't make a diagnostics repository public to solve access.
- Workshop deployment shows PROTECTED: preserve learner code; do not attempt to bypass protection. See [test environment instructions](docs/REMOTE_API_TEST_ENV.md).

See [infrastructure](INFRASTRUCTURE.md) for setup and verification.

## Escalating a bug

Record the source commit, game version, exact command/args, observed result, relevant log and report timestamps, and expected behavior. Keep diagnostic exports private and strip personal paths or IDs before opening a public issue. Save a game backup before risky integration tests. A documentation-only change does not require a game redeploy.
