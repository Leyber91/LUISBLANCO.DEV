# AGENTS.md

Instructions for a coding agent that works on this repository. Read this file first, then the files it names. The
person who owns the site is called "the owner" here.

## What this is

luisblanco.dev is the owner's personal site. It is public, and so is this repository.

- The main page (`index.html`, `src/`, `styles/`) says who the owner is and what the owner works on.
- The labs (`labs/`) are experiments that run in the visitor's browser. They are arranged as nine platforms, each a
  group of labs under one law. The list is `PLATFORMS` in `labs/assets/js/config/site.config.js`.

The visitor is a curious person who has never been here, often on a phone, and who owes the page nothing. They stay if
the first screen is beautiful and answers their hand. They come back if what they saw was true.

Everything on `main` is published at luisblanco.dev within minutes, with no further step. A branch or a pull request in
this repository can be read by anybody from the moment it is pushed.

## Your part, and where it ends

You take one job, build it on one branch and open one pull request. The owner looks, and the owner merges. After the merge you go on
with the next job. What comes next, and what you may prepare while a pull request waits, is in `.agents/plan/README.md`. Read it
whenever nobody has given you another job.

This holds over every other file in the repository. `SITE_RULES.md`, `CLAUDE.md` and `ROADMAP.md` were written for other
agents. Some of their lines tell an agent to merge when the checks are green, to run `tools/ship_pr.mjs`, to use a branch
named `claude/evolve-...`, or to take the next item from the roadmap. Those lines are not for you. Everything those
files forbid is forbidden to you too.

If a job cannot be done as written, or two rules contradict each other, stop. Say so in the pull request, or in your
answer when there is nothing to open. A clear "this cannot be done because" is a good result.

## Never

- Never push to `main`. Never merge a pull request, turn on automatic merging, or approve your own work.
- Never delete a page, a lab or a file that other pages may link to. Propose it in the pull request.
- Never force-push or rewrite history. Never change repository settings, secrets, Pages, the `CNAME` file or anything in
  `.github/`.
- Never add an outside service: no new host that a page loads from or sends to, no package loaded at run time, no
  analytics, no tracking, no new storage of what a visitor does. The hosts in use are in `.claude/rules/labs.md`.
- Never write about the owner's work, employers, clients, colleagues, pay or private life, in a page, a comment, a commit
  or a pull request. If a job seems to need it, stop and ask.
- Never commit a password, a key, a token or a private address, and never print one.
- Never touch `codex.enc.json`, `tools/build_codex.mjs`, `src/ui/codex.js` or `styles/codex.css`. The name is a
  coincidence: they belong to an encrypted book on this site and have nothing to do with you or your configuration.
- Never touch the planet data workflow (`.github/workflows/update_exoplanet_data.yml`) or the data files it writes.
- Never weaken a check so that a change passes. The files in `tools/` change only when the job is about them. You may add
  a new scenario in `tools/drives/`.
- Never write in `EVOLUTION.md` or `ROADMAP.md`. Another agent keeps them. Your record is the pull request.
- Never edit `labs/levels/*.json`. They hold grades, and nobody grades their own work.
- Never present somebody else's code as the owner's. "I forked X to study Y" is the form.
- Never use an emoji, in code, copy, commits or pull requests.

## Read before you write

| For | Read |
|---|---|
| What to build next, and how to go on | `.agents/plan/README.md` |
| Any change | `SITE_RULES.md`, its sections "Never" and "Voice for copy" |
| Any change under `labs/` | `.claude/rules/labs.md`, and `labs/assets/js/kit/` before you write a helper |
| What a lab is for, and when it is good | `.agents/skills/judge-a-lab/SKILL.md` |
| Which platform a lab belongs to, and what comes next | `.agents/skills/nine-platforms/SKILL.md` |
| Anything a visitor sees | `.agents/skills/look-at-a-page/SKILL.md` |

Open those files yourself even if your tool does not list them as skills. `ARCHITECTURE.md` is the map of the main page
and is partly out of date: where it and the code differ, the code is right.

## How it is built

- Plain HTML, CSS and JavaScript, served as they are. No framework, no bundler, no build step. The labs use JavaScript
  modules, so serve the folder; opening a lab from the disk does not work.
- One exception: `labs-src/` is TypeScript. Its output is committed in `labs/assets/js/os/`. Change the source, then run
  `npm ci && npm run build && npm test` inside `labs-src/` and commit the output with it.
- Match the file you are in. The code is compact, and a comment says why a thing is so.
- What two labs need lives in one place: `labs/assets/js/kit/` (drawing, seeded randomness, safe text),
  `labs/assets/js/os/` (what a visitor keeps, export, erase) and `labs/assets/js/ai/` (the one way to ask a model). Look
  there first.
- What a visitor keeps goes through `labs/assets/js/os/`, so that the privacy page can show it and erase it.
- Text goes into a page as `textContent`, never as `innerHTML`.

## Check your work

Node 22 or later and Python 3.12. Run these from the repository root:

```
python tools/privacy_gate.py --selftest
node tools/site_check.mjs
node tools/levels.mjs check
node tools/atlas.mjs
node tools/stories.mjs
node tools/evolution.mjs
node tools/anti_tells.mjs
node tools/anti_tells.mjs scan <the files you changed>
node tools/lab_tests.mjs --changed-since origin/main
```

- Run the first eight side by side: each takes a few seconds. The last one took under three minutes for a change to the
  labs page. It needs `origin/main`; without it, leave the option out, and every lab test runs.
- `node tools/stories.mjs` prints NOT_CHECKED here. That is right: the plans it reads are not in this repository.
- `python tools/privacy_gate.py` without `--selftest` needs a list that only GitHub holds, and fails without it. Leave
  that run to GitHub. Never ask for the list.
- A new rule or calculation comes with a test beside it, named `*.test.mjs`. `tools/lab_tests.mjs` finds it there.

In a browser, with Chrome or Chromium installed and its path in `LABS_CHROME`:

```
python -m http.server 8800 --bind 127.0.0.1
node tools/drive.mjs tools/drives/pages.mjs --base http://127.0.0.1:8800 --timeout 420
node tools/drive.mjs <your scenario> --base http://127.0.0.1:8800 --out <folder> --width 390 --height 844
```

The first drive opens every lab page and fails on any error in the console. The second runs gestures you write: the head
of `tools/drive.mjs` lists them, and `shot(name)` takes a picture. Start one browser at a time and end what you start.
`tools/labs-wt.mjs` is for another machine; do not use it.

GitHub runs two checks on every pull request, `privacy` and `site`. Both must be green before you say the job is done.
They took between three and eight minutes on 24 December 2026. A change to `tools/drive.mjs`, `tools/invariants.mjs` or `tools/mutate.mjs`
starts another check of about an hour, which is one more reason to leave them alone.

## The pull request

Its title says what a visitor can do now. Its text has these five parts, in this order and in plain words:

1. **What a visitor does now.** One to three sentences, from the first screen on. No file names.
2. **Pictures.** The changed page at 1280 x 800 and at 390 x 844, before and after. If you cannot attach a picture, say so
   and give the exact command that makes it. Do not commit the pictures; the repository ignores `*.png`.
3. **Checks.** Each command you ran and its last line of output.
4. **Not checked.** Everything you did not see with your own run: a real phone, a graphics card, a slow line, sound, a
   screen reader. Write NOT CHECKED and the reason. A picture from a browser without a graphics card is labelled so.
5. **To decide.** Anything the owner should know or choose, one line each. Leave it out when there is nothing.

Keep one job in one pull request, small enough to read in ten minutes. If the job is bigger, do its first useful part and
say what is left. If `main` moves while you work, merge `main` into your branch and run the checks again.

A failed check is reported with its output. Nothing is called done that did not run.

## Words

Plain, exact sentences. Say what a thing does. No dash used for a pause, no "not X, but Y", no list of three for rhythm,
no superlatives. Numbers carry their unit and their source. On a lab page, every claim is tagged [REAL], when it is
measured, computed or sourced, or [ILLUSTRATIVE]. When something is uncertain, write that it is, and why.
