/** @param {NS} ns */
export async function main(ns) {
    const hosts = ["home", ...ns.scan("home")];
    let totalRam = 0, usedRam = 0;
    for (const host of hosts) {
        const max = ns.getServerMaxRam(host);
        const used = ns.getServerUsedRam(host);
        if (max <= 0) continue;
        ns.tprint(host + ": " + used + "/" + max + " GB");
        totalRam += max;
        usedRam += used;
    }
    ns.tprint("Total: " + usedRam + "/" + totalRam + " GB");
    ns.tprint("RAM utilisation: " + (totalRam ? 100 * usedRam / totalRam : 0).toFixed(2) + "%");
}
