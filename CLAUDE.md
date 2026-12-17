# TKSim — notes for Claude

- Push updates straight to `main` (no pull requests).
- Every release: bump `VERSION` in `sw.js` and `APP_VERSION` in `index.html` to match (e.g. `aegm-v131` / `v131`), and add any new file to `FILES` in `sw.js`. `python3 tools/check-boot.py` checks both (GitHub runs it on every push).
- Never commit screenshots or mockups to the repo root — check-boot fails on any root image nothing uses.

## Read the code cheaply (important — this repo is big)
`index.html` is ~700KB (~170k tokens). Never read it whole.
- Fonts live in `fonts/` (v290), all CSS in `style.css` and the promo scenes / promo twists / match moments (SCENES, TWISTS, MEV) in `promos.js` (v509), and the ⚙️ player guide (`HOWTO`) in `howto.js` (v773) — never inline them back into index.html.
- `.ignore` keeps `build/`, `firebase-sdk.js` and `vendor/` out of Grep (multi-MB single lines); search them only by explicit path.
- The shared photo pack lives in Firebase Storage (`pack/` in the bucket, public read via `firebase/storage.rules`), never in the repo (v775). `tools/photo-pack.py` writes it to `build/pack/` (gitignored); `packsync.js` downloads it with `packUrl()`.
- Find code with Grep first (function name, a UI string, or a section marker below), then Read only that line range (`offset`/`limit`, ~50–150 lines).
- Section markers look like `/* ===================== NAME`. Grep `/\* =====` to get current line numbers — the ranges below drift as code changes.
- Most newer systems live in their own `.js` file. Check the file table before touching `index.html`.
- `README.md` (~150KB) is player-facing docs. Don't read it for context; Grep for the paragraph you need to update.
- Skip entirely: `firebase-sdk.js` (bundled SDK), `vendor/`, `tools/icon*.svg`, `photos/`, `sfx/`, root `.png` files.
- Big content files (`promos.js`, `scenarios*.js`, `retorts.js`, `gimmicks.js`, `reelcontent.js`, `wrestlervoice.js`) are mostly written lines. Grep for the specific scene or key; don't read them to learn the engine.

## index.html map (line numbers approximate, as of v509 — grep the section markers for current ones)
The CSS is in `style.css`. The game has one look: the **Pay-per-view** block (`html.lk-hy …`, the last section). The "Base" sections above it hold only what that look builds on — v510 removed every base declaration the Pay-per-view block overrides. Change the look in the Pay-per-view block, and when you override a base declaration there, delete the base one instead of leaving it underneath. Straight edges everywhere (no slant since v284). Only cards — wrestler cards and mini portraits, belts, saved games — get rounded corners and a drop shadow; panels, buttons, chips, tiles, tabs, plates and sheets are square with flat fills, no soft shadows or glows (v512). No slanted clip-paths or skews anywhere (v594: the --cut/--slant/--sl/--band variables are none, --frame* are straight outlines); tilted cards in a fanned hand, the promo stamp, the X Redditino opening and the PPV themes' art shapes are the only angles. Deliberate exceptions: the crowd lights' lit glow, the simmering Unleash the Blood Feud boxes and their card clash (feuddir.js), the Go-live dock fade on phones, the dashed drop slot, the X Redditino opening.
| Lines | Section | What's there |
|---|---|---|
| 22–37 | `<script>` tags | External files loaded *before* the main script (leaguesync, scenarios, season, wwe, deals, promos.js…) |
| 39 | DATA | Roster, titles, PPVs, constants, economy costs |
| 536 | PROMOS | Promo types (PT), promoFit, voice lines; the scenes themselves are in promos.js |
| 669 | SITUATIONAL MATCH EVENTS | In-match moment logic (the moments are MEV in promos.js) |
| 735 | PRODUCER CALLS | |
| 772 | HELPERS | incl. `hookStep` / `HOOKS` (see below) |
| 800 | ONLINE LEAGUES (2–4 GMs) | League rules/data, Photo Studio, revenue, sell-outs, feud engine, feud history |
| 1183 | SETUP | New game, draft salary cap |
| 1237 | SCOUTING | Prospects |
| 1273 | SHOWS | Show rating, stamina |
| 1440 | RUN-INS | |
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
  cards.js), `roll` (exchange.js), `card` (index.html, a local).

## Proving a refactor changes nothing
For cleanup that shouldn't change play (moving code, hookStep conversions, removing dead code or CSS), run
`python3 tools/check-same.py <older-commit>`: it plays the same seeded games (~30 weeks, five seeds and difficulties) in both
builds and compares the final save byte for byte. It must say "Same game ✓" (`--strip 'JS'` drops a field you removed on
purpose from the save copy first). The balance sweep only shows "within noise", so it can't prove a refactor is safe; use it
for real gameplay changes. For CSS or screen-code cleanup, also compare the screens: v510 used a side-by-side run of both
builds on a virtual clock, clicking through the game and comparing every element's HTML and computed style after each click —
`python3 tools/check-screens.py <older-commit>` (~5 min a walk; it must say "Same screens ✓").

## External files
| File | System |
|---|---|
| `cards.js` | Card table: tap-to-pick booking sheet, wrestler cards (v273+). The only Book screen since v338 — it draws over `bookView`'s slots, so the classic slot markup is still the base |
| `fanbase.js` | Fan groups (v397+) and the fan engine (v399): `FG_RAW` group per wrestler id, `fgOf`/`fgTag`; `S.fb[b]` groups (S.fans stays their sum via `fbSync`), `fbCalc`/`fbApply` per show (called from airPair), Crowd read (`fbCrowdCard`, replaces Show flow), The fans + X Redditino (`fbResultsCard`), undiscovered leans `S.fgx`, reinvention at the office door; v402 `fbAiTune` (offline rival swaps stipulations for its hungriest crowds, wraps autoBook) and `fbBar` (standings bars) |
| `attention.js` | Needs your attention checklist + the This week news panel on Home (v324) |
| `inbox.js` | The line outside your office (Monday decisions; max `DESK_MAX` a week since v341; the network mandate visit, v542, doesn't count against it since v545) |
| `season.js` | Season systems, calendar flow |
| `calendar.js` | Season calendar screen |
| `wwe.js` | WWE roster, titles, PPVs, supplemental draft |
| `leaguesync.js` | Online league sync (3-way merge of every device's save, quiet league updates) and the league reveal (`lgReveal`, `online.rv`). Party night and the TV were removed in v733 |
| `online.js`, `firebase-config.js`, `ONLINE-SETUP.md` | Firebase sync + turn alerts |
| `promoshow.js` | Promo showdown (Ace Attorney style) |
| `exchange.js`, `retorts.js` | Back-and-forth promos, mic drops |
| `matchshow.js` | Main-event match showdown |
| `reel.js`, `reelcontent.js` | Highlight reels and their arc payoff scripts — switched off (`HR_ON=false`, v496) while the dialogue is rewritten; `tools/check-reels.cjs` still tests them |
| `crowd.js` | Read the Crowd, Crowd Hijack |
| `faceoff.js` | Face-off cards in showdowns |
| `backstage.js` | Backstage confrontations, locker room whispers |
| `afterdark.js` | After Dark toggle |
| `morale.js`, `pitches.js` | Morale, wrestler pitches/grievances |
| `deals.js` | Contracts with strings, negotiation |
| `frontoffice.js`, `trades.js` | Tampering, injury decisions, trades |
| `farm.js`, `rohleague.js`, `gimmicks.js` | ROH farm, prospect tapes, gimmick prospects |
| `rebrand.js` | Fresh-start sheet (new ring name, face/heel) before a call-up or an ROH signing (v341) |
| `history.js`, `hype.js`, `titlepic.js` | History book, PPV build-up, title picture |
| `squash.js`, `openchal.js`, `teamsug.js` | Squash matches, open challenges, suggested tag teams |
| `challenges.js` | Challenge scenarios |
| `scenarios.js`, `scenarios2.js`, `scenarios3.js`, `crises2.js` | Content packs (match moments, promo twists, events) |
| `fx.js`, `sfx.js` | Broadcast effects, sound |
| `belts.js`, `cut.js` | Belt photos; card photos (cut-outs from Copy Subject set on the backdrop and kept for the All Stars grid — the on-device cut-out tool was removed in v563). **v612:** All Stars grid cards are built in a background worker (`GW_SRC` in cut.js), which carries its own copy of `unpackCut` + `composeC`/`backdrop` — change the card look in both places; phones without OffscreenCanvas use the main-thread copy |
| `tutorial.js` | Rookie GM orientation (see below) |
| `sw.js`, `manifest.webmanifest` | Offline/PWA |
| `desk.js` | Desktop layout, mouse and keyboard at 1100px+ (v374–v375); big screens (v551): CSS zoom on `<body>` at 1.5× a 1080p window or more, `vuFix` rewrites every vh/vw rule to divide by `--tvz`, and `pageZ()` turns `getBoundingClientRect()` screen pixels into page pixels — use it whenever a script sets a position from a rect |
| `phone.js` | Phone conventions under 1100px (v377): Go live pinned above the tabs on Book, swipe-down to close sheets, back button closes sheets / goes back a tab, bigger touch areas, minimum card text sizes |
| `draftcall.js` | "The pick is in" banner for every other GM's draft pick (v412), fed by `S.draft.ids` from `draftPick`; waits while the opening, the draft tour or any sheet is up (`draftHold` in tutorial.js), and steps aside when a sheet opens |
| `style.css` | All the game's CSS (v509) |
| `promos.js` | Promo scenes (SCENES), promo twists (TWISTS) and in-match moments (MEV) — plain data, loaded before the main script (v509) |
| `howto.js` | The ⚙️ "How it all works" player guide: `howtoHtml()` returns it, and index.html builds `const HOWTO=howtoHtml();` where it used to be defined, so its `${…}` constants read the same (v773) |
| `traits.js` | Traits and fan-group matchups (v425) |
| `arcs.js` | Wrestler arcs: board, stops, payoffs, held stories (v426+) |
| `rivalstory.js` | The offline rival's arcs and promises (v492) |
| `xrfeed.js` | X Redditino's timeline after the reveal (v505) |
| `era90.js` | All Stars' 80s/90s skin (v560): `html.as90` swaps `--cardbg` to the laser grid (`card-bg-80s.jpg`) and the board images (`netboard90*`, `netexecs90*`); `XR90` = Fax Hotlineo's 1-900 hotline calls, read by xrfeed.js through `xrSk()`. Photos: cut.js keeps each wrestler's cut-out (`IMG['cut:'+id]`) and rebuilds the card on the laser grid while `html.as90` is on. Card backgrounds everywhere use `var(--cardbg)`, never `url(card-bg.jpg)` |
| `quarters.js` | Quarter-hour ratings — the reveal's scoreboard (v462) |
| `ppvtheme.js` | Each PPV's own reveal stage (v506) |
| `budget.js` | The budget: only buy what's in the bank, network advances (v501) |
| `profile.js` | The wrestler profile sheet (v422) |
| `friends.js` | Backstage friend groups (v361) |
| `prove.js` | "Prove them wrong" for undrafted signings (v365) |
| `opps.js` | Opportunities booked on TV from the office door (v454) |
| `draftcrowd.js` | Crowd tallies and crowd-aware picks in the draft (v443) |
| `wrestlervoice.js` | Original promo lines for roster wrestlers |
| `feuddir.js` | Feud directions (v759): a feud reaches blood feud (🔥75) only with a direction — `FD_DIRS` (what they're fighting over) each with one ending: a feud match (`FD_STIPS`, added to STIPS with `fd:1`, bookable only for that pair via `fdStipOk`) or an outcome (turn / written off / title). Heat caps at `FD_CAP` (`fdCap` in bumpHeat/applyEv); `fdLock` in applyMatch's feud loop blocks every other blow-off; `fdSettle` ends it. A write-in can end in a match the GM names: its own STIPS entry `fdx_<pair>` (`d.sn`, price `FD_OWN_C`), re-made from `S.fs` by `fdReg` on render/airPair/feudInit. The Unleash the Blood Feud boxes (Home, Your feuds) and card clash (`fdUnleash`); the storyline plays in the reveal (`fdEvHtml` via matchcard.js `mcNote`). The ending stays secret from other GMs |
| `camp.js`, `corduroy.webp` | Training camp (v755): the first-time player's 4 weeks to the Royal Rumble, framed as Corduroy Blouse (executive assistant, portrait `corduroy.webp`) pulling you out of the stands after The Boss's (the late GM, never named) steamroller incident. Weekly checklist `CAMP_WK` → `CAMP_T` (live/post checks), lessons `PLAN` (Corduroy's `CAMP_S` stops + THE COACH's `TUT_STEPS` by id, played in the tutorial overlay as track `camp`), report cards, graduation, `campCareer()` starts a Normal game at the draft. Scenes use `storyScene()` (tutorial.js). When you change a system a checklist line or stop describes, update it too, and run `python3 tools/check-camp.py` (~2 min) |

## Keep the tutorial current (required for every gameplay change)
The Rookie GM orientation lives in `tutorial.js`. When you change, add or remove a game system:
The tour is written for someone who has never seen the game, its history or its design — read "WRITING A STOP" at the top of `tutorial.js` first. In short: teach only what the player does to win and why it pays; describe the game as it is, never what it lacks, used to do or was changed from; no design rationale or reassurance lines.
1. Find the stops whose `sys` tags cover that system and **rewrite** them from scratch for a first-time player (and `sel` if the screen changed) — never append the change to the old text. Add a new stop only if a new system is essential to winning.
2. Pull numbers from the game with `tv()` (e.g. `cardMatches`, `SEASON`, `PPVS`, `FAT_OK`, `UPKEEP_AT`, `FTIER`) instead of typing them.
3. If returning players should see the change, bump `TUT_REV` and set that stop's `since` to the new value — they get a short "What's new" replay of just those stops.
4. Update the matching paragraph in `HOWTO` (howto.js) and the README's player guide, by the same rules: describe the game as it is, with no version tags, "no longer", "there's no…" or design rationale. Version history belongs only in the README's changelog entries.
5. Keep every stop under `TUT_WORDS` words (it's a card on a phone) — the full detail goes in `HOWTO`.
6. Run `python3 tools/check-tutorial.py` (needs `pip install playwright`; set `CHROME_PATH` if Playwright's own Chromium isn't installed). It plays every stop and tip headlessly, checks word counts, flags patch-note/design-note phrasing (`TUT_BANNED`), the "What's new" replay for stops at the current `TUT_REV` and the results tip after a real show, and must pass. GitHub runs it on every push too.

## Online leagues
`node tools/league/league-sim.cjs` plays a 3-GM online league (three phones in headless Chromium) against an in-memory
fake Firestore with network latency: everyone books at once, the last lock-in airs the week, and every screen plays the
reveal (`league.cjs`, the default). `SCEN=./disturb.cjs` and `./reload.cjs` test redraws and save races, `DRAFT=manual SCEN=./draft.cjs` / `./profile.cjs` the draft, `TUTON=1 ALERTS=1 DRAFT=manual SCEN=./opening.cjs` the draft-day opening and the Coach's tours on every GM's device (add `AS=1`, `DESK=1`, `GMS=4`)
(see the top of `league-sim.cjs`). `GMS=4 SCEN=./audit.cjs` checks that no GM's data leaks into another's: each phone's game must survive the trip to the seat-labelled league copy and back, the league copy must hold nothing under a phone's own `p`/`ai`, and every phone must agree on the shared world — a new per-GM object (keyed by brand) needs adding to `remapKeys`, or to `PRIV` *and* `liftPriv`. Run it after any change to league sync, leaguesync.js, or anything that redraws or opens a sheet
on its own. Since v662 a league update redraws a phone only if `mpViewSig` changed (redraws it causes set `RENDER_BG`, so
nothing auto-opens), and own-card edits wait `MP_OWN_WAIT` before saving (leaguesync.js "quiet league updates"). Since v663 a plain sheet doesn't hold league updates during the draft (`mpSheetSafe`/`mpBusy`); an open profile is redrawn in place (`PF_ID`).
`mpAdvance` airs the week inside the save of the last GM to lock in and `lgRvSet` writes `S.online.rv` (the seats in reveal order, `go` stamps); every screen's `lgRvWait` holds each show's reveal until that GM taps Start your reveal (`lgRvGo`). `partyRetire` turns a league saved during a party night (pre-v733) back into an ordinary week when it loads.

## Office-door choices
`python3 tools/check-choices.py` (~1 min) plays every front-office situation (CRISES) answer by answer on copies of the same mid-season game with the same dice, and flags an answer that is never better than another on average and at worst (DOMINATED), does nothing (FLAT) or matches another (SAME). Run it after adding or changing a situation; every answer should be worth picking. Known exception: Contract demands' "Refuse" (the title-shot promise it loses to binds you to a PPV match, which the tool can't price). Grievances and confrontations need conditions the tool doesn't set up, so they show as "never fit". `--pitches` audits wrestler pitches (no / go / promise kept / promise broken) and `--agents` the agents' contract calls (price now, next week, off the market).

## Balance sweeps
`python3 tools/balance-sweep.py --compare <older-commit>` plays full seasons headlessly and prints show ratings, nights and seasons won, fans, money, popularity spread, morale, injuries and errors side by side (~1 min; older commits are fetched automatically). Run it after any change to ratings, fans, money, popularity, stamina, the card or Suggest the rest. Only print the summary lines you need.
- The default bot is an attentive player: answers the office line, books the Needs your attention must-dos (promises, clauses, title defenses — it crowns vacant belts too — the weekly goal, the chant), then taps Suggest the rest and buys production like the rival. `--lazy` only taps Suggest; `--engaged` books like a sharp rival.
- Baselines and known issues are in the script's docstring — compare against them rather than against old targets.
