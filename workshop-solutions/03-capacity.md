# 03 — Interpret the RAM dashboard

> **Worked explanation (solution spoilers).**

[Return to the workshop](https://github.com/MooMF/bitburner-workshop) · [Complete reference script](03-capacity.js)

## What went wrong?

The starter calculates an individual percentage for each machine, then averages those percentages. That is the mean of host utilisation, not the fraction of total available RAM that is in use.

| Host | Used | Capacity | Host utilisation |
|---|---:|---:|---:|
| A | 8 GB | 8 GB | 100% |
| B | 0 GB | 32 GB | 0% |
| Total | 8 GB | 40 GB | 20% |

The average of 100% and 0% is 50%. But only 8 of the total 40 GB is used, so fleet utilisation is 20%. A larger machine must contribute proportionally more to a fleet-capacity metric.

## How to solve it

The starter already accumulates `usedRam` and `totalRam`. Use those sums to calculate the required metric:

```js
const percentage = totalRam > 0 ? 100 * usedRam / totalRam : 0;
ns.tprint("RAM utilisation: " + percentage.toFixed(2) + "%");
```

The conditional expression (`condition ? valueIfTrue : valueIfFalse`) prevents division by zero. Remove the now-unnecessary percentage sum and counter. Keep the scope of the original report: home and its immediate neighbours.

## Verify the result

Compare the printed percentage with the totals using a calculator. Test a fleet that has zero usable RAM; the reference defines that result as 0.00%, without NaN. On a network where every server has equal capacity, the original formula may happen to give the same result, which is why the unequal-capacity fixture matters.

## What might be improved?

- A zero-capacity fleet could display "N/A" rather than zero, if the dashboard's contract allows it.
- Both metrics can be useful if labelled correctly: mean per-host utilisation versus total fleet utilisation.
- Add available RAM and distinguish unused, unrooted and reserved capacity if the report later expands beyond its current scope.

## Further reading

- In-game documentation: `ns.getServerMaxRam` and `ns.getServerUsedRam`.
- [Conditional operator](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Conditional_operator).
