/** @param {NS} ns */
export async function main(ns) {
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
    const found = visited;
    ns.tprint([...found].sort().join(", "));
    ns.tprint("Servers found: " + found.size);
}
