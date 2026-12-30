# TKSim — shared project instructions (Claude Code and Codex)

- This is the shared source of truth for Claude Code and Codex. Read it in full before editing. Keep it current whenever a change alters gameplay, architecture, the approved design, or development/check procedures; update stale sections in place, including the linked system reference where applicable, not as a running changelog. Preserve the user's established choices and safety rules unless they explicitly approve a change. Note any edits here in the implementation summary. `AGENTS.md` is only the Codex entry point; do not duplicate the project guide there.
- Push updates straight to `main` (no pull requests).
- Every game release: bump `VERSION` in `sw.js` and `APP_VERSION` in `index.html` to match (e.g. `aegm-v131` / `v131`), and add any new game runtime files/assets to `FILES` in `sw.js`. Documentation-only edits are not game releases and should not invalidate players' offline caches. `python3 tools/check-boot.py` checks both and boots the game on a phone, a desktop and the All Stars and SBS rosters (GitHub runs it on every push).
- Never commit screenshots or mockups to the repo root — check-boot fails on any root image nothing uses.

## Read the code cheaply (important — this repo is big)
`index.html` is ~630 KB. Never read it whole.
- Fonts live in `fonts/` (v290), the shared CSS in `style.css` and the promo scenes (SCENES) in `promos.js` (v509), and the ⚙️ player guide (`HOWTO`) in `howto.js` (v773) — never inline them back into index.html. Some feature files inject their own scoped CSS (e.g. `cards.js`, `arcs.js`); check those as well when changing a feature's appearance.
- `.ignore` keeps `build/`, `firebase-sdk.js` and `vendor/` out of Grep (multi-MB single lines); search them only by explicit path.
- The shared photo pack lives in Firebase Storage (`pack/` in the bucket, public read via `firebase/storage.rules`), never in the repo (v775). `tools/photo-pack.py` writes it to `build/pack/` (gitignored); `packsync.js` downloads it with `packUrl()`.
- Keep the main menu usable while its hand waits for local photos. If a non-Meatopia game or a fresh install lacks enough art for the hand, let the shared pack attempt finish before dealing the fallback.
- Find code with Grep first (function name, a UI string, or a section marker below), then Read only that line range (`offset`/`limit`, ~50–150 lines). Batch independent searches and reads. Cap each excerpt and keep the combined output of each code-reading batch under 12,000 characters. Narrow the query or read the next relevant section when more context is needed.
- Section markers look like `/* ===================== NAME`. Grep `/\* =====` to get current line numbers — the ranges below drift as code changes.
- Most newer systems live in their own `.js` file. Check the [system reference](docs/system-reference.md) before touching `index.html`.
- Limit broad searches by both match count and line length. Use file names or line numbers to locate code, then read the relevant excerpt. With ripgrep, `-l`, `-m` and `--max-columns` help bound the output.
- `README.md` (~415 KB) is player-facing docs. Don't read it for context; Grep for the paragraph you need to update.
- Skip entirely: `firebase-sdk.js` (bundled SDK), `vendor/`, `tools/icon*.svg`, `photos/`, `sfx/`, root `.png` files.
- Big content files (`promos.js`, `scenarios*.js`, `gimmicks.js`) are mostly written lines. Grep for the specific scene or key; don't read them to learn the engine.
- Keep related work together. When starting a separate change or resuming verification of an already implemented patch in a long thread, use a fresh thread when practical. Carry over the commit or changed files, approved behavior, checks already run, and remaining work.
- TKSim's project-local `.codex/config.toml` caps individual tool results stored in Codex history at 5,000 tokens and triggers automatic history compaction at 80,000 tokens. These limits apply when Codex loads the trusted project's configuration.

## index.html map (line numbers approximate, as of v509 — grep the section markers for current ones)
The CSS is in `style.css`. The game has one look: the **Pay-per-view** block (`html.lk-hy …`, the last section). The "Base" sections above it hold only what that look builds on — v510 removed every base declaration the Pay-per-view block overrides. Change the look in the Pay-per-view block, and when you override a base declaration there, delete the base one instead of leaving it underneath. Straight edges everywhere (no slant since v284). Only cards — wrestler cards and mini portraits, belts, saved games — get rounded corners and a drop shadow; panels, buttons, chips, tiles, tabs, plates and sheets are square with flat fills, no soft shadows or glows (v512). No slanted clip-paths or skews anywhere (v594: the --cut/--slant/--sl/--band variables are none, --frame* are straight outlines); tilted cards in a fanned hand, the promo stamp, the X Redditino opening and the PPV themes' art shapes are the only angles. Deliberate exceptions: the crowd lights' lit glow, the main menu's stage lights (`.ttbg`, v1002), the simmering Unleash the Blood Feud boxes and their card clash (feuddir.js), the Go-live dock fade on phones, the dashed drop slot, the X Redditino opening.
| Lines | Section | What's there |
|---|---|---|
| 22–37 | `<script>` tags | External files loaded *before* the main script (leaguesync, scenarios, season, wwe, deals, promos.js…) |
| 39 | DATA | Roster, titles, PPVs, constants, economy costs |
| 536 | PROMOS | Promo types (PT), promoFit, voice lines; the scenes themselves are in promos.js |
| 669 | SITUATIONAL MATCH EVENTS | Match situations (`SIT`, `sitEvent`, `matchMoments`): they resolve on their own as the week airs and show as ⚡ notes in the reveal. Nothing asks the player during a show (v904); arc endings are picked in `arcAskPicks` (arcs.js) before it airs |
| 772 | HELPERS | incl. `hookStep` / `HOOKS` (see below) |
| 800 | ONLINE LEAGUES (2–4 GMs) | League rules/data, Photo Studio, revenue, sell-outs, feud engine, feud history |
| 1183 | SETUP | New game, draft salary cap |
| 1237 | SCOUTING | Prospects |
| 1273 | SHOWS | Show rating, stamina |
| 1483 | RUN-INS | Base run-in stamina, heat and turns. `cards.js` groups the Run-in tab into During the match, After the bell, Follow-ups and Segment ending. The tab books follow-ups and a single ending: Pull-apart books a brawl with the full segment cast in one tap, and Stands tall gives a match or run-in participant the closing shot. The sequence resolves in `chaos.js`. The booking picker shows eligible wrestlers first and greys out the rest. Crowd reactions are in `fanbase.js` and the rolling use count is in `seenit.js`. |
| 1600 | 5★ OVERFLOW | |
| 1636 | FINISHES | |
| 1783 | PROMO ENGINE | Promo rating logic |
| 1990 | AI BOOKER | Rival bot + Suggest the rest |
| 2106 | AIRING | `airPair` (running a show), `endWeek`, free-agent market |
| 2291 | FRONT OFFICE CRISES | Between-show events (more in `crises2.js`) |
| 2403 | PERSISTENCE | Save/load, `SAVE_FMT` |
| 2420 | UI | Main screens, `render` |
| 2703 | QUICK BOOKING | Drag & drop for the running order |
| 2835 | SHOW STRUCTURE | Book screen, dropdowns, feud detail, the reveal. Biggest JS section |
| 3580 | ONLINE LEAGUE: turns, sync, invites | |
| 3753–4350 | CLOUD SAVE, YOUR GAMES, BACKUPS, CLOUD SYNC | Save safety — be careful here |
| 4356–4406 | `<script>` tags | Load order of the external files loaded after the main script |

## Adding a step to an existing function: use hookStep (never hand-wrap)
Files add steps to functions defined elsewhere (endWeek, airPair, render, go, applyMatch, openModal, briefItems…) with
`hookStep(name, label, {before(ctx,...args){}, after(ctx,result,...args){}})`, or `{around(prev,...args){… prev.apply(this,args) …}}`
when the step has to wrap the call (try/finally, an early return, changing the arguments or the result): `prev` is the function
as it was before this step. An `after` that returns something other than undefined replaces the result. Steps nest in script
load order, exactly like hand-written wrappers did: the file loaded last runs its `before` first and its `after` last; `ctx`
carries values from a step's `before` to its own `after`. `HOOKS.go` (etc.) in the console lists every step, innermost first;
v510 converted the old wrappers mechanically, so their label is the file name.
- `name` must be a global function (a top-level `function` or one exposed with `window.x=`) — check-boot fails if a step
  doesn't register. A function private to an IIFE has to be exposed with `window.x=x` *and* called through `window.x()`
  inside its own file, or the file's own calls skip the steps (v511 did this for inbox.js's `openFg`).
- Left hand-wrapped on purpose (the wrapper's saved copy is used elsewhere, or the name is local): `toast` (index.html,
  cards.js), `card` (index.html, a local).

## System reference

[Find the owning files and read the entries for the systems your task touches](docs/system-reference.md) before working on them. The design decisions, implementation requirements and feature-specific checks in those entries apply. Search the reference by filename or symbol, then read the matching section.

For player-facing warnings, use the same eligibility and settlement rules as the underlying system. Booking previews state what the card sets up, and rating-dependent goals state the threshold they still need to reach. Book’s Expected crowd draw shows the lights directly under the heading. Details start collapsed on entering Book. Tap a crowd to show its notes and highlight the relevant slots, or tap it again to collapse them. Keep empty bars dim in either state. Style lights read No clear draw, A taste, and Looks strong. A full light requires enough relevant action at the crowd’s quality standard. Explain in the notes when a crowd could use more of what they like or a stronger booking. Show a Beefy promo appearance on an otherwise dim Meatheads light. Use the shared bars on the Casuals tile. The expanded notes show Draw booked and name the hooks that draw people to the card. Keep finish-dependent reactions conditional and the preview free of fan-gain and rating forecasts. Book's Card filled label checks required slots. The checklist and Go live communicate decisions and exceptions separately. Award pitch fans when the qualifying aired segment completes the promise. Use the match's starting feud heat when scoring its Casual draw. Validate the belt against its holders when the match airs, and settle PPV appearance fans once per wrestler with the contract clause.

Show both first-world-title routes with equal emphasis. When a signing advances a Road plan onto the PPV card, carry its eligible stakes and booking choices forward. Keep unsigned plans opt-in.

All Run-in choices share the booking sheet's tile grid and gold selected state. The wrestler pickers use the match-type ⚡− stamina cost, and the brawl warning uses the same Technical Purists tag as screwy finishes and match-costing interference.

Optional purchases use available cash. Preserve automatic network funding for eligible mandated stipulations, the Office's emergency payroll offer, and repayment of outstanding debt in existing saves.

## Checks to run (how to use each: docs/checks.md — read its section before running one)
| When | Run | Must say |
|---|---|---|
| Cleanup that shouldn't change play (moving code, hookStep conversions, dead code/CSS) | `python3 tools/check-same.py <older-commit>` (+ `tools/check-screens.py` for CSS or screen code) | "Same game ✓" / "Same screens ✓" |
| Any change to ratings, fans, money, popularity, stamina, the card or Suggest the rest | `python3 tools/balance-sweep.py --compare <older-commit>` | compare with the current baseline in its docstring (v937). It prints a short table; only a change marked * is bigger than luck. Go to more `--games` when one you care about isn't marked (win rates are the noisiest) |
| League sync, leaguesync.js, or anything that redraws or opens a sheet on its own; a new per-GM object | `node tools/league/league-sim.cjs`, `GMS=4 SCEN=./audit.cjs` | "LEAGUE SIM PASSED ✓" on the last line; a new per-GM object needs `remapKeys`, or `PRIV` *and* `liftPriv` |
| The season end, the offseason redraft, or anything a new season resets | `GMS=4 SCEN=./redraft.cjs node tools/league/league-sim.cjs` (+ check-same, which plays 50 weeks) | "LEAGUE SIM PASSED ✓" |
| Adding or changing an office-door situation, pitch or agent call | `python3 tools/check-choices.py` (`--pitches`, `--agents`, `--visitors` for the rest of the line) | "0 flagged … ✓" |
| Adding or changing a network mandate (season.js `MANDS`) | `python3 tools/check-mandates.py` | no NEVER, 0 errors; any UNCERTAIN is a mandate that leans on luck |
| Trait goals or what a trait does (traits.js, `TRAITS`) | `python3 tools/trait-chase.py` (~90 s), `python3 tools/trait-worth.py` (~1 min) | "Trait goals check passed ✓" (every goal can be finished; bronze < silver < gold), "Trait worth check passed ✓" (no trait makes its holder's matches worse) |
| Star raises, star draw, or what a push is worth (starraise.js) | `python3 tools/star-push.py` (~6 min) | "Star push check passed ✓" (no way of building runs away with it) |
| Contract offers, talks or prices (deals.js, `askSal`, `signCost`, `CON_LENS`) | `python3 tools/deal-odds.py` (~15 s) | "Deal odds check passed ✓" |
| Arcs (arcs.js) | `python3 tools/arc-sweep.py`, `AGED=1 python3 tools/arc-sweep.py` | "Arc check passed ✓" |
| The draft or the redraft | `python3 tools/draft-sweep.py` | compare with the docstring baseline (each season's win rate is ±.2) |

Run only the checks your change's row calls for; anything else is GitHub's job. GitHub runs check-boot, check-tutorial and check-camp on every push to main, so locally run check-boot always, check-tutorial only when you changed `tutorial.js` or a stop's screen, and check-camp only when you changed `camp.js` or a system a camp line describes. If a league sim or other check fails on something your change doesn't touch, run it once on the commit before yours; if it fails there too it's pre-existing — add it to "Known failures" in docs/checks.md and move on rather than debugging it (unless that's the task).

- Select the required checks from the table and [docs/checks.md](docs/checks.md), then use `python3 tools/check-batch.py [checks]` in one tool call. It includes boot by default, runs up to two checks at a time, and returns one completion summary with exit statuses and a directory of full logs. Use `--help` for check names and `--plan` to see the commands. For an individual script's diagnostic options, see its section in docs/checks.md.
- Let the required sweep finish before deciding whether a narrower run is needed. Start a follow-up only to investigate a specific unresolved result or recover from a failed sweep.
- If browser launch or temporary localhost servers require sandbox approval, request it for the batch command in one tool call. Name the selected checks and the access they need.
- Give the batch 30–60 seconds to return where the tool supports it. If it is still running, poll the same session at intervals of at least 30 seconds and use that time for independent work when available.
- If a check fails, read its log before retrying and address any identifiable cause. Use `--only` with checks that failed, lack a valid result, or are affected by subsequent edits. If a baseline comparison is needed, run the failed check against the prior commit. Report each check's verdict or summary table and the relevant failure lines.
- Before committing, batch the branch and working-tree status, staged and unstaged diff review, commit scope, and whitespace checks into one tool call. Recheck the parts that changed if there are later edits or staging changes.
- For a small visual fix, default to one before-and-after pair cropped to the affected panel, dialog, or card at the relevant viewport. Capture it again if the comparison reveals a specific issue to investigate or a subsequent edit changes the affected area. Use full-screen captures when checking page layout or navigation.

## Keep the tutorial current (required for every gameplay change)
The Rookie GM orientation lives in `tutorial.js`. When you change, add or remove a game system:
The tour is written for someone who has never seen the game, its history or its design — read "WRITING A STOP" at the top of `tutorial.js` first. In short: teach only what the player does to win and why it pays; describe the game as it is, never what it lacks, used to do or was changed from; no design rationale or reassurance lines.
1. Find the stops whose `sys` tags cover that system and **rewrite** them from scratch for a first-time player (and `sel` if the screen changed) — never append the change to the old text. Add a new stop only if a new system is essential to winning.
2. Pull numbers from the game with `tv()` (e.g. `cardMatches`, `SEASON`, `PPVS`, `FAT_OK`, `UPKEEP_AT`, `FTIER`) instead of typing them.
3. If returning players should see the change, bump `TUT_REV` and set that stop's `since` to the new value — they get a short "What's new" replay of just those stops.
4. Update the matching paragraph in `HOWTO` (howto.js) and the README's player guide, by the same rules: describe the game as it is, with no version tags, "no longer", "there's no…" or design rationale. Version history belongs only in the README's changelog entries.
5. Keep every stop under `TUT_WORDS` words (it's a card on a phone) — the full detail goes in `HOWTO`.
6. Run `python3 tools/check-tutorial.py` (needs `pip install playwright`; set `CHROME_PATH` if Playwright's own Chromium isn't installed). It plays every stop and tip headlessly, checks word counts, flags patch-note/design-note phrasing (`TUT_BANNED`), the "What's new" replay for stops at the current `TUT_REV` and the results tip after a real show, and must pass. Run it locally when you changed `tutorial.js` or a screen a stop points at; otherwise GitHub's run on the push covers it.
