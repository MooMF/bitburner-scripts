/** @param {NS} ns */
export async function main(ns) {
    const report = {
        hostname: ns.getHostname(),
        ram: ns.getServerMaxRam(ns.getHostname()),
        counter: ns.args.includes("--large") ? 9007199254740993n : 42,
    };
    try {
        const json = JSON.stringify(report, (_key, value) => typeof value === "bigint" ? value.toString() : value);
        ns.tprint(json);
    } catch (error) {
        ns.tprint("Report failed: " + error.message);
    }
}
