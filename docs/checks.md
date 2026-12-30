# TKSim — the check tools in detail

CLAUDE.md's "Checks to run" table says when to run each; this is how they work. Every pass/fail check ends on a verdict line and exits 1
when it fails, so `… | tail -5` is enough to read one (the balance and draft sweeps are tables to read). The Python ones need `pip install playwright` (in Claude's cloud sessions also
`export CHROME_PATH=/opt/pw-browsers/chromium`).

A check that starts a game on real screens and isn't about the tutorial calls `tutSkip()` (tutorial.js) right after `startGame()` or `newGame()`:
it answers "Skip tutorial" for that game, so no opening, tour or tip comes up. Only `check-tutorial.py`, `check-camp.py` and `TUTON=1` leagues play them.

## Running a batch

`python3 tools/check-batch.py` runs boot. Add the checks required by the change, using `--help` for the available names. For example, for a change to contract offers and balance, use `python3 tools/check-batch.py --baseline HEAD deal-odds balance` when HEAD is the build before the change. A screen-only refactor uses `same screens` with the older commit. Use `arcs arcs-aged` to cover both arc runs, and `draft same league-redraft` with an older commit for draft engine changes that affect the offseason redraft. The league scenarios have their own `league-…` names and use the setups below.

Add `--plan` to preview the selection. If your sandbox requires approval for Chromium and loopback servers, request it once for the entire batch command. Use the same session to collect the completion summary. Python checks use the current Python and honor `CHROME_PATH`. League checks still need Node's Playwright and its Chromium installation.

The summary includes each check's exit status and the location of its full log. Read the balance and draft tables against their baselines even when the scripts exit zero. For a targeted retry, use `--only` with the affected check names. For specialized options such as more balance games or a single screen walk, use the commands below.

## Proving a refactor changes nothing
For cleanup that shouldn't change play (moving code, hookStep conversions, removing dead code or CSS), run
`python3 tools/check-same.py <older-commit>`: it plays the same seeded games (50 weeks — across a season end and the offseason redraft — five seeds and
difficulties) in both builds and compares the final save byte for byte. It must say "Same game ✓" (`--strip 'JS'` drops a field you removed on
purpose from the save copy first). The balance sweep only shows "within noise", so it can't prove a refactor is safe; use it
for real gameplay changes. For CSS or screen-code cleanup, also compare the screens: v510 used a side-by-side run of both
builds on a virtual clock, clicking through the game and comparing every element's HTML and computed style after each click —
`python3 tools/check-screens.py <older-commit>` (~5 min a walk; it must say "Same screens ✓"). Each walk stops at its first difference; version labels are ignored.

## Online leagues
`node tools/league/league-sim.cjs` plays a 3-GM online league (three phones in headless Chromium) against an in-memory
fake Firestore with network latency: everyone books at once, the last lock-in airs the week, and every screen plays the
reveal (`league.cjs`, the default). `SCEN=./disturb.cjs` and `./reload.cjs` test redraws and save races, `DRAFT=manual SCEN=./draft.cjs` / `./profile.cjs` the draft, `TUTON=1 ALERTS=1 DRAFT=manual SCEN=./opening.cjs` the draft-day opening and the Coach's tours on every GM's device (add `AS=1`, `DESK=1`, `GMS=4`)
(see the top of `league-sim.cjs`). **The last line is the verdict** for the whole run (`LEAGUE SIM PASSED ✓` / `FAILED ✗`, exit 1): a scenario's own
"passed ✓" line covers only its part. Log a problem with `log('!!', …)` and it counts. Wait for phones to settle with `h.quiet()` (every
edit sent, every phone on the league's version), never a fixed sleep: a phone holds its own edits for `MP_OWN_WAIT`. Only the default scenario plays the
reveals out; the rest skip them (`SKIP=0` to watch). `GMS=4 SCEN=./redraft.cjs` plays the offseason redraft (redraft.js) in a league and runs the audit after it — run it after any change to the redraft or the draft engine. `SCEN=./faoffer.cjs` plays league free-agent offers (faanswer.js): a GM locked in gets the agent on the waiting screen, everyone passing signs the wrestler before the week airs, a counter waits for the airing, and an offer nobody answers for `FA_WAIT_H` hours signs — run it after any change to offers or faanswer.js. `SCEN=./traitgoals.cjs` sets trait goals on every phone at once and airs a week — run it after changing how goals are stored or counted (traits.js). `GMS=4 SCEN=./midseason.cjs` plays the end of a year's first season (week `SEASON_MID`) in a league: awards with no offseason, then every phone in season 2 of the same year with the same calendar — run it after any change to the season break. `GMS=4 SCEN=./audit.cjs` checks that no GM's data leaks into another's: each phone's game must survive the trip to the seat-labelled league copy and back, the league copy must hold nothing under a phone's own `p`/`ai`, and every phone must agree on the shared world — a new per-GM object (keyed by brand) needs adding to `remapKeys`, or to `PRIV` *and* `liftPriv`. Run it after any change to league sync, leaguesync.js, or anything that redraws or opens a sheet
on its own. Since v662 a league update redraws a phone only if `mpViewSig` changed (redraws it causes set `RENDER_BG`, so
nothing auto-opens), and own-card edits wait `MP_OWN_WAIT` before saving (leaguesync.js "quiet league updates"). Since v663 a plain sheet doesn't hold league updates during the draft (`mpSheetSafe`/`mpBusy`); an open profile is redrawn in place (`PF_ID`).
`mpAdvance` airs the week inside the save of the last GM to lock in and `lgRvSet` writes `S.online.rv` (the seats in reveal order); every screen's `lgReveal` opens that week's reveal, tapped through on its own (Autoplay, Faster, Skip). `partyRetire` turns a league saved during a party night (pre-v733) back into an ordinary week when it loads.

## Office-door choices
`python3 tools/check-choices.py` (~20 s) plays every front-office situation (CRISES) answer by answer on copies of the same mid-season game with the same dice, and flags an answer that is never better than another on average and at worst (DOMINATED), does nothing (FLAT) or matches another (SAME). Run it after adding or changing a situation; every answer should be worth picking. It prints only what it flags; `--all` prints every situation's numbers. Flags whose price comes later than the tool can see (Contract demands' "Refuse", trait goals…) are listed in `KNOWN` in the script and left out: add one there, with why, only after checking it. The test game is the same every run (`--seed N` for another). Grievances, confrontations, Retirement whispers and the raise and beef pitches are staged on the copy when the test game doesn't have them (marked [staged]). `--pitches` audits wrestler pitches (no / go / promise kept / promise broken) and `--agents` the agents' contract calls (price now, next week, off the market). `--visitors` audits every other visitor in the office line — the rescue offer, arc holds, friend groups, trait slots, team names, call-ups, reinventions, tampering, medical calls, trades, countdown debuts, open challengers and tapes — by taking each button on a copy; it plays two years and names any visitor that never came.

## Balance sweeps
`python3 tools/balance-sweep.py --compare <older-commit>` plays full seasons headlessly and prints a short table per difficulty: seasons and nights won, show stars, fans, money, PPV main events, morale, injuries and median popularity, each with its margin, and the change with a * when it's bigger than luck (~5 min with --compare, ~2 with `--diff normal`: run it in the background; older commits are fetched automatically). Run it after any change to ratings, fans, money, popularity, stamina, the card or Suggest the rest. A change without a * isn't evidence of anything: play more `--games` (four times the games halves the margin). `--only fans,mandates` shows just those rows, from a longer list; `--full` is every measure season by season (~30 KB).
- The default bot is an attentive player: answers the office line, books the Needs your attention must-dos (promises, clauses, title defenses — it crowns vacant belts too — the weekly goal, the network mandate, the chant), then taps Suggest the rest and buys production like the rival. `--lazy` only taps Suggest; `--engaged` books like a sharp rival; `--planner` plans each PPV like a good player (picks three matches early, builds them on the mic, signs them, books the best one last), so use it to judge PPV ratings, 5★ rates and how hard the rival is for someone who plays well; `--rookie` / `--moderate` do part of the checklist. With `--full`, rows 'mandates offered/met' and a per-mandate line under the table show how often each side delivers its mandates.
- What no bot does: sell-outs (sponsors, gear, gimmicks), trades, prospect tapes, reinventions, medical calls and tampering — a change to those systems doesn't show in the sweep.
- To try a setting before writing it in: `--pre NAME=JS` adds a default-bot variant with that JS run on the page first (e.g. `--pre "fa1=AIQ.hard.fa=1"`, repeatable), and `--all-pre JS` runs it for every variant of this checkout (with `--rookie --moderate`, a setting on every skill level). Seasons won is the noisiest row, so choose between settings on fans gained and stars, or with 60+ games.
- The current baseline (v937) and known issues are in the script's docstring; older baselines are in docs/balance-history.md.

## Network mandates
`python3 tools/check-mandates.py` (~1 min) tests the rule that every mandate the network hands out can be delivered: at 16
points across two seasons it hands out each mandate whose `ok()` lets it through, on a copy of the game, and plays to its PPV
with the attentive bot chasing it. NEVER (offered, never delivered) is a broken gate and fails the check; UNCERTAIN (under 80% delivered) means the
mandate leans on luck or skill rather than a booking choice. `--idle` adds a bot that doesn't chase, to show what comes free;
`--misses` lists the misses of every mandate, with the last live line before its deadline (a ready payoff or a signing the bot
left off the card is the bot's miss, not the mandate's). A mandate with a sure booking names it when it's handed out (season.js
`mandHow`); the bot books that, so keep the two in step.
Run it after adding or changing a mandate (season.js MANDS) or what a mandate's `ok()` reads.

## Arcs and the draft
`python3 tools/arc-sweep.py` (add `AGED=1` for a season-2 game with every title held) walks every arc's stops and payoff
for every wrestler it's offered to: it must report no impossible stop and no planGap (a stop Book it can't book). Run it
after changing arcs.js. `python3 tools/draft-sweep.py` compares a good and a random draft over three seasons, so it includes the offseason
redraft (before season 3); baselines are in its docstring. `--strats all --seasons 1 --early` compares every strategy (stars, money held back) and the early weeks' money.

## Trait goals
`python3 tools/trait-chase.py` (~90 s) gives wrestlers each trait goal and books for it on purpose, week after week, then prints how long each took and what it cost the show. It fails when a goal's finish rate is clearly too low (a dip that could be luck is only noted), or when the tiers stop taking longer in order. `TR_TIER` follows what a trait adds over a season, so a change to a trait's effect may need a new tier; a change to a goal's length needs only this check. The baseline is in its docstring.
`python3 tools/trait-worth.py` (~1 min) measures what each trait adds to a match, with and without booking for it, and fails when one makes matches worse. Set `TR_TIER` from it: about .1 stars a match is a star a season (bronze under 1, silver 1-2, gold 2-5).
`python3 tools/star-push.py` (~6 min) plays two years three ways: push a few stars, stack big names, or share the spotlight. It fails when one is clearly ahead of the others. `--js "DRAW_F=15000"` tries other numbers without editing the game; `--only few` runs one way.

## Contract talks
`python3 tools/deal-odds.py` (~15 s) checks every offer a player can make, to a free agent or at a re-signing, against what the game's own send buttons do. `--all` prints the odds of every bonus, salary and set of promises by popularity and morale; `--seed` plays another game. What each failure means is in its docstring. Before v1120 bonus and salary counted the same (a dollar of bonus was worth 4 to 7 of salary), three rounds of lowballing took about 13% more off, and a walkout got a star without promises for about 3% over their ask.

## Known failures
Failures that happen on main before any change, so they're not yours to debug unless that's the task. Add one here (check, setup, what it says, since which version) when you confirm it on the commit before yours; remove it when it's fixed.
- `GMS=2` with the default league.cjs, seen on v1120: "a results sheet does not list all 2 shows". The check counts placings rows, and only a league of three or four has placings.
- `GMS=4 SCEN=./audit.cjs` (league sim), seen on v941: in about half the runs, right after the draft, "phones disagree on tour", "phones disagree on farm" and "vs league: priv [askWk …]". It's timing: those fields are created empty the first time a phone draws Home (attention.js → `tourState`), and the audit can look before that phone's next save. `WEEKS=0` runs just that part in 30 seconds; the audits after each week pass.
