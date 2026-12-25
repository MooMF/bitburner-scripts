import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
async function run(file, overrides) {
    const code = await readFile(new URL("../" + file, import.meta.url), "utf8");
    const {main} = await import("data:text/javascript;base64," + Buffer.from(code).toString("base64"));
    const output = [];
    await main({args: [], tprint: s => output.push(String(s)), ...overrides});
    return output;
}
test("01: unique inventory in a two-hop cyclic fixture", async () => {
    const graph = {home:["A","B"], A:["home","B","C"], B:["home","A"], C:["A"]};
    const output = await run("01-neighbours.js", {scan: h => graph[h]});
    assert.equal(output.at(-1), "Servers found: 3");
    assert.equal(new Set(output[0].split(", ")).size, 3);
});
test("02: network visits the distant host", async () => {
    const graph = {home:["A"], A:["home","B"], B:["A","C"], C:["B","D"], D:["C"]};
    const output = await run("02-network.js", {scan: h => graph[h]});
    assert.deepEqual(output, ["A, B, C, D", "Servers found: 4"]);
});
test("03: capacity-weighted percentage", async () => {
    const output = await run("03-capacity.js", {
        scan: () => ["B","empty"],
        getServerMaxRam: h => ({home:8,B:32,empty:0})[h],
        getServerUsedRam: h => h === "home" ? 8 : 0
    });
    assert.deepEqual(output.slice(-2), ["Total: 8/40 GB", "RAM utilisation: 20.00%"]);
});
test("04: normal and large counters retain precision", async () => {
    const ns = {getHostname:()=>"home", getServerMaxRam:()=>8};
    assert.equal(JSON.parse((await run("04-report.js", ns))[0]).counter, 42);
    assert.equal(JSON.parse((await run("04-report.js", {...ns,args:["--large"]}))[0]).counter, "9007199254740993");
});
test("05: three samples cache stable capacity calls", async () => {
    let capacityReads = 0, usageReads = 0;
    const output = await run("05-sampling.js", {
        scan: () => ["B"],
        getServerMaxRam: () => { capacityReads++; return 8; },
        getServerUsedRam: () => ++usageReads,
        sleep: async () => {},
    });
    assert.equal(capacityReads, 2);
    assert.equal(usageReads, 6);
    assert.deepEqual(output, ["Sample 1: 3/16 GB", "Sample 2: 7/16 GB", "Sample 3: 11/16 GB", "Capacity reads: 2; Usage reads: 6"]);
});

test("02: cycle terminates and each vertex is scanned once", async () => {
    const graph = {home:["A", "B"], A:["home", "B"], B:["A","home","C"], C:["B"]};
    const reads = [];
    const output = await run("02-network.js", {scan: h => { reads.push(h); return graph[h]; }});
    assert.equal(output.at(-1), "Servers found: 3");
    assert.equal(reads.length, 4);
    assert.equal(new Set(reads).size, 4);
});
test("03: no RAM yields a finite zero percentage", async () => {
    const output = await run("03-capacity.js", {scan:()=>[],getServerMaxRam:()=>0,getServerUsedRam:()=>0});
    assert.equal(output.at(-1), "RAM utilisation: 0.00%");
});
