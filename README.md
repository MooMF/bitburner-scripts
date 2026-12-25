# Bitburner Scripts — learn by doing

**Suite v3.0** · [Release notes and migration guide](docs/releases/v3.0.md)

Bitburner is a programming game, and this repository is an ongoing experiment in
learning software engineering through it. Start with your own small programs;
build on them as you learn, and use the maintained automation only when you
understand what it is doing.

I wrote the original bare-bones scripts and then collaborated with an AI to
iterate on them. This is not intended to be perfect code or a demonstration of
my programming skill. Please experiment, critique it and improve it.

**Spoiler policy:** this page covers the basics. The in-game tutorial reveals
lessons as their prerequisites become available. The full source and operational
reference necessarily contain later-game information; explore them by choice.

## Looking for hands-on challenges?

The independent [Bitburner Workshop](https://github.com/MooMF/bitburner-workshop)
turns real problems encountered while developing this suite into small, runnable
investigations. Its deliberately imperfect scripts contain observable bugs or
inefficiencies, with success criteria and progressive hints. Start there if you
want to discover the fixes yourself. This repository remains the evolving
operational reference; workshop example fixes are separate from the in-game
updater and linked only from the workshop's spoiler section.

## 1. Your first program

In the game's Terminal on `home`, type:

```text
nano tutorial-first.js
```

In the script editor, paste:

```js
export async function main(ns) {
    const name = String(ns.args[0] ?? "world");
    ns.tprint("Hello, " + name);
}
```

Save the file, return to the Terminal and try:

```text
run tutorial-first.js
run tutorial-first.js Ada
```

What changed? Try editing the message. You have just used a function, a variable,
an argument and output.

## 2. Inspect a target and write a loop

Use `scan` on home to discover nearby machines. Connect to a nearby money server
and use `analyze` to inspect its requirements. Choose one with no required open
ports and a hacking level you meet, use `nuke` to gain access, then return to
`home`. Root access and hacking level are separate requirements.

Create another file: `nano tutorial-worker.js`. Paste:

```js
export async function main(ns) {
    const target = String(ns.args[0] ?? "");
    if (!target || !ns.serverExists(target) || !ns.hasRootAccess(target) ||
        ns.getHackingLevel() < ns.getServerRequiredHackingLevel(target) ||
        ns.getServerMaxMoney(target) <= 0) {
        ns.tprint("Choose a rooted, hackable money server.");
        return;
    }

    const min = ns.getServerMinSecurityLevel(target);
    const max = ns.getServerMaxMoney(target);

    while (true) {
        if (ns.getServerSecurityLevel(target) > min + 5) await ns.weaken(target);
        else if (ns.getServerMoneyAvailable(target) < max * 0.75) await ns.grow(target);
        else await ns.hack(target);
    }
}
```

Save and return to the Terminal:

```text
run tutorial-worker.js <target>
ps
```

Replace `<target>` with the actual server you inspected. Use the script log to
see how the three decisions change its state. Try changing one threshold.
Stop your worker with `kill <pid>`, replacing the placeholder with its process ID,
before moving to managed deployment.

This is deliberately simple, not a profit-maximising solution.

## 3. Continue with the in-game tutorial

Download only the tutorial entry point (no need to install the full suite yet):

```text
home
wget https://raw.githubusercontent.com/MooMF/bitburner-scripts/main/bitburnerFiles/help.js help.js
run help.js
```

`help.js` is self-contained. It lists currently available lessons and recommends
the next unfinished exercise. After completing an exercise, mark it off yourself:

```text
run help.js --done hello
run help.js --done access
run help.js --done worker
run help.js
```

Only mark the exercises you've done. Read any available lesson using the ID
shown by `run help.js`:

```text
run help.js --lesson <id>
```

To receive an in-game notification when a new lesson becomes available:

```text
run help.js --watch
```

This optional process checks every 30 seconds, remembers milestones and does not
perform gameplay actions. The first run establishes a quiet baseline; later
new unlocks generate a toast and terminal message. It uses some home RAM.
Stop it by PID, or restart it after an augmentation/reload if necessary.
Set `--interval 60` for less frequent checks. Learning completion is
self-assessed; game capabilities are detected separately. Progress is stored
in `/data/tutorial/progress.json` on home, not in Git.

When you encounter the deployment lesson, the tutorial will guide you from
individual scripts to the maintained framework. Advanced operational commands
are not required to complete the learning exercises.

## Optional: full framework and reference (contains spoilers)

<details>
<summary>Reveal installation, update and operator commands</summary>

Suite v3.0 builds on the Version 2.4 core, with additional operations under
active validation. It can be installed independently of the tutorial.

```text
home
wget https://raw.githubusercontent.com/MooMF/bitburner-scripts/main/bitburnerFiles/update.js update.js
run update.js --dry
run update.js
```

The updater pulls this upstream repository's tracked JavaScript from a fixed
commit, verifies Git blob hashes and replaces only changed/new scripts. It
backs up local originals, preserves runtime data and leaves unrelated scripts
alone. It neither executes the downloaded scripts nor restarts the game.

For subsequent updates use `run update.js`; `run update.js --rollback` restores
the previous local scripts without altering Git history. Forks should review
the upstream repository setting in the updater and tutorial before use.

Once you're ready for the full framework, consult the
[current operator quick start](STARTUP_v2_4.md) and
[complete command reference](docs/HELP_COMMANDS.md), or deliberately opt in:

```text
run help.js --all
```

The [historical v2.4 architecture manual](Bitburner_Script_Suite_v2_4_Manual.txt)
and [dependency diagram](docs/SCRIPT_DEPENDENCIES.md) describe the internals;
consult the current command reference for changed interfaces.

</details>

## Development approach

GitHub is the source of truth. Bitburner is the live integration/test environment,
and the local checkout hosts optional infrastructure. Commit source changes,
deploy into the game and validate using diagnostics. A main-branch commit may
still need live-game validation.

| Location | Responsibility |
|---|---|
| `bitburnerFiles/` | JavaScript installed in Bitburner |
| `tools/` | Optional local infrastructure, not installed in the game |
| Local or private storage | Generated reports, configuration and runtime state |

**Contributor convention:** keep the project generic, configuration-driven and
self-explaining. Document dependencies, defaults, usage and testing status.
Keep beginner guidance spoiler-light; separate optional advanced references and
gate new tutorial lessons on observed capabilities or explicit opt-in. Never
include personal paths, credentials, private repository names or generated
telemetry in the public source.

## Optional: Remote API bridge

The bridge exports selected game files for external tooling or AI-assisted
analysis. By default it is read-only and does not run scripts or change the game. Generate a fresh report
with `run info-diagnostic.js` in the game; the bridge polls the existing file.

Clone this repository locally (or use an existing checkout), and run the
following from its root. Use a dedicated Python virtual environment to avoid
dependency conflicts (Python 3.10+).

**Windows (PowerShell):**

```powershell
python -m venv "$HOME/.bitburner-bridge/venv"
& "$HOME/.bitburner-bridge/venv/Scripts/python.exe" -m pip install "websockets>=15,<17"
& "$HOME/.bitburner-bridge/venv/Scripts/python.exe" tools/remote-api-bridge.py --init
& "$HOME/.bitburner-bridge/venv/Scripts/python.exe" tools/remote-api-bridge.py
```

**Linux/macOS:**

```sh
python3 -m venv "$HOME/.bitburner-bridge/venv"
"$HOME/.bitburner-bridge/venv/bin/python" -m pip install "websockets>=15,<17"
"$HOME/.bitburner-bridge/venv/bin/python" tools/remote-api-bridge.py --init
"$HOME/.bitburner-bridge/venv/bin/python" tools/remote-api-bridge.py
```

Use `--init` once; it creates `~/.bitburner-bridge/config.json`. For later
infrastructure updates, pull the Git repository locally and restart the bridge.

In the game, open **Options → Remote API**, enter hostname `127.0.0.1`,
port `12526` (default), turn off WSS, and connect. The bridge listens only on
loopback. Reports default to `~/.bitburner-bridge/reports/`.

The configuration controls port, polling interval, output directory and source
server/file mappings. By default it reads only
`/data/manager/ai-diagnostic.json` on `home`, every 60 seconds.

**Optional private GitHub publication:** install and authenticate GitHub CLI
(`gh auth login`), create an initialized **private** repository of your choice,
then set `github_repo` in your local config to `"owner/private-repository"`.
Restart the bridge. It refuses public/internal destinations and publishes only
configured files, on change. Leave `github_repo` as `null` for local-only
operation. Grant any external analysis tool access separately if desired.

The updater, read-only bridge and private diagnostic handoff have been validated in a live
Bitburner session.

**Optional tutorial test environment:** the [browser workshop deployment profile](docs/REMOTE_API_TEST_ENV.md)
uses a separate port and configuration, pinned GitHub source, explicit `--dry-run` / `--deploy`,
read-back verification, backups and protection against overwriting edited scripts.
It never executes scripts or installs solutions. The deployment mode is mock-tested;
live-browser integration remains to be verified.

+MooMF
