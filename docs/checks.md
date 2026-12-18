# TKSim — the check tools in detail

CLAUDE.md's "Checks to run" table says when to run each; this is how they work.

## Proving a refactor changes nothing
For cleanup that shouldn't change play (moving code, hookStep conversions, removing dead code or CSS), run
`python3 tools/check-same.py <older-commit>`: it plays the same seeded games (~30 weeks, five seeds and difficulties) in both
builds and compares the final save byte for byte. It must say "Same game ✓" (`--strip 'JS'` drops a field you removed on
purpose from the save copy first). The balance sweep only shows "within noise", so it can't prove a refactor is safe; use it
for real gameplay changes. For CSS or screen-code cleanup, also compare the screens: v510 used a side-by-side run of both
builds on a virtual clock, clicking through the game and comparing every element's HTML and computed style after each click —
`python3 tools/check-screens.py <older-commit>` (~5 min a walk; it must say "Same screens ✓").

## Online leagues
`node tools/league/league-sim.cjs` plays a 3-GM online league (three phones in headless Chromium) against an in-memory
fake Firestore with network latency: everyone books at once, the last lock-in airs the week, and every screen plays the
reveal (`league.cjs`, the default). `SCEN=./disturb.cjs` and `./reload.cjs` test redraws and save races, `DRAFT=manual SCEN=./draft.cjs` / `./profile.cjs` the draft, `TUTON=1 ALERTS=1 DRAFT=manual SCEN=./opening.cjs` the draft-day opening and the Coach's tours on every GM's device (add `AS=1`, `DESK=1`, `GMS=4`)
(see the top of `league-sim.cjs`). `GMS=4 SCEN=./redraft.cjs` plays the offseason redraft (redraft.js) in a league and runs the audit after it — run it after any change to the redraft or the draft engine. `GMS=4 SCEN=./audit.cjs` checks that no GM's data leaks into another's: each phone's game must survive the trip to the seat-labelled league copy and back, the league copy must hold nothing under a phone's own `p`/`ai`, and every phone must agree on the shared world — a new per-GM object (keyed by brand) needs adding to `remapKeys`, or to `PRIV` *and* `liftPriv`. Run it after any change to league sync, leaguesync.js, or anything that redraws or opens a sheet
on its own. Since v662 a league update redraws a phone only if `mpViewSig` changed (redraws it causes set `RENDER_BG`, so
nothing auto-opens), and own-card edits wait `MP_OWN_WAIT` before saving (leaguesync.js "quiet league updates"). Since v663 a plain sheet doesn't hold league updates during the draft (`mpSheetSafe`/`mpBusy`); an open profile is redrawn in place (`PF_ID`).
`mpAdvance` airs the week inside the save of the last GM to lock in and `lgRvSet` writes `S.online.rv` (the seats in reveal order, `go` stamps); every screen's `lgRvWait` holds each show's reveal until that GM taps Start your reveal (`lgRvGo`). `partyRetire` turns a league saved during a party night (pre-v733) back into an ordinary week when it loads.

## Office-door choices
`python3 tools/check-choices.py` (~1 min) plays every front-office situation (CRISES) answer by answer on copies of the same mid-season game with the same dice, and flags an answer that is never better than another on average and at worst (DOMINATED), does nothing (FLAT) or matches another (SAME). Run it after adding or changing a situation; every answer should be worth picking. Known exception: Contract demands' "Refuse" (the title-shot promise it loses to binds you to a PPV match, which the tool can't price). Grievances and confrontations need conditions the tool doesn't set up, so they show as "never fit". `--pitches` audits wrestler pitches (no / go / promise kept / promise broken) and `--agents` the agents' contract calls (price now, next week, off the market).

## Balance sweeps
`python3 tools/balance-sweep.py --compare <older-commit>` plays full seasons headlessly and prints show ratings, nights and seasons won, fans, money, popularity spread, morale, injuries and errors side by side (~1 min; older commits are fetched automatically). Run it after any change to ratings, fans, money, popularity, stamina, the card or Suggest the rest. Only print the summary lines you need.
- The default bot is an attentive player: answers the office line, books the Needs your attention must-dos (promises, clauses, title defenses — it crowns vacant belts too — the weekly goal, the chant), then taps Suggest the rest and buys production like the rival. `--lazy` only taps Suggest; `--engaged` books like a sharp rival.
- Baselines and known issues are in the script's docstring — compare against them rather than against old targets.

## Known failures
Failures that happen on main before any change, so they're not yours to debug unless that's the task. Add one here (check, setup, what it says, since which version) when you confirm it on the commit before yours; remove it when it's fixed.
- (none recorded yet)
