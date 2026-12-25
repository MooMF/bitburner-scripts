# 01 — Count each server once

> **Worked explanation (solution spoilers).** Try the starter yourself first.

[Return to the workshop](https://github.com/MooMF/bitburner-workshop) · [Complete reference script](01-neighbours.js)

## What went wrong?

The starter builds an array (a list) of server names. It starts with the neighbours of `home`, then looks at each neighbour's neighbours. In JavaScript, an array can store the same value more than once. Every call to `found.push(neighbour)` adds another entry, even if that name is already in the array.

Imagine these connections: home—A, home—B, A—B and A—C. The initial list is A, B. Scanning A adds B and C; scanning B adds A. The result is A, B, B, C, A: five entries but only three distinct remote computers.

## How to solve it

A JavaScript **Set** is a collection that stores each distinct value only once. It is ideal when we care about which computers exist, not how many routes lead to them.

Open your starter with `nano workshop-01-neighbours.js`. Make these four edits:

| Before | After |
|---|---|
| `const found = [...first];` | `const found = new Set(first);` |
| `found.push(neighbour)` | `found.add(neighbour)` |
| `found.join(", ")` | `[...found].join(", ")` |
| `found.length` | `found.size` |

The word `const` gives a value a name. The new Set initially contains the names in `first`. Adding B again does nothing because it is already present. A Set has a `size` property rather than an array's `length`; spreading it into a new array with `[...found]` lets us use `join` to print the names separated by commas.

Save your script and run `run workshop-01-neighbours.js` again. In the example above the result is three distinct names. Some live networks will not show the duplication symptom naturally; the example and the workshop fixture give a reproducible case.

## What might be improved?

- Try sorting the output to make reports easier to compare.
- Why do we exclude `home`? Decide deliberately what the count represents.
- The program still only explores two hops. Don't change this yet: the next exercise investigates that limitation.

## Further reading

- In-game documentation: `ns.scan` and `ns.tprint`.
- [JavaScript Set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
