# TKSim — the check tools in detail

CLAUDE.md's "Checks to run" table says when to run each; this is how they work.

## Proving a refactor changes nothing
For cleanup that shouldn't change play (moving code, hookStep conversions, removing dead code or CSS), run
`python3 tools/check-same.py <older-commit>`: it plays the same seeded games (50 weeks — across a season end and the offseason redraft — five seeds and
difficulties) in both builds and compares the final save byte for byte. It must say "Same game ✓" (`--strip 'JS'` drops a field you removed on
purpose from the save copy first). The balance sweep only shows "within noise", so it can't prove a refactor is safe; use it
for real gameplay changes. For CSS or screen-code cleanup, also compare the screens: v510 used a side-by-side run of both
builds on a virtual clock, clicking through the game and comparing every element's HTML and computed style after each click —
`python3 tools/check-screens.py <older-commit>` (~5 min a walk; it must say "Same screens ✓").

## Online leagues
`node tools/league/league-sim.cjs` plays a 3-GM online league (three phones in headless Chromium) against an in-memory
fake Firestore with network latency: everyone books at once, the last lock-in airs the week, and every screen plays the
reveal (`league.cjs`, the default). `SCEN=./disturb.cjs` and `./reload.cjs` test redraws and save races, `DRAFT=manual SCEN=./draft.cjs` / `./profile.cjs` the draft, `TUTON=1 ALERTS=1 DRAFT=manual SCEN=./opening.cjs` the draft-day opening and the Coach's tours on every GM's device (add `AS=1`, `DESK=1`, `GMS=4`)
(see the top of `league-sim.cjs`). `GMS=4 SCEN=./redraft.cjs` plays the offseason redraft (redraft.js) in a league and runs the audit after it — run it after any change to the redraft or the draft engine. `SCEN=./faoffer.cjs` plays league free-agent offers (faanswer.js): a GM locked in gets the agent on the waiting screen, everyone passing signs the wrestler before the week airs, a counter waits for the airing, and an offer nobody answers for `FA_WAIT_H` hours signs — run it after any change to offers or faanswer.js. `SCEN=./traitgoals.cjs` sets trait goals on every phone at once and airs a week — run it after changing how goals are stored or counted (traits.js). `GMS=4 SCEN=./midseason.cjs` plays the end of a year's first season (week `SEASON_MID`) in a league: awards with no offseason, then every phone in season 2 of the same year with the same calendar — run it after any change to the season break. `GMS=4 SCEN=./audit.cjs` checks that no GM's data leaks into another's: each phone's game must survive the trip to the seat-labelled league copy and back, the league copy must hold nothing under a phone's own `p`/`ai`, and every phone must agree on the shared world — a new per-GM object (keyed by brand) needs adding to `remapKeys`, or to `PRIV` *and* `liftPriv`. Run it after any change to league sync, leaguesync.js, or anything that redraws or opens a sheet
on its own. Since v662 a league update redraws a phone only if `mpViewSig` changed (redraws it causes set `RENDER_BG`, so
nothing auto-opens), and own-card edits wait `MP_OWN_WAIT` before saving (leaguesync.js "quiet league updates"). Since v663 a plain sheet doesn't hold league updates during the draft (`mpSheetSafe`/`mpBusy`); an open profile is redrawn in place (`PF_ID`).
`mpAdvance` airs the week inside the save of the last GM to lock in and `lgRvSet` writes `S.online.rv` (the seats in reveal order, `go` stamps); every screen's `lgRvWait` holds each show's reveal until that GM taps Start your reveal (`lgRvGo`). `partyRetire` turns a league saved during a party night (pre-v733) back into an ordinary week when it loads.

## Office-door choices
`python3 tools/check-choices.py` (~1 min) plays every front-office situation (CRISES) answer by answer on copies of the same mid-season game with the same dice, and flags an answer that is never better than another on average and at worst (DOMINATED), does nothing (FLAT) or matches another (SAME). Run it after adding or changing a situation; every answer should be worth picking. Known exception: Contract demands' "Refuse" (the title-shot promise it loses to binds you to a PPV match, which the tool can't price). Grievances, confrontations, Retirement whispers and the raise and beef pitches are staged on the copy when the test game doesn't have them (marked [staged]). `--pitches` audits wrestler pitches (no / go / promise kept / promise broken) and `--agents` the agents' contract calls (price now, next week, off the market). `--visitors` audits every other visitor in the office line — the rescue offer, arc holds, friend groups, trait slots, team names, call-ups, reinventions, tampering, medical calls, trades, countdown debuts, open challengers and tapes — by taking each button on a copy; its docstring lists the flags that are only a later cost the tool can't see.

## Balance sweeps
`python3 tools/balance-sweep.py --compare <older-commit>` plays full seasons headlessly and prints show ratings, nights and seasons won, fans, money, popularity spread, morale, injuries and errors side by side (~1 min; older commits are fetched automatically). Run it after any change to ratings, fans, money, popularity, stamina, the card or Suggest the rest. Only print the summary lines you need.
- The default bot is an attentive player: answers the office line, books the Needs your attention must-dos (promises, clauses, title defenses — it crowns vacant belts too — the weekly goal, the network mandate, the chant), then taps Suggest the rest and buys production like the rival. `--lazy` only taps Suggest; `--engaged` books like a sharp rival; `--planner` plans each PPV like a good player (picks three matches early, builds them on the mic, signs them, books the best one last), so use it to judge PPV ratings, 5★ rates and how hard the rival is for someone who plays well; `--rookie` / `--moderate` do part of the checklist. Rows 'mandates offered/met' and a per-mandate line under the table show how often each side delivers its mandates.
- What no bot does: sell-outs (sponsors, gear, gimmicks), trades, prospect tapes, reinventions, medical calls and tampering — a change to those systems doesn't show in the sweep.
- To try a setting before writing it in: `--pre NAME=JS` adds a default-bot variant with that JS run on the page first (e.g. `--pre "fa1=AIQ.hard.fa=1"`, repeatable), and `--all-pre JS` runs it for every variant of this checkout (with `--rookie --moderate`, a setting on every skill level). Use 24–32 games when choosing between settings: at 16, seasons won move ±12%.
- The current baseline (v919) and known issues are in the script's docstring; older baselines are in docs/balance-history.md.

## Network mandates
`python3 tools/check-mandates.py` (~2 min) tests the rule that every mandate the network hands out can be delivered: at 12
points across two seasons it hands out each mandate whose `ok()` lets it through, on a copy of the game, and plays to its PPV
with the attentive bot chasing it. NEVER (offered, never delivered) is a broken gate; UNCERTAIN (under 80% delivered) means the
mandate leans on luck or skill rather than a booking choice. `--idle` adds a bot that doesn't chase, to show what comes free;
`--misses` lists the misses of every mandate, with the last live line before its deadline (a ready payoff or a signing the bot
left off the card is the bot's miss, not the mandate's). A mandate with a sure booking names it when it's handed out (season.js
`mandHow`); the bot books that, so keep the two in step.
Run it after adding or changing a mandate (season.js MANDS) or what a mandate's `ok()` reads.

## Arcs and the draft
`python3 tools/arc-sweep.py` (add `AGED=1` for a season-2 game with every title held) walks every arc's stops and payoff
for every wrestler it's offered to: it must report no impossible stop and no planGap (a stop Book it can't book). Run it
after changing arcs.js. `python3 tools/draft-sweep.py` compares draft strategies (the game's picker, stars, random, money
held back) across seasons with the offseason redraft; baselines are in its docstring.

## Trait goals
`python3 tools/trait-chase.py` (~90 s) gives wrestlers each trait goal and books for it on purpose, week after week, then prints how long each took and what it cost the show. It fails when a goal can't be finished, or when the tiers stop taking longer in order. `TR_TIER` follows what a trait adds over a season, so a change to a trait's effect may need a new tier; a change to a goal's length needs only this check. The baseline is in its docstring.

## Known failures
Failures that happen on main before any change, so they're not yours to debug unless that's the task. Add one here (check, setup, what it says, since which version) when you confirm it on the commit before yours; remove it when it's fixed.
- `python3 tools/check-camp.py` (v856): one or more of weeks 2–4 end "the show did not air", then "no report card" and "the camp was not marked done after the Rumble"; which week varies between runs. Same on v856 before any change.
- `GMS=4 SCEN=./audit.cjs node tools/league/league-sim.cjs` (v835): intermittent — some runs end "AUDIT FOUND 2–4 PROBLEM(S)" from the week-1 audit (`!! phones disagree on hype` / `farm` / `tour`, `!! <GM> vs league: hype … · league undefined`, `priv [opps …]`); a rerun of the same commit can pass. `GMS=4 SCEN=./midseason.cjs` on phones can show the same `priv [opps …]` lines in the audit right after the break (seen on v898; the league check and a rerun pass).
