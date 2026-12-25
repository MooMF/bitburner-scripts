# 02 — Discover the whole network

> **Worked explanation (solution spoilers).**

[Return to the workshop](https://github.com/MooMF/bitburner-workshop) · [Complete reference script](02-network.js)

## What went wrong?

The starter uses a Set, so it counts each discovered server once. Its loop, however, iterates over `[...found]`, an array made from the Set **before** the loop runs. Adding a new hostname to the Set does not add it to that already-created array. The program scans only the original neighbours of home and misses servers farther away.

For home—A—B—C—D, it finds A and B but never scans B, so it never finds C or D.

## How to solve it

Maintain two collections:

- A Set called `visited` for names already discovered.
- An array called `pending` for computers that need scanning.

Start both with "home". Advance an index along the pending array. For each computer, ask the game for its neighbours. If a neighbour is new, add it to both collections immediately. The array can grow while the loop runs.

```js
const visited = new Set(["home"]);
const pending = ["home"];
for (let i = 0; i < pending.length; i++) {
    for (const neighbour of ns.scan(pending[i])) {
        if (visited.has(neighbour)) continue;
        visited.add(neighbour);
        pending.push(neighbour);
    }
}
visited.delete("home");
```

This is a form of **breadth-first search**. The visited Set stops cycles from causing an endless loop. After discovery, print the visited names and their count. The reference script shows the complete program.

## Verify the result

Run your revised script. For the chain above it should report four non-home servers. In a cyclic network it should terminate, and each reachable server (including home) should be scanned no more than once. The supplied mock tests use both shapes.

## What might be improved?

- Keep the parent of each discovered computer to reconstruct routes.
- Separate the reusable traversal function from the display logic.
- A network that changes during a scan may need a fresh inventory. Think about when to rescan rather than assuming this snapshot is permanently correct.

## Further reading

- In-game documentation: `ns.scan`.
- [JavaScript for loop](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for).
- [JavaScript Set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
