# Workshop reference implementations — spoilers

These are example fixes for the independent [Bitburner Workshop](https://github.com/MooMF/bitburner-workshop).
Try the investigations there yourself before reading these files. Each is a
standalone Netscript example. They live outside bitburnerFiles/ intentionally:
the normal operational updater does not install them.

| Exercise | Approach | Remaining design consideration |
|---|---|---|
| [01](01-neighbours.md) | Unique host set within the original scope | Scope still limited to two hops |
| [02](02-network.md) | Queue and visited set | A changing network may require a fresh scan |
| [03](03-capacity.md) | Capacity-weighted utilisation | Only describes the defined sample fleet |
| [04](04-report.md) | Encode BigInt as decimal strings | Consumers need a schema to recover types |
| [05](05-sampling.md) | Cache capacity for a bounded observation window | Invalidate cache if server capacity changes |

Each linked walkthrough explains the cause, a possible fix, how to verify it, and
what to improve next. These are illustrative solutions, not globally optimal implementations.
Run them under different game conditions and try to improve them. Tested
against mock fixtures; live-game validation remains to be done.

For Node.js 20+, run `node --test workshop-solutions/tests/reference.test.mjs`
from the reference repository root to check the example fixes.
