# 05 — Reduce redundant diagnostic work

> **Worked explanation (solution spoilers).**

[Return to the workshop](https://github.com/MooMF/bitburner-workshop) · [Complete reference script](05-sampling.js)

## What went wrong?

The starter reads capacity and used RAM for every listed host in each of three samples. Capacity is assumed constant during this short, four-second experiment; usage can change at any sample. For N hosts the script reads each property 3N times. The capacity reads repeat information without improving the samples under that assumption.

## How to solve it

Move the capacity calculation outside the sampling loop. Retain the usage reads inside it.

```js
let total = 0;
for (const host of hosts) {
    total += ns.getServerMaxRam(host);
    capacityReads++;
}
for (let sample = 1; sample <= 3; sample++) {
    let used = 0;
    for (const host of hosts) {
        used += ns.getServerUsedRam(host);
        usageReads++;
    }
    ns.tprint("Sample " + sample + ": " + used + "/" + total + " GB");
    if (sample < 3) await ns.sleep(2000);
}
```

This is **caching** stable information for reuse. Keep both counters and all three output samples so you can prove what changed.

## Verify the result

For N hosts, compare the counters:

| Reads | Before | After |
|---|---:|---:|
| Capacity | 3N | N |
| Usage | 3N | 3N |

The capacity call count falls by two-thirds. The sampling delays and number of usage readings are unchanged. Do not claim that script runtime or RAM cost fell by the same amount: the counters measure API calls, not elapsed time or Netscript RAM allocation.

## What might be improved?

- If capacity changes after a purchased-server upgrade, the cached total becomes stale. Decide when to refresh it (on a relevant event, or at a documented interval).
- Longer-lived reports should also revisit the host list as the network changes.
- Measure elapsed time and output correctness before adopting more aggressive caching. Optimisation is a hypothesis to test, not an automatic improvement.

## Further reading

- In-game documentation: `ns.getServerMaxRam`, `ns.getServerUsedRam`, `ns.sleep`.
- [JavaScript for loop](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for).
