/**
 * The spoiler-light, self-paced tutorial index.
 * run help.js                     Show available lessons and next exercise
 * run help.js --lesson <id>       Read one available lesson
 * run help.js --done <id>         Mark an exercise complete (self-assessed)
 * run help.js --watch             Watch for newly available lessons
 * run help.js --all               Explicitly reveal the full catalogue
 * run help.js --json              Export only currently available lessons
 *
 * No gameplay actions are executed here. Only --done and --watch persist
 * tutorial progress in /data/tutorial/progress.json (not game source).
 */
const STATE = "/data/tutorial/progress.json";
const UPSTREAM = "https://raw.githubusercontent.com/MooMF/bitburner-scripts/main/bitburnerFiles/";
const LESSONS = [
    {
        id: "hello", title: "Your first program", unlocked: () => true,
        goal: "Learn the main function, variables, arguments and terminal output.",
        commands: ["nano tutorial-first.js", "run tutorial-first.js", "run tutorial-first.js Ada"],
        exercise: [
            "Paste the following into tutorial-first.js, save and exit:",
            "export async function main(ns) {",
            '    const name = String(ns.args[0] ?? "world");',
            '    ns.tprint("Hello, " + name);',
            "}",
            "Change the message and run both examples. What happens without an argument?"
        ]
    },
    {
        id: "access", title: "Explore and gain access", unlocked: () => true,
        goal: "Learn how to inspect nearby machines and obtain root access.",
        commands: ["scan", "connect <nearby-server>", "analyze", "nuke", "home"],
        exercise: [
            "Choose a nearby money server with no required open ports and an attainable hacking level.",
            "Replace <nearby-server> with its actual name. Inspect it before using nuke.",
            "Return to home. Notice that root access and hacking level are separate requirements."
        ]
    },
    {
        id: "worker", title: "Write a feedback loop", unlocked: c => c.hackable > 0,
        goal: "Use conditionals, a loop and asynchronous calls to manage one target.",
        commands: ["nano tutorial-worker.js", "run tutorial-worker.js <rooted-money-server>", "ps", "kill <pid>"],
        exercise: [
            "Paste this simple demonstration into tutorial-worker.js:",
            "export async function main(ns) {",
            "    const target = String(ns.args[0] ?? '');",
            "    if (!target || !ns.serverExists(target) || !ns.hasRootAccess(target) ||",
            "        ns.getHackingLevel() < ns.getServerRequiredHackingLevel(target) ||",
            "        ns.getServerMaxMoney(target) <= 0) {",
            "        ns.tprint('Choose a rooted, hackable money server.'); return;",
            "    }",
            "    const min = ns.getServerMinSecurityLevel(target);",
            "    const max = ns.getServerMaxMoney(target);",
            "    while (true) {",
            "        if (ns.getServerSecurityLevel(target) > min + 5) await ns.weaken(target);",
            "        else if (ns.getServerMoneyAvailable(target) < max * 0.75) await ns.grow(target);",
            "        else await ns.hack(target);",
            "    }",
            "}",
            "Run against a target you inspected. Observe the log and change one threshold.",
            "Stop the exercise worker using its PID before trying managed deployment."
        ]
    },
    {
        id: "network", title: "Discover and organise a network", unlocked: c => c.rootedMoney >= 2,
        goal: "Use arrays, a queue and a Set to visit machines without revisiting cycles.",
        commands: ["nano tutorial-scan.js", "run tutorial-scan.js"],
        exercise: [
            "Create tutorial-scan.js:",
            "export async function main(ns) {",
            "    const seen = new Set(['home']);",
            "    const queue = ['home'];",
            "    for (let i = 0; i < queue.length; i++) {",
            "        for (const next of ns.scan(queue[i])) {",
            "            if (seen.has(next)) continue;",
            "            seen.add(next); queue.push(next);",
            "        }",
            "    }",
            "    ns.tprint('Discovered ' + seen.size + ' machines.');",
            "}",
            "Try adding a count of rooted machines using ns.hasRootAccess().",
            "Think about how discovery can be separated from deployment."
        ]
    },
    {
        id: "framework", title: "Deploy a coordinated system",
        unlocked: c => c.rootedMoney >= 2 && c.homeRam >= 32,
        goal: "Learn to separate orchestration, decisions and one-shot workers.",
        commands: [
            "wget " + UPSTREAM + "update.js update.js",
            "run update.js --dry", "run update.js",
            "run upload.js", "run assign-targets.js 0.5 2 true", "run check-infection.js runtime"
        ],
        exercise: [
            "Only fetch update.js if it is not already installed.",
            "The updater installs the full maintained source; browsing it may expose later lessons.",
            "Inspect process.js and its individual worker scripts, then stop tutorial-worker.js first.",
            "Deployment and reassignment may restart managed workers. These commands do not buy servers or enable optional workloads.",
            "The full operator reference is available separately if you want to see all features.",
            "Compare a single-target exercise with a managed deployment. 32 GB is a teaching threshold, not a game unlock or a guarantee that all scripts fit."
        ]
    },
    {
        id: "diagnostics", title: "Measure and improve",
        unlocked: c => c.rootedMoney >= 2 && c.framework,
        goal: "Use observations, structured data and logs to diagnose behaviour before changing code.",
        commands: ["run check-infection.js runtime", "run info-runtime.js", "run logview.js <host>"],
        exercise: [
            "Compare rooted capacity with the full discovered network; unrooted machines cannot host workers.",
            "Inspect a worker log and identify one bottleneck. Make one change, then compare again.",
            "The full diagnostic (run info-diagnostic.js) includes later-system fields; use it only if you want the complete picture."
        ]
    },
    {
        id: "capacity", title: "Allocate capacity and budget",
        unlocked: c => c.rootedMoney >= 2 && (c.owned > 0 || c.canBuy),
        goal: "Learn budgeting, RAM constraints and scheduling without spending blindly.",
        commands: ["run buy-servers.js 0.4 pserv- true", "run info-startup-config.js", "run help-servers.js"],
        exercise: [
            "With the maintained suite installed, inspect the dry-run purchase plan first.",
            "Read assign-targets.js: why is a target different from the machine running its worker?",
            "Actual buying and redeployment are separate deliberate actions."
        ]
    },
    {
        id: "contracts", title: "Solve discovered programming exercises",
        unlocked: c => c.contracts > 0,
        goal: "Practice algorithms, expected outputs, test fixtures and safe verification.",
        commands: ["run info-contracts.js", "run help-contracts.js", "run test-contract-fixtures.js", "run solve-contracts.js --dry"],
        exercise: [
            "Inspect a discovered contract and try solving it yourself before reading the solver library.",
            "The subject help and solver source contain answers/topics that may spoil future puzzles.",
            "Dry-run calculates but does not submit answers. Live submission is deliberately separate."
        ]
    },
    {
        id: "factions", title: "Work with joined factions",
        unlocked: c => c.factions > 0,
        goal: "Compare progression objectives and read-only player reporting.",
        commands: ["run info-player.js"],
        exercise: [
            "Review the factions you have already joined and compare their reputation requirements.",
            "The broader progression reference contains later-game details. Reveal it only intentionally."
        ]
    },
    {
        id: "share", title: "Use spare resources",
        unlocked: c => c.factions > 0 && c.framework,
        goal: "Learn reserves and resource sharing; compare one workload against another.",
        commands: ["run help-share.js", "run check-infection.js share", "run startup.js true false"],
        exercise: [
            "Inspect existing resource usage before changing share allocation.",
            "Compare reserved RAM and the impact of sharing while faction work is active.",
            "The full startup command restarts managed work and enables the optional share manager; it does not buy servers by default."
        ]
    },
    {
        id: "market", title: "Read the market API",
        unlocked: c => c.hasTix,
        goal: "Learn API-backed reporting, observations and position data.",
        commands: ["run info-stock.js", "run check-infection.js marketing"],
        exercise: [
            "Read the reporting output before considering any automation.",
            "Compare recorded observations without placing orders. The broader market help contains optional later features."
        ]
    },
    {
        id: "market-model", title: "Evaluate a strategy",
        unlocked: c => c.hasTix && c.has4S,
        goal: "Compare a model to observations; understand dry runs and exposure limits.",
        commands: ["run help-market.js", "run stock-trader.js"],
        exercise: [
            "The default trader mode is a dry run. Inspect proposed decisions without submitting orders.",
            "Read the risk limits and decision rules. Live trading is explicit and never launched by help."
        ]
    },
    {
        id: "advanced", title: "Advanced progression reference (spoilers)",
        unlocked: () => false,
        goal: "Explore optional systems deliberately, after encountering them yourself.",
        commands: ["run help-progression.js", "run help-darknet.js"],
        exercise: [
            "This reference is opt-in, not a required lesson. Some features are design proposals only.",
            "No automatic unlock rule is defined for these subjects yet."
        ]
    }
];

function safe(fn, fallback) {
    try { return fn(); } catch { return fallback; }
}

// Discover capabilities without printing names of unexplored hosts or systems.
function capabilities(ns) {
    const player = safe(() => ns.getPlayer(), {});
    const skill = Number(player.skills?.hacking ?? safe(() => ns.getHackingLevel(), 0));
    const seen = new Set(["home"]), queue = ["home"];
    let rootedMoney = 0, hackable = 0, contracts = 0;
    for (let i = 0; i < queue.length; i++) {
        const host = queue[i];
        for (const next of safe(() => ns.scan(host), [])) {
            if (!seen.has(next)) { seen.add(next); queue.push(next); }
        }
        if (!safe(() => ns.hasRootAccess(host), false)) continue;
        if (host !== "home" && safe(() => ns.getServerMaxMoney(host), 0) > 0) {
            rootedMoney++;
            if (safe(() => ns.getServerRequiredHackingLevel(host), Infinity) <= skill) hackable++;
        }
        contracts += safe(() => ns.ls(host, ".cct").filter(f => f.endsWith(".cct")).length, 0);
    }
    const owned = safe(() => ns.cloud.getServerNames().length, 0);
    const cost = safe(() => ns.cloud.getServerCost(8), Infinity);
    return {
        rootedMoney, hackable, contracts, owned,
        canBuy: Number.isFinite(cost) && cost > 0 && Number(player.money ?? 0) >= cost,
        homeRam: safe(() => ns.getServerMaxRam("home"), 0),
        framework: ns.fileExists("startup.js", "home") && ns.fileExists("check-infection.js", "home"),
        factions: Array.isArray(player.factions) ? player.factions.length : 0,
        hasTix: safe(() => ns.stock.hasWseAccount(), false) && safe(() => ns.stock.hasTixApiAccess(), false),
        has4S: safe(() => ns.stock.has4SDataTixApi(), false)
    };
}

function state(ns) {
    if (!ns.fileExists(STATE, "home")) return { completed: [], seen: [], watching: false };
    let raw;
    try { raw = JSON.parse(ns.read(STATE)); } catch { throw Error("Tutorial progress file is invalid; back it up before resetting it."); }
    if (!raw || !Array.isArray(raw.completed) || !Array.isArray(raw.seen) || typeof raw.watching !== "boolean") {
        throw Error("Tutorial progress file has an unexpected format.");
    }
    return {
        completed: raw.completed.filter(x => typeof x === "string"),
        seen: raw.seen.filter(x => typeof x === "string"),
        watching: raw.watching
    };
}
function save(ns, s) { ns.write(STATE, JSON.stringify(s, null, 2), "w"); }

function available(ns) {
    const c = capabilities(ns);
    return LESSONS.filter(l => l.unlocked(c));
}
function details(ns, lesson, unlocked, done) {
    ns.tprint(lesson.title + (done ? " [complete]" : "") + (!unlocked ? " [locked / spoiler opt-in]" : ""));
    ns.tprint(lesson.goal);
    for (const line of lesson.commands) ns.tprint("  " + line);
    for (const line of lesson.exercise) ns.tprint(line);
    if (unlocked && !done) ns.tprint("When you have done the exercise: run help.js --done " + lesson.id);
}
function publicLesson(l, unlocked, completed) {
    return { id: l.id, title: l.title, unlocked, completed, goal: l.goal, commands: l.commands, exercise: l.exercise };
}

async function watch(ns, interval) {
    const duplicate = ns.ps("home").some(p => p.pid !== ns.pid &&
        p.filename.replace(/^\//, "") === "help.js" && p.args.map(String).includes("--watch"));
    if (duplicate) { ns.tprint("A tutorial milestone watcher is already running."); return; }
    ns.tprint("Watching for new lessons every " + interval + " seconds. Stop with kill " + ns.pid + ".");
    while (true) {
        // Reload on every pass, so a concurrently completed lesson is not overwritten.
        const s = state(ns);
        const unlocked = available(ns);
        const newly = unlocked.filter(l => !s.seen.includes(l.id));
        if (!s.watching || newly.length) {
            s.seen = [...new Set([...s.seen, ...unlocked.map(l => l.id)])];
            const notify = s.watching;
            s.watching = true;
            save(ns, s);
            // First start establishes a quiet baseline. Later starts catch up on missed milestones.
            if (notify && newly.length) {
                for (const lesson of newly) ns.tprint("New lesson available: " + lesson.title + " — run help.js --lesson " + lesson.id);
                ns.toast(newly.length === 1 ? "Tutorial: " + newly[0].title + " available" :
                    "Tutorial: " + newly.length + " new lessons available. Run help.js.", "success", 8000);
            }
        }
        await ns.sleep(interval * 1000);
    }
}

/** @param {NS} ns */
export async function main(ns) {
    if (ns.getHostname() !== "home") { ns.tprint("Run help.js on home."); return; }
    ns.disableLog("ALL");
    const args = ns.flags([["all", false], ["lesson", ""], ["done", ""], ["json", false],
        ["watch", false], ["interval", 30], ["help", false]]);
    if (args.help || args._.length) {
        ns.tprint("run help.js [--lesson <id> | --done <id> | --watch [--interval seconds] | --all | --json]");
        return;
    }
    if (args.watch && (args.all || args.json || args.lesson || args.done)) {
        ns.tprint("--watch runs independently; use the other options in a separate command.");
        return;
    }
    if (args.done && (args.lesson || args.all || args.json)) {
        ns.tprint("Use --done <id> by itself.");
        return;
    }
    try {
        if (args.watch) {
            const interval = Number(args.interval);
            if (!Number.isInteger(interval) || interval < 10 || interval > 3600) {
                ns.tprint("--interval must be an integer between 10 and 3600 seconds."); return;
            }
            await watch(ns, interval);
            return;
        }
        const unlocked = available(ns);
        const ids = new Set(unlocked.map(l => l.id));
        const visible = args.all ? LESSONS : unlocked;
        const s = state(ns);
        if (args.done) {
            if (!ids.has(String(args.done))) { ns.tprint("That lesson is not currently available."); return; }
            s.completed = [...new Set([...s.completed, String(args.done)])];
            save(ns, s);
            ns.tprint("Lesson marked complete (self-assessed): " + args.done);
        }
        if (args.lesson) {
            const lesson = visible.find(l => l.id === String(args.lesson));
            if (!lesson) { ns.tprint("Lesson not available. Run help.js for available lessons."); return; }
            if (args.json) ns.tprint(JSON.stringify(publicLesson(lesson, ids.has(lesson.id), s.completed.includes(lesson.id)), null, 2));
            else details(ns, lesson, ids.has(lesson.id), s.completed.includes(lesson.id));
            return;
        }
        const next = unlocked.find(l => !s.completed.includes(l.id));
        if (args.json) {
            ns.tprint(JSON.stringify({ next: next?.id ?? null, lessons: visible.map(l =>
                publicLesson(l, ids.has(l.id), s.completed.includes(l.id))) }, null, 2));
            return;
        }
        ns.tprint("BITBURNER LEARNING GUIDE" + (args.all ? " — FULL CATALOGUE (SPOILERS)" : ""));
        for (const l of visible) {
            ns.tprint("[" + (!ids.has(l.id) ? "locked" : s.completed.includes(l.id) ? "done" : "ready") + "] " +
                l.id + " — " + l.title);
        }
        ns.tprint(next ? "Suggested next lesson: run help.js --lesson " + next.id :
            "All currently available lessons are marked complete. Keep exploring.");
        ns.tprint("Read a lesson: run help.js --lesson <id> | Mark it complete: run help.js --done <id>");
        ns.tprint("Optional milestone notifications: run help.js --watch");
        ns.tprint("Spoiler opt-in: run help.js --all");
    } catch (error) {
        ns.tprint("Tutorial: " + (error?.message ?? String(error)));
    }
}
