/**
 * Pull the maintained JavaScript files from MooMF/bitburner-scripts.
 * Bootstrap from the Bitburner terminal on home:
 * wget https://raw.githubusercontent.com/MooMF/bitburner-scripts/main/bitburnerFiles/update.js update.js
 *
 * run update.js          Install changed/new scripts on home
 * run update.js --dry    Check what would change, without installing
 * run update.js --rollback  Restore the last update's local originals
 *
 * Does not start/kill scripts, prune old scripts or copy generated game data.
 * After a successful update, use: run startup.js true false
 */
const REPO = "MooMF/bitburner-scripts";
const API = "https://api.github.com/repos/" + REPO;
const RAW = "https://raw.githubusercontent.com/" + REPO;
const PREFIX = "bitburnerFiles/";
const BACKUP = "/data/updater/last-backup.json";
const GENERATED = new Set(["catalog", "data", "found", "scripts"]);
const SHA = /^[a-f0-9]{40}$/;

/** @param {NS} ns */
export async function main(ns) {
    if (ns.getHostname() !== "home") {
        ns.tprint("Run update.js on home.");
        return;
    }
    const args = ns.args.map(String);
    if (args.length > 1 || (args.length && !["--dry", "--rollback", "--help"].includes(args[0]))) {
        ns.tprint("Usage: run update.js [--dry | --rollback | --help]");
        return;
    }
    if (args[0] === "--help") {
        ns.tprint("run update.js [--dry | --rollback] — sync source to home; restart separately.");
        return;
    }
    const temp = "/data/updater/tmp-" + ns.pid + ".txt";
    try {
        if (ns.ps("home").some(p => p.pid !== ns.pid && p.filename.replace(/^\//, "") === "update.js")) {
            throw new Error("Another updater is running.");
        }
        if (args[0] === "--rollback") {
            rollback(ns);
            return;
        }
        const head = await downloadJson(ns, API + "/commits/main", temp);
        const commit = head.sha;
        const treeSha = head.commit?.tree?.sha;
        if (!SHA.test(commit) || !SHA.test(treeSha)) throw new Error("Invalid GitHub commit response.");
        const tree = await downloadJson(ns, API + "/git/trees/" + treeSha + "?recursive=1", temp);
        if (tree.sha !== treeSha || tree.truncated || !Array.isArray(tree.tree)) {
            throw new Error("Incomplete or invalid GitHub tree.");
        }
        const files = tree.tree.filter(e =>
            typeof e.path === "string" && e.path.startsWith(PREFIX) && e.path.endsWith(".js") &&
            !GENERATED.has(e.path.slice(PREFIX.length).split("/")[0])
        ).map(e => {
            const path = e.path.slice(PREFIX.length);
            if (!safePath(path) || e.type !== "blob" || !["100644", "100755"].includes(e.mode) ||
                !SHA.test(e.sha) || !Number.isSafeInteger(e.size) || e.size <= 0) {
                throw new Error("Unexpected script entry: " + path);
            }
            return { path, sha: e.sha, size: e.size };
        }).sort((a, b) => a.path.localeCompare(b.path));

        const paths = new Set(files.map(f => f.path));
        if (paths.size !== files.length || !["startup.js", "upload.js", "process.js", "update.js"].every(p => paths.has(p))) {
            throw new Error("Script tree is incomplete or contains duplicates.");
        }

        const changes = [];
        for (const file of files) {
            const exists = ns.fileExists(file.path, "home");
            const old = exists ? ns.read(file.path) : null;
            if (exists && blobSha(old) === file.sha) continue;
            changes.push({ ...file, old });
            ns.tprint((exists ? "UPDATE " : "NEW    ") + file.path);
        }
        ns.tprint("Commit " + commit.slice(0, 12) + ": " + changes.length + " changed/new of " + files.length + " tracked scripts.");
        if (!changes.length || args[0] === "--dry") return;

        // Download and verify all changes before touching any executable file.
        for (const file of changes) {
            const url = RAW + "/" + commit + "/" + PREFIX + file.path.split("/").map(encodeURIComponent).join("/");
            file.code = await download(ns, url, temp);
            if (new TextEncoder().encode(file.code).length !== file.size || blobSha(file.code) !== file.sha) {
                throw new Error("Git blob verification failed: " + file.path);
            }
        }
        // Avoid clobbering edits made while network requests were in progress.
        for (const file of changes) {
            const current = ns.fileExists(file.path, "home") ? ns.read(file.path) : null;
            if (current !== file.old) throw new Error("Local script changed during download: " + file.path);
        }

        // Backup the exact pre-update state, including files that did not exist.
        const backup = { commit, files: changes.map(({ path, old, sha }) => ({ path, old, sha })) };
        const saved = JSON.stringify(backup);
        writeVerified(ns, BACKUP, saved);

        const attempted = [];
        try {
            // Update the updater itself last.
            changes.sort((a, b) => Number(a.path === "update.js") - Number(b.path === "update.js"));
            for (const file of changes) {
                attempted.push(file);
                writeVerified(ns, file.path, file.code);
            }
        } catch (error) {
            const failed = restore(ns, attempted.reverse());
            throw new Error("Install failed: " + error.message +
                (failed.length ? ". Restore failed for " + failed.join(", ") + "; backup retained." : ". Previous scripts restored."));
        }
        ns.tprint("Installed " + changes.length + " scripts. To redeploy: run startup.js true false");
        ns.tprint("Backup retained: run update.js --rollback");
    } catch (error) {
        ns.tprint("UPDATE ERROR: " + (error?.message || String(error)));
    } finally {
        if (ns.fileExists(temp, "home")) ns.rm(temp, "home");
    }
}

function safePath(path) {
    return typeof path === "string" && path.endsWith(".js") &&
        path.split("/").every(p => /^[A-Za-z0-9_.-]+$/.test(p) && p !== "." && p !== "..") &&
        !GENERATED.has(path.split("/")[0]);
}

async function download(ns, url, target) {
    if (ns.fileExists(target, "home")) ns.rm(target, "home");
    if (!await ns.wget(url, target, "home") || !ns.fileExists(target, "home")) {
        throw new Error("Download failed: " + url + " (check connection or GitHub rate limit)");
    }
    const content = ns.read(target);
    if (!content.length) throw new Error("Empty download: " + url);
    return content;
}

async function downloadJson(ns, url, target) {
    return JSON.parse(await download(ns, url, target));
}

function writeVerified(ns, path, value) {
    ns.write(path, value, "w");
    if (!ns.fileExists(path, "home") || ns.read(path) !== value) {
        throw new Error("Cannot write " + path);
    }
}

function restore(ns, files) {
    const failed = [];
    for (const { path, old } of files) {
        try {
            if (old === null) {
                if (ns.fileExists(path, "home") && !ns.rm(path, "home")) throw new Error("Cannot remove");
            } else writeVerified(ns, path, old);
        } catch {
            failed.push(path);
        }
    }
    return failed;
}

function rollback(ns) {
    if (!ns.fileExists(BACKUP, "home")) throw new Error("No previous update backup.");
    const backup = JSON.parse(ns.read(BACKUP));
    if (!SHA.test(backup.commit) || !Array.isArray(backup.files) || !backup.files.length ||
        new Set(backup.files.map(f => f.path)).size !== backup.files.length ||
        backup.files.some(f => !safePath(f.path) || !SHA.test(f.sha) || (f.old !== null && typeof f.old !== "string"))) {
        throw new Error("Invalid backup.");
    }
    for (const f of backup.files) {
        const current = ns.fileExists(f.path, "home") ? ns.read(f.path) : null;
        if (current !== f.old && (current === null || blobSha(current) !== f.sha)) {
            throw new Error("Rollback refused: " + f.path + " has since been edited.");
        }
    }
    const failed = restore(ns, [...backup.files].sort((a, b) => Number(a.path === "update.js") - Number(b.path === "update.js")));
    if (failed.length) throw new Error("Rollback incomplete: " + failed.join(", "));
    ns.tprint("Restored previous scripts. To redeploy: run startup.js true false");
}

// Git blob identifiers are SHA-1 over the UTF-8 bytes prefixed by "blob <length>\0".
// Small local implementation avoids assumptions about Web Crypto in Electron.
function blobSha(text) {
    const enc = new TextEncoder();
    const body = enc.encode(text);
    const header = enc.encode("blob " + body.length + "\0");
    const length = header.length + body.length;
    const padded = new Uint8Array(Math.ceil((length + 9) / 64) * 64);
    padded.set(header);
    padded.set(body, header.length);
    padded[length] = 128;
    const view = new DataView(padded.buffer);
    view.setUint32(padded.length - 8, Math.floor(length / 0x20000000));
    view.setUint32(padded.length - 4, (length * 8) >>> 0);
    const h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0];
    const w = new Int32Array(80);
    const rol = (x, n) => (x << n) | (x >>> (32 - n));
    for (let offset = 0; offset < padded.length; offset += 64) {
        for (let i = 0; i < 16; i++) w[i] = view.getInt32(offset + 4 * i);
        for (let i = 16; i < 80; i++) w[i] = rol(w[i-3] ^ w[i-8] ^ w[i-14] ^ w[i-16], 1);
        let [a,b,c,d,e] = h;
        for (let i = 0; i < 80; i++) {
            let f, k;
            if (i < 20) { f = (b & c) | (~b & d); k = 0x5a827999; }
            else if (i < 40) { f = b ^ c ^ d; k = 0x6ed9eba1; }
            else if (i < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8f1bbcdc; }
            else { f = b ^ c ^ d; k = 0xca62c1d6; }
            const t = (rol(a, 5) + f + e + k + w[i]) | 0;
            e = d; d = c; c = rol(b, 30); b = a; a = t;
        }
        [a,b,c,d,e].forEach((x,i) => { h[i] = (h[i] + x) | 0; });
    }
    return h.map(x => (x >>> 0).toString(16).padStart(8, "0")).join("");
}
