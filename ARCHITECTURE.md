# Architecture — current operational suite

**Gameplay spoilers.** This describes the existing implementation rather than a proposed replacement. Reviewed against the v3.0 development line at commit d908c261eeaeb4d4c6726dadf88fb10c473adb92. For the file-by-file API and side effects, see [manual](MANUAL.md).

## 1. Responsibility boundaries

| Layer | Responsibility | Entry points |
|---|---|---|
| Source distribution | Install verified tracked source on home; independent of game runtime | update.js |
| Orchestration | Start/replace the normal system in ordered phases | startup.js, clean.js |
| Deployment | Discover game servers, grant eligible root, copy and start payloads | upload.js |
| Allocation | Find appropriate remote hosts for target controllers | assign-targets.js |
| Control | Decide the next target action and affordable threads | process.js |
| Execution | Perform one action, no scheduling policy | hack.js, grow.js, weaken.js |
| Auxiliary utilisation | Share or XP use of spare capacity; faction work policy | rent-capacity.js, rent-share.js, xp-farm.js, faction-control.js |
| Observation | Collect reports; format console views; record trends | info-*.js, check-infection.js, session-gains.js, logview.js |
| Standalone systems | Intentional access, contract or market operations | backdoor-check.js, solve-contracts.js, stock-trader.js and tests |
| Optional external infrastructure | Export selected reports, optionally deploy workshop starter scripts | Python bridge in tools/ |

Why these are separate: a cheap execution worker can be multiplied by thousands of threads without carrying the controller's decision overhead, reports can be run independently of managed work, and an operator can replace only a layer intentionally. A child failing to start is not proof the orchestrator's other phases failed; inspect the individual result. No central global optimiser, transactional deployment or universal resource lock currently exists.

## 2. Standard runtime graph

```mermaid
flowchart TD
  git["GitHub tracked JavaScript"] --> updater["update.js on home"]
  updater --> files["Home source files"]
  operator["Operator"] --> startup["startup.js"]
  files -. "payload" .-> upload
  startup --> clean["clean.js (managed/share if enabled)"]
  startup --> buy["buy-servers.js (optional)"]
  startup --> upload["upload.js"]
  upload --> local["Local process.js"]
  upload --> catalog["iteration.js"]
  startup --> assign["assign-targets.js"]
  assign --> remote["Remote process.js"]
  local --> worker["One-shot hack / grow / weaken"]
  remote --> worker
  startup --> rent["rent-capacity.js (optional)"]
  rent --> share["rent-share.js"]
  startup --> console["check-infection.js"]
  console --> report["Focused info reports"]
  report --> json["JSON reports on home"]
  diagnostic["info-diagnostic.js (explicit)"] --> external["Private diagnostic snapshot"]
  external -. "optional bridge reads" .-> bridge["Local Python service"]
```

See [detailed dependency diagram](docs/SCRIPT_DEPENDENCIES.md) for optional branches and library imports. The arrows mean invocation/control or data flow as labelled, not a permanent service mesh. Upload copies old staged infection files but does not run their orchestrator in standard startup.

## 3. Startup and redeployment

Pseudocode (simplified from startup.js):

```text
require home and required entrypoints
if clean: run managed cleanup; wait; run share cleanup; wait
if requested: run buyer within configured cash budget; wait
run central upload; wait
run assignment with first three assignment parameters; wait
if requested: stop old home share manager; start share manager with configured args
remove restart-required marker if present
launch management console with chosen view
```

Startup illustrates separation of orchestration from resource policy: it sequences components and reports progress; controller scripts own local decisions. Nevertheless it currently uses its own positional defaults: info-startup-config writes suggestions, which the player must explicitly apply. Some child failures are reported in logs, so the final startup completion line is not a guarantee that every target is managed.

Deployment runs a visited-set traversal of the normal network, not just neighbors of home. It checks root, attempts available game access programs, replaces only its named remote payload, starts local managers for money hosts and catalogues files. The staged propagation alternative is a separate optional path with parent exclusion but no shared visited set; it is not the default.

## 4. Host versus target

A target is the money/security object being acted on; a host is where scripts consume RAM. A server with valuable money but little RAM is still a viable target if a separate worker has capacity.

Assignment pseudocode:

```text
discover normal network and owned-server set
stop existing remote managers and their target workers
eligible hosts = rooted, sufficiently large, allowed by money-host policy
prefer owned capacity when scoring hosts
copy controller + worker scripts to eligible hosts
find rooted money targets requiring remote management / eligible small local targets
rank targets
for each target:
    if relocating local manager: stop its managed processes
    choose worker with remaining assignment slots, sufficient RAM and reserve
    if none: record failure
    else: exec process.js with target as argument
summarise what started, failed or was skipped
```

Limitations: replacing an assignment is not atomic and a local manager may already have been stopped when a remote launch fails. Counting managers does not guarantee there is room for action workers. Ownership comes from game API with registry fallback; naming prefixes do not identify ownership. Existing local managers can remain for other targets.

## 5. Reactive money control

The persistent controller runs on the worker, reads target state and launches an appropriate one-shot worker. With default parameters it chooses security repair above min+5, preparation below 85% money, then a roughly 10%-target hack.

```text
repeat:
    read target security, money and action estimates
    if security > minimum + buffer:
        action = weaken
        threads = ceil((security - minimum) / weakenPerThread)
    else if money < maxMoney * readinessRatio:
        action = grow
        threads = ceil(growthAnalyze(target, maxMoney / max(money, 1)))
    else:
        action = hack (or one weaken if hackAnalyze <= 0)
        threads = max(1, floor(hackTargetRatio / hackPerThread))
    cancel incompatible same-host workers for this target
    if not already running desired worker:
        compute affordable threads under host RAM, reserve and utilisation limits
        if affordable: start action worker
    write target state on execution host
    sleep
```

Example using illustrative numbers rather than a fixed game server: max money $100m, current money $30m, min security 4 and current security 11. The first decision is weaken, because 11 > 9. After security drops within the buffer, the next decision is grow, because $30m < $85m. It estimates growth toward $100m. When money is above the threshold and security within buffer, the next action is hack. Each cycle remeasures state rather than assuming an earlier action succeeded. The hack fraction is a thread-estimate policy, not a promised payout; at least one thread can exceed the desired fraction if a single thread is strong.

The worker wrapper simply awaits one action. The RAM budget belongs to the execution host, and current use includes other scripts. A small machine can have enough RAM for a manager but not a worker. Even with free total fleet RAM, no individual host may meet the allocation policy. This is reactive prioritisation, not timed HWGW batching. Interrupted long actions can be wasted, and multiple managers sharing a host compete rather than reserve globally.

## 6. Capacity policy

The optional buyer budgets from cash at its start, fills available server slots with affordable power-of-two RAM, then upgrades when possible. Upgrades stop existing work; the purchased-server registry and restart marker communicate changed capacity. The marker is advisory, not a daemon triggering redeployment. A buyer dry-run is not a metadata-perfect no-op.

Share allocation computes a host budget from the ceiling percentage less observed non-share RAM and explicit reserve. It rounds down to a feasible whole number of rent-share threads, compares current versus desired and avoids minor reallocations. The manager can consume RAM competitors would otherwise use; balancing is periodic, not instantaneous. Sharing improves faction reputation effectiveness, not direct money rental. The default standalone reserve is 1024 GB; startup explicitly uses 0.5 GB.

XP farming separately uses marked weaken workers to earn experience while bounding its own capacity use. It is not a source of hacked cash. Faction-control can attempt player work and manages the same share worker type as rent-capacity. Because neither controls the other, the operator chooses one sharing policy. It is unsafe to assume a manager's PID and its workers have identical lifetimes.

## 7. Observation and data flow

```mermaid
flowchart LR
  state["Current game state / remote processes"] --> runtime["info-runtime"]
  state --> money["info-money / security / payouts"]
  state --> sharing["info-share"]
  runtime --> j["/data/manager/*.json"]
  money --> j
  sharing --> j
  j --> console["check-infection views"]
  j --> advice["info-startup-config advice"]
  state --> diagnostic["info-diagnostic"]
  diagnostic --> report["ai-diagnostic.json"]
  report --> bridge["Optional read-only bridge"]
  state --> gains["session-gains baseline/delta"]
```

The console requests five independent report scripts with a caller stamp, waits for completion or timeout, and reads whatever report files are available. It is a snapshot and can show stale data if a child launch failed. Market mode uses info-stock instead; XP data is read from the farm's last report. The independently generated diagnostic report is not produced by opening the console.

Payout forecasts use sampled state and estimates, not realised profit. Source reports may have independent configuration thresholds; if custom controllers use different ratios, the display's notion of readiness can differ. Compare actual worker state and records for decisions. Use session-gains to measure realised changes, accounting for spending.

### Generated files and ownership

| Path | Producer | Meaning |
|---|---|---|
| /data/updater/last-backup.json (home) | update.js | Local last-install rollback |
| /data/purchased-servers.json (home) | buy-servers.js | Owned-capacity registry |
| restart-required.txt (home) | live buyer | Capacity changed; startup clears marker |
| /data/process-*.json / process-error-*.txt (worker host) | process.js | Per-target decisions/errors |
| /found/*_files.json | iteration.js | Remote inventories copied to home |
| /data/manager/*.json (typically home) | reports/managers | Snapshots, forecasts, test results and advice |
| /data/session-gains-*.json | session-gains.js | Comparison baselines and latest snapshot |
| /data/tutorial/progress.json | help.js | Local suite orientation progress |

Files may become stale and do not represent executable repository source. A bridge reads configured files only; publication is optional to an explicitly private destination. Do not commit these paths to the public repo.

## 8. Independent subsystem pipelines

**Contracts:** inventory validates original handles and preserves each reward-bearing handle separately; triage reports likely priorities; executor reads inventory, rereads live type/data/tries, dispatches via the shared solver library, and submits only with --live. Both fixture and game dummy tests use the same library. Triage does not govern the actual execution queue. Older iteration still attempts .cct copying; the contract pipeline itself does not need or trust copies.

**Market:** info-stock samples current positions and accessible data; the market console renders it and most recent action report. Trader independently evaluates 4S forecasts, exits weak long positions, selects strong entries under commission and budget constraints, and executes only when opted in. No central shared cash budget with buyer. Neither report nor marketing startup starts trading.

**Progression:** backdoor status builds fresh routes, optional auto invokes available Singularity; player, progression-gap and infiltration tools observe capabilities. Optional faction-control may affect player work. The ordinary money system has no dependency on Singularity. Darknet swarm is a design document, not an implemented branch. See [base-game operations](docs/BASE_GAME_OPERATIONS.md).

**Help:** the suite's help.js index uses capability detection and self-assessed completion; topic help lists commands rather than running them. The independent Workshop has its own learning sequence. Workshop worked solutions are isolated and not installed by the suite updater.

## 9. Source, tests and known boundaries

GitHub main is the canonical source; installed game files and running scripts are separate state. The local checkout supplies optional infrastructure and tests, not another source of truth. A successful source install does not prove in-game compatibility. Preserve historical tags as historical context; verify the manual against source and test changes in an appropriate live game before reporting validated behavior. See [infrastructure](INFRASTRUCTURE.md) and [legacy audit](docs/LEGACY_SCRIPT_AUDIT.md).
