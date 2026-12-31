# TKSim — architecture and index.html map

(line numbers approximate, as of v509 — grep the section markers for current ones)

| Lines | Section | What's there |
|---|---|---|
| 22–37 | `<script>` tags | External files loaded *before* the main script (leaguesync, scenarios, season, wwe, deals, promos.js…) |
| 39 | DATA | Roster, titles, PPVs, constants, economy costs |
| 536 | PROMOS | Promo types (PT), promoFit, voice lines; the scenes themselves are in promos.js |
| 669 | SITUATIONAL MATCH EVENTS | Match situations (`SIT`, `sitEvent`, `matchMoments`): they resolve on their own as the week airs and show as ⚡ notes in the reveal. Nothing asks the player during a show (v904); arc endings are picked in `arcAskPicks` (arcs.js) before it airs |
| 772 | HELPERS | incl. `hookStep` / `HOOKS` (see below) |
| 800 | ONLINE LEAGUES (2–4 GMs) | League rules/data, Photo Studio, revenue, sell-outs, feud engine, feud history |
| 1183 | SETUP | Draft salary cap and new game setup. New games start at the draft with an empty Dirtsheet. |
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
