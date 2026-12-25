# 04 — Preserve diagnostic data

> **Worked explanation (solution spoilers).**

[Return to the workshop](https://github.com/MooMF/bitburner-workshop) · [Complete reference script](04-report.js)

## What went wrong?

Run the starter normally and then with `--large`. Its counter changes from the number 42 to the BigInt literal `9007199254740993n`. The `n` marks a BigInt, an integer type that can represent values beyond JavaScript's safe integer range.

`JSON.stringify` serialises ordinary numbers, but throws for a BigInt by default. The starter catches the error and prints it. Converting the BigInt to a Number may lose precision: 9007199254740993 cannot be represented exactly as a JavaScript Number.

## How to solve it

JSON.stringify accepts an optional **replacer** function. It gets a property key and value, and returns the value to encode. Preserve ordinary values and represent BigInts as decimal strings:

```js
const json = JSON.stringify(report, (_key, value) =>
    typeof value === "bigint" ? value.toString() : value
);
```

Here `typeof` checks the type. The underscore in `_key` is just a naming convention showing that the parameter is not used. The function returns a string only for BigInts; the normal number remains a number.

## Verify the result

```text
run workshop-04-report.js
run workshop-04-report.js --large
```

The first report should contain a numeric counter of 42. The second should contain a quoted counter string of exactly "9007199254740993". Both should be valid JSON. Compare all digits, not a rounded display.

## What might be improved?

- A consumer of the JSON needs a documented schema to distinguish decimal strings representing BigInts from ordinary text.
- If exact type recovery is required, consider a clearly specified typed representation and matching decoding logic.
- Report the type and field path on failure rather than merely hiding the error.

## Further reading

- [JavaScript BigInt](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/BigInt).
- [JSON.stringify and its replacer argument](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify).
