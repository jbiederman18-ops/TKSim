# TKSim — the check tools

Pick the checks from the table, run them in one batch, read the summary. Read a section below only when you run that check on its own, it fails, or you're changing what it tests. The Python ones need `pip install playwright` (in Claude's cloud sessions also `export CHROME_PATH=/opt/pw-browsers/chromium`).

## Which checks to run
| When | Batch names | Notes |
|---|---|---|
| Every game change | `boot` (always included) | must pass |
| Cleanup that shouldn't change play | `same`, plus `screens` for CSS or screen code | "Same game ✓", "Same screens ✓" |
| Ratings, fans, money, popularity, stamina, the card, Suggest the rest | `balance` | read every row; only a change marked * is bigger than luck |
| League sync, leaguesync.js, anything that redraws or opens a sheet on its own, a new per-GM object | `league`, `league-audit` | a new per-GM object needs `remapKeys`, or `PRIV` *and* `liftPriv` |
| The season end, the offseason redraft, anything a new season resets | `league-redraft`, `league-midseason`, `same` | |
| An office-door situation, a pitch, an agent call, another visitor | `choices`, `pitches`, `agents`, `visitors` | 0 flagged |
| A network mandate (season.js `MANDS`) | `mandates` | no NEVER, 0 errors; UNCERTAIN leans on luck |
| Trait goals or what a trait does | `trait-chase`, `trait-worth`, `league-traitgoals` | |
| Star raises, star draw, what a push is worth | `star-push` | no way of building runs away with it |
| Contract offers, talks or prices (deals.js, `askSal`, `signCost`, `CON_LENS`) | `deal-odds`, `agents`; `league-faoffer` for offers in a league | |
| Arcs | `arcs`, `arcs-aged` | both, so every arc is covered |
| The draft or the redraft | `draft`, `league-draft`, `league-redraft` | compare with the baseline in draft-sweep.py's docstring |
| tutorial.js, or a screen a tour stop points at | `tutorial` | otherwise GitHub's run covers it |
| camp.js, or a system a camp line describes | `camp` | otherwise GitHub's run covers it |
| The shared photos, photo storage or the menu's cards (packsync.js, title.js, `loadImg`, `saveImg`) | `photos` | |
| Finishing moves or poses (bout.js, boutspec.js, boutteam.js) | by hand: `python3 tools/bout-check.py` | a measurement, not a pass or fail |
| The check tools themselves | `tooling`, and any check whose behavior changed | no game release |

Run the checks of every row that applies, and only those. `tutorial`, `camp` and `screens` aren't extras to add to be safe: GitHub runs boot, tutorial and camp on every push to main that touches the game, and `screens` is for cleanup of CSS or screen code. A newer push cancels GitHub's run on the one before, so the newest run is the one to read. Documentation-only changes need no check.

## Running a batch
1. **Plan:** `python3 tools/check-batch.py --auto --intent gameplay --baseline HEAD --plan` (`visual` for appearance only, never for logic or state; `refactor` for no change in behavior; the baseline is the build before the change). It reads the changed files and lines since the baseline and suggests checks. It can't see indirect effects, so hold it against the table. It adds the league checks to every game file except CSS and the photo files (packsync.js, title.js), and `balance` to the same files for gameplay; a title.js line that opens or joins a league still brings the league checks. An index.html whose only change is its version number doesn't count as a change to the systems in it.
2. **Run** the same command with `--reviewed` in place of `--plan`, plus any names it missed. Naming the checks yourself works too: `python3 tools/check-batch.py --baseline HEAD deal-odds balance`. `--help` lists the names.
3. **Wait once.** Two checks run at a time and nothing prints until the end. Run it in the background if your tool tells you when a command finishes. Otherwise poll the same session every two minutes or more: every poll costs a turn and shows nothing new. Most checks take one or two minutes, `league`, `balance`, `star-push` and `draft` about five or more, `screens` five to six for the full set. If your sandbox needs approval for Chromium and local servers, ask once for the whole batch.
4. **Read the summary.** A pass is one line. Notes, failures and the balance and draft tables are printed in full, so open a log (the folder is on the second line) only to look into a failure. Balance and draft exit zero whatever they find; you judge the numbers.

If a check fails, read its log before running it again. If the change couldn't have caused it, run it once on the commit before; if it fails there too, add it to Known failures and move on. Rerun with `--only` the checks that failed or that later edits touch, never as the first run of a release. `--only boot-static`, `boot-phone`, `boot-desktop`, `boot-all-stars` and `boot-sbs` isolate a boot failure; run the full `boot` again on the final build.

For a small visual fix, take one before-and-after pair cropped to the panel that changed. Take more only when the pair shows a problem or a later edit touches it. Full-screen captures are for page layout.

Before committing, look at the branch, the diff, its scope and whitespace in one command.

Every check starts its browser with `browser.options()` (tools/browser.py), which cuts it off from the internet: a page that can reach it signs in to the live Firebase project and downloads the photo pack. Do the same in any new check or one-off script.

A check that starts a game on real screens and isn't about the tutorial calls `tutSkip()` right after `startGame()` or `newGame()`.

## Boot
`check-boot.py` checks sw.js's file list, the version numbers and stray images, then on a phone, a desktop, the All Stars roster and Meatopia: starts a game, drafts, opens every tab, a wrestler's page and a match's sheet, airs week 1, plays the reveal to the end (`srPlay` swallows its own errors, so a broken one shows as "the reveal stopped at…"), opens the results and reloads the save. It also checks that every `hookStep` registered.

## Photos
`check-photos.py` launches the game on twenty made-up devices at once, with a small fake photo pack served locally: storage that was wiped, fails or never answers, slow and failing downloads, a device that loses its photos every time it closes (`loses-photos`: one more download, then its second copy), a deleted photo, a photo saved before the others have loaded, slow storage, where the menu's cards must come first, a first request to open it that goes unanswered, and the menu's small copies of its cards (kept even when the game is closed right after the cards show, shown while the storage is silent, replaced when a photo is gone, saved even with localStorage full). `game-first` is a saved game: its roster is read first and cut-outs last, nothing is drawn under the menu, and a save partway through loses nothing. `small-first`, `upgrade` and `no-webp` cover the pack's two formats: small versions first and a photo changed meanwhile left alone, a device moving from the first pack to the WebP one with its cut-outs kept, and the first pack for a browser without WebP. A new way for photos to go missing belongs there as another case.

## Refactors
`check-same.py <older-commit>` plays the same seeded games in both builds for 50 weeks, across a season end and the redraft, and compares the saves byte for byte. `--strip 'JS'` drops a field you removed on purpose. Balance only shows "within noise", so it can't prove a refactor safe.
`--cache-baseline` reuses the older build's result while you iterate; run the final check without it.
`check-screens.py <older-commit>` does the same seeded walk of clicks in both builds on a virtual clock and compares every element's HTML and computed style. Each walk stops at its first difference. It runs three walks at a time (`JOBS=<n>` changes that). Both builds must have finished drawing their generated faces before a screen is compared, because faces are drawn in real time while everything else is on the virtual clock.

## Online leagues
`node tools/league/league-sim.cjs` plays a league (3 GMs, phones) against a fake Firestore with network delay. The scenarios and settings are listed at the top of that file. The batch names cover the usual ones; run one by hand as `GMS=4 SCEN=./audit.cjs node tools/league/league-sim.cjs`.
- The last line is the verdict for the whole run; a scenario's own "passed ✓" covers only its part. Log a problem with `log('!!', …)` and it counts.
- Wait for phones with `h.quiet()`, never a fixed sleep: a phone holds its own edits for `MP_OWN_WAIT`.
- `audit` checks that no GM's data leaks into another's and that every phone agrees on the shared world.

## Office-door choices
`check-choices.py` plays every answer to every situation on copies of one mid-season game with the same dice. DOMINATED is never better than another answer, FLAT does nothing, SAME matches another. `--all` prints every number, `--seed N` uses another game. Flags whose price comes later than the tool can see are in `KNOWN` in the script; add one there, with why, only after checking it. `--visitors` names any kind of visitor that never came.

## Balance
`balance-sweep.py --compare <older-commit>` plays full seasons and prints a short table per difficulty with margins. `--diff normal` is faster. A change without a * is evidence of nothing: four times the `--games` halves the margin, and win rates are the noisiest row.
- The default bot is an attentive player who leaves creative booking to Suggest the rest. `--lazy` only taps Suggest, `--rookie` and `--moderate` do part of the checklist, `--engaged` books like a sharp rival, `--planner` plans each PPV like a good player (use it for PPV ratings, 5★ rates and how hard the rival is). `--allstars` and `--sbs` play the other rosters.
- `--only fans,mandates` shows those rows from a longer list. `--full` is ~30 KB; avoid it.
- `--pre "name=JS"` tries a setting without editing the game (repeatable); `--all-pre JS` applies it to every variant.
- No bot uses sell-outs, gimmicks, trades, prospect tapes, reinventions, medical calls, tampering or the Road's plans, so a change to those doesn't show.

## Mandates
`check-mandates.py` hands out every mandate whose `ok()` lets it through at 16 points over two years and chases it to its PPV. NEVER is a broken gate and fails. UNCERTAIN is delivered under 80% of the time. `--misses` lists every miss with its last live line, `--idle` adds a bot that doesn't chase. The bot books what `mandHow` (season.js) names, so keep the two in step.

## Arcs and the draft
`arc-sweep.py` walks every arc's stops and payoff for every wrestler it's offered to; `AGED=1` starts in year 2 with every title held. An impossible stop or a planGap (a stop Book it can't book) fails. `ONLY='["gauntlet"]'` runs one arc with detail.
`draft-sweep.py` compares a good and a random draft over three seasons, the redraft included. Each season's win rate is ±.2. `--strats all --seasons 1 --early` compares every strategy and the early weeks' money.

## Traits, stars and contracts
- `trait-chase.py`: can each goal be finished on purpose, and do higher tiers take longer? A change to a goal's length needs only this one.
- `trait-worth.py`: does any trait make its holder's matches worse? Set `TR_TIER` from it: about .1 stars a match is a star a season (bronze under 1, silver 1–2, gold 2–5).
- `star-push.py`: two years of pushing a few, stacking names or sharing the spotlight. `--js "DRAW_F=15000"` tries other numbers.
- `deal-odds.py`: does the offer sheet tell the truth, and is there a cheap way around it? Each failure is explained in its docstring; `--all` prints every offer's odds.

## Known failures
Failures on main that aren't yours to debug unless that's the task. Add one (check, setup, what it says, since which version) when you confirm it on the commit before yours; remove it when it's fixed.

None right now.
