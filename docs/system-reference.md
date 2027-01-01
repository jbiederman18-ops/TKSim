# TKSim — system reference

Read [the shared project guide](../CLAUDE.md) in full first. Read the entries for the systems your task touches, including any linked notes. The design choices and requirements in those entries apply to that work. Paths in the entries are relative to the repository root. See [extended system notes](systems.md) for the systems referenced there.

## `cards.js`

Card table: tap-to-pick booking sheet, wrestler cards (v273+). What can't be booked is greyed out after what can, with why, never hidden and never pickable (v1132, the user's call): `promoNo` (index.html) says who can hold a promo type, `typeWhy`, `stipWhy` and `finWhy` give a tile's reason, and `hand` marks a wrestler's (`no`). Left out: office-door types nobody owes and other feuds' ending matches. The only Book screen since v338 — it draws over `bookView`'s slots, so the classic slot markup is still the base. The wrestler card is `tcCard`, laid out by `fzCard` in fixed zones, the same in every mode: nothing may cover a face (the user's call), so the plate under the photo never grows and only one strip sits on its edge (`o.tab`, else what the screen adds, else the belt), stamina goes beside the name, and all three stats stay on Book. Full-bleed portraits run to the card's edges and softly fade into the fixed plate (v1136); no visible inset frame, bevel or chrome rim. Keep the original menu and booking panel palette (restored in v1141); the user chose separation through the card itself, not lighter or two-tone surrounding panels. In v1142 the card's `.tcf` gets a barely visible upper-edge light and two quiet underside/contact shadows (`--card-lift` in cards.js); preserve the dimensions and crop, and reuse that lift with the existing gold winner/selection and red pinned treatments. The gold selection ring overlays the card so the portrait never shifts. A blue face or red heel underline on the name stays visible even when stats hide or the card is selected (v1134). A strip has to stand apart from both the border and the plate under it, so the feud strip is a deep red, never bright red or near-black (the user's calls). A champion's belt (`beltPic`, v1086) lies at the strip's end and nothing written may run under it: `fzTab` sizes the words to stop short of it. Before adding anything to it, look at busy cards at 84px and 116px, and at long names (`fzSplit`, `fzName`, `CARD_N` in sbs.js; a line's size comes from `bcW`, the font's real letter widths, never a letter count, and stamina never moves for a name). Condition labels and stamina changes use the small row above single names, while short single names can share the plate height with a plain stamina number.

Every booking tab except Wrestlers is a grid of equal-size boxes (the user's call, over one full-width list: many options in one glance, each with a plain description for people who don't watch wrestling): two across on a phone, three in the desktop panel. `tcRow` draws each box for Stipulation, Title, Finish, Run-in and Promo type: name, description, marks, then a bottom line with `e` (stamina or heat) left and `k` (the price or a short note) right, and gold fill only on the pick. Keep descriptions to two short lines: STIPS and PT each have a short `s` for the boxes beside the long `d`. Finishes have no description in their boxes, only the name and effects (the user's call). Descriptions say good guy and bad guy, never "villain" (the user's call). `evenTiles` sizes every box in the tab to the tallest (`--txh`), and runs again after the icons swap in, on resize and when fonts load. These tabs open at full height on a phone (`tallTab`, `liftTab`); Wrestlers doesn't. `rowGroups` adds the headings and keeps Not available last: full-size boxes too (the user's call), greyed, with the description and why it can't be booked (`no`) in place of its marks and price; `wantTiles` builds the boxes for a tab.

The booking sheet keeps its fixed panel and backdrop mounted during tab changes and follow-up and conclusion picker navigation. Its entrance and exit animations belong to opening and closing the sheet. Actions that change the booking still refresh the card and its previews. Picker navigation scrolls the sheet body only and expands it for wrestler cards on touch screens.

## `seenit.js` and booked run-ins

The crowd tracks uses by brand across the last four shows and tonight's card. Run-ins of all kinds share one count. At five or fewer they pay in full, at six they pay 80%, and at seven or more they pay 60% of feud heat and any positive Run-in rating contribution. See `seenExempt` for payoffs and special matches. `riGain` in index.html also halves heat when the same pair had a run-in last week. The booking sheet and reveal show the pair and crowd reductions separately. `RUNIN_FAT` is the runner's cost and the stamina number shown in the picker. Run-ins alone allow regular weekly recovery. `RUNIN_ATTACK_FAT` is the target's cost after a post-match attack. The Technical crowd reaction to a match-costing run-in is scored by `fbRiTech` in fanbase.js.

Run-in sequences live on the match as an opening `m.ri` and `m.chaos` ({beats, end}). Beats are attack, save (with `protect`), backup and fight, up to `CHAOS_LIMIT`. `chaosPlan` validates the cast in show order for both booking and airing, and skips later actions that depend on a skipped arrival. Endings (`pull`, `last`) need an opening or a valid beat. `chaosClean` runs after card edits; `chaosPromote` turns the first follow-up attack into the opening when the opening is gone.

The Run-in tab is `riHtml` in cards.js. `TC.rp` is the pick in progress, `riSteps` the order of questions, `riOptions` who can answer each one, and `riNext` fills in forced targets. All its taps go through `runSheetAction` (`data-tcx="a:…"`). Existing saves as an opening or an ending still show, air and can be removed.

Momentum (`w.mom`, −5 to 5) changes only through `momMove(w, d, why)` in index.html, which keeps the last change in `w.momy` for the profile (`momRow`, profile.js). `momPlan(m)` works out what a booked match will do to everyone in it and feeds a squash's sheet (`sqMom`, cards.js; `momCrowd` colours the card's P); it must agree with `applyMatch`, `sqAfter` and `applyFurtherChaos`. `momPop(w, won, by)` is the popularity it brings or costs in a match (`MOM_GAIN`, `MOM_COST`, never the rating), and `cleanLosers(m)` who takes one. `momDial(v)` is the one momentum symbol and `momChip(v)` a change with it ("+1"), `momFull()` the full dial for a winner already at +5; use them everywhere momentum appears. `momMark` puts the dial on a hot or cold wrestler's card (`MOM_HOT`), in the picker and once booked, faded (`.tcmo.near`) from `MOM_NEAR` up to that.

`chaosFx` resolves the heat of every action in order and feeds both the sheet and `applyFurtherChaos`. It uses `riGain` for all of them (`RI_BASE`: attack 9, save 8, pull-apart 8, fight 5, backup 4, then stars for run-ins, alignment, turns, traits, last week's repeat and crowd fatigue). A rivalry's second and later actions in a segment add `CHAOS_AGAIN` (half). A pull-apart goes to the hottest rivalry in the run-in. Stands tall adds `CHAOS_TALL_MOM` (.5) momentum. One turn fits in a segment, on the opening or on a follow-up attack or save. `runInWork` applies stamina, morale and popularity for every arrival: `RUNIN_FAT` (3), and `RUNIN_ATTACK_FAT` (5) to an attack's target. Fight back costs `CHAOS_FIGHT_FAT` (3).

Arcs see every run-in in the segment through `aSegMatch().ris`, and road.js counts follow-ups too. The sequence shares one use of the crowd's run-in allowance. In `fbSeg`, resolved physical actions and fight endings add Chaos exposure (.25 each, capped at .5 before run-in fatigue and the normal exposure cap). The Technical penalty covers only a match-costing run-in (`fbRiTech`); nothing after the bell adds to it. Airing passes the resolved plan to the fan engine. The match's booked finish lives on the Finish tab.

## `fanbase.js`

Fan groups and the fan engine (`fgOf`, `S.fb`, `fbCalc`/`fbApply` from airPair, Crowd read, X Redditino results). Airing captures `fbHeat` before match settlement and passes it to `fbSeg` for Casual story pull. Match previews read the current heat. `fbBookCoverage` (Book's Expected crowd draw) builds the segments that would air (`fbBookSegs`: preview ratings plus known debut, chant, cash-in and arc bonuses via `arcPeek`; `promoPeek` for a promo's exact stars and the heat it hands to later matches; `fbBookBelt` for a belt's prestige after its match), then runs `fbCalc` over `FB_NIGHTS` fixed luck rolls and shows the likeliest verdict, marked close under `FB_CLOSE` with the way luck leans (`fbBookLean`, 'up' or 'down') and `loses` when a taste loses fans on most of them. `fbBookMore` picks the booking that turns a taste into a full serving, and `fbBookFix` re-rates a weak match with each bookable, affordable stipulation, then with each free wrestler swapped in (a different one for each match, confirmed on the card itself), and names what gets it to the crowd's bar on most nights. Casuals' Watching and Hooked both read On board (`fbBookVd`); `fbCasLift` picks the hooks behind a Big draw for Book and the reveal, against `FB_CNORM`. Its reasons read `res.dt`, what `fbCalc` judged each verdict on. Add any new certain star bonus in airPair to `fbBookSegs` too. Details: docs/systems.md

## `fanview.js`

How your fans are shown (v1121), display only: The fans card in Full results (`fbResultsCard`), the Your crowds sheet (`fbCoverHelp`) and Home's Fan war (`fanWarHtml`, a card of its own since v1124, with the crowds' streaks), all with the same crowd row. With 3–4 GMs the Fan war is `raceHtml`, everyone in order (v1122; it replaced League standings), and a league's Full results shows one fans card a GM (`lgCrowds`). On Book, `fbPaintBook` shows six crowd lights under Expected crowd draw, with icons and accessible crowd names. Selecting a light reveals the crowd name and notes and highlights the matching slots in Tonight’s card. Selecting it again clears both. Selection leaves unfilled bars dim. `bookStatus` words each reveal verdict (`bookWords`); ▼ replaces the bars for a crowd missed `FB_OWED` shows running that tonight's card still misses (`fbBookOwed` in fanbase.js, v1219, read from `S.fbh`, or `fbTrend` for Casuals), and a Beefy promo shows Promo. Selection starts clear on entering Book and stays in the view through card redraws. The reveal’s own crowd table stays in fanbase.js (`fbCrowdOne`).

## `attention.js`

Tonight's to-do on Book (v1095): what to fix, then goals, then everything else, in one card (`attnPanel`); a goal and a fix that want the same match share a line. The `attnGate` preflight (v1137) lists urgent at-risk arcs alongside other mandatory checklist items before Go live; the player can Fix it first or Go live anyway. Acknowledgment applies only to the same absolute week and booking signature, so a change to the booking signature re-arms the warning. Also `weekData()`: the rows for Home's Needs you and Since last week (v1091). `mdOf` is the shared read for the Book card, Why? and tournament previews. Match Basics pips describe matchup strength (1 below 2★, 2 below 2½★, 3 below 3★, 4 below 3¾★, 5 at 3¾★+); Why? labels those bands and lists the effective Ring skill alongside chemistry. Keep this display-only: the aired stars, `MB_BAR` crowd benchmark, promo Basics and other pips have their own unchanged rules.

Tonight's to-do uses Card filled for required slots and counts red rows as checklist alerts. `attnGate` handles the items that need acknowledgment. Promise previews share match eligibility with settlement. Main-event rows count required matches still empty (`plannedMatchSlots`), so the main event can be booked first. A promised title match is kept by the promised pair with that belt on the line, vacant or not, or by the challenger facing whoever holds it at the bell. A rating-dependent trial chip names the aired star minimum, and a scheduled contract title shot gives the date without marking the clause satisfied. Keep the office's separate personal assurance check in `askBooked`.

## `homeco.js`

What fills Home and the Office (v1091). Home is your week (Needs you, the Fan war, Since last week, Worth a look, `homeRoad` in hype.js, the Dirtsheet), the Office is running the company (Money, Contracts, Talent, History book): the user's call. Each thing that needs doing gets one line and one button. phone.js `homeRank` and desk.js `homeCols`/`officeCols` set the order on screen by class

## `inbox.js`

The line outside your office (Monday decisions; max `DESK_MAX` a week since v341; the network mandate visit, v542, doesn't count against it since v545). The Office visitor cards use the shared colour-coded stamina display for healthy rostered wrestlers.

## `faanswer.js`

League free agents (v903): the first offer alerts every other GM (`MP_PING`, sent by firebase/functions) and brings the agent to their door or waiting screen — counter (deals.js) or pass (`S.offers[id].pass`). Everyone passing signs on the spot (`dealResolveOne`); `FA_WAIT_H` hours unanswered counts as a pass. Test: `SCEN=./faoffer.cjs`

## `yearcal.js`

The year's calendar (v893): `S.cal` (length, PPV keys by week, specials, Blood & Guts, tournament finals), built by `calYear()` at a new game and in `nextSeason`. `SEASON`, `PPVS`, `SPECIALS`, `RR_WEEK`, `WM_WEEK`, `MITB_WEEK`, `ALLIN_WEEK`, `BNG_WEEK` are global getters on it (never declare them again); `calTour(k)` feeds `TOURS`. A save without `S.cal` reads `CAL_CLASSIC`. All Stars' names: `AS_PPV_NAMES`. Since v895 `calYear` draws a 32-week year of two seasons: `SEASON_MID` (16) ends season one (`S.phase='over'` with `S.brk='mid'`, then `midSeason()`; `nextSeason()` sends it there). `S.season` counts years; the player's season number is `seasonNo()` (`S.sn`), the current season's weeks `seasonSpan()`, and `inSeason(x)` filters `{s,w}` records to it. `calPpvAt(w)` reads past the year's end into next year's draw; `calFirst()` is the week of the year's first PPV

## `season.js`

Season systems, calendar flow

## `calendar.js`

Season calendar screen

## `wwe.js`

To add wrestlers to the 2026 roster (v1202): a line in `RAW` or `WWE_RAW`, a crowd in `FG_RAW`, a look in `NAMED` if there's no photo, and take them out of `KNOWN_RAW` if they were a prospect. `rosterAdd` (index.html, `st.ros`) puts `ROS_ADD` into free agency once in saved games; bump its number for the next batch.

WWE roster, titles, PPVs, supplemental draft. Money in the Bank countdowns include tonight because expiry is processed after the show. `mitbTargets` supplies the same brand and division eligibility to the booking picker and the warning.

## `leaguesync.js`

Online league sync (3-way merge of every device's save, quiet league updates) and the league reveal (`lgReveal`, `online.rv`). Party night and the TV were removed in v733 (`partyRetire` turns a league saved during one back into an ordinary week). A league update redraws a phone only if `mpViewSig` changed; redraws it causes set `RENDER_BG`, so nothing opens by itself. A phone's own card edits wait `MP_OWN_WAIT` before saving. During the draft a plain sheet doesn't hold league updates (`mpSheetSafe`/`mpBusy`), and an open profile is redrawn in place (`PF_ID`). `mpAdvance` airs the week inside the save of the last GM to lock in, and `lgRvSet` writes `S.online.rv`, the seats in reveal order. A new per-GM object (keyed by brand) needs `remapKeys`, or `PRIV` *and* `liftPriv`

## `online.js`, `firebase-config.js`, `ONLINE-SETUP.md`

Firebase sync + turn alerts

## `backstage.js`

Backstage confrontations, locker room whispers

## `morale.js`, `pitches.js`

Morale, wrestler pitches/grievances. `pitchSeg` awards pitch fans once when the qualifying aired segment completes the promise. An absent callout target cannot fill a promo requirement. `deliverFans` shares the show's three-payoff allowance with contract clauses, promised matches and rested title defenses.

## `deals.js`

Contracts with strings, negotiation. `dealAir` uses the same aired appearance list for PPV compliance and the once-per-wrestler fan bonus. `promoHasSpeaker` excludes absent callout targets from appearance previews and settlement. Match clauses settle on the match, and the shared payout cap applies. The words on both sheets must be what the send button does (`dealWord`, `dealVs`, `negWord`). `DL_WB`/`NG_WB`: how much the bonus counts against the salary; `negCounter` never goes below the bottom line talks opened with; `plainX` puts the missing promises into the price after a walkout

## `frontoffice.js`, `trades.js`

Tampering, injury decisions, trades. The medical briefing uses each available recovery option to show which commitment dates the wrestler would miss, with the actual title-shot postponement and contract deadline exceptions.

## `gotaway.js`

The ones that got away: `w.bye[seat]` remembers how a wrestler left a GM; nightly callbacks (`S.byeHit`), the grudge price (`byeGrudge`, read by `mkt`), homecomings, the season-end recap (v825)

## `starraise.js`

Star raises (v1059): what a wrestler does between deals (`w.sr`: titles, PPV mains, 5★ matches, ambitions, the Ace) raises their next asking price. `SR_W` the weights, `SR_CAP`, `SR_KEEP` (carried into the next deal). A new deal is noticed by its later end date, so contract code never resets it. `starX` is read by `askX` and, for a free agent, `mkt`; `WAGE_K` (company size) was halved to pay for it. Star draw (v1062): past `DRAW_MIN` a raise brings fans and PPV buys in the main event (`starDraw`, called in airPair), at the raise paid for (`w.sr.p`) or built since. On screen it's one idea, headliner, in five steps (`DRAW_LV`, Unproven to Legendary): popularity is how much the crowd loves them, headliner is what they've proven (never "draw", which is popularity's word, never "star raise", never "they bring fans because you pay them", never a title win listed as part of a price; the user's calls). Building a few stars, a star-heavy roster and a shared spotlight must all stay able to win (the user's call): run `tools/star-push.py` after changing either On a card it's `hlBadge` (v1067): a gold star over one to four squares, top right, from Proven up only; tabs and the Debut flag make room for it (`.hln`)

## `farm.js`, `rohleague.js`, `gimmicks.js`

ROH farm, prospect tapes, gimmick prospects

## `looks.js`

Pixel-art looks for created wrestlers (v943) and prospects (v944): `w.look={f,h}`, a face and a heel look (v970: a turn keeps the one they have on, `w.lk`, and the wrestler asks for a new one at the office door; turn anyone with `alTurn(w,side)`, never by setting `w.al`), each a short list of choices from the `OPTS` table (cosmetic only). `portrait()`/`hasPhoto()` use it when there's no photo; the editor sits in Create a wrestler and `openLook(id)` on the profile. A new option goes in `OPTS`, `recipe()` and the drawing; a brand-new row also goes in `NEW`, with its odds in `extras()`, and new choices on an older row in `OLD` stay out of `basics()`, so nobody's prospects are reshuffled; signature items and poses are added last, in `finish()`. Hairstyles sit in `HAIRS` (the editor's groups) and are drawn in `hair()`, one line each in `ST`; tall ones set `up`, how many pixels the whole figure moves down to fit; a new one goes in `newer()`'s list (dice and prospects), and in `NOSTREAK` if it draws no streak; `RETIRED` ones still draw for a saved wrestler but are never offered, rolled or used in the cast. Curly hair is `locks()`: loose locks in layers, of different lengths and widths, thinning to a tip that flicks, under one shared outline, with light in patches (models.js `combed()`). It has to wrap the temples and fall over the forehead. The user turned down small swirls, balls (`puffs()`) and even, round-ended locks side by side ("noodle"). `curls()` is fine afro texture. Facial hair works the same way: `BEARDS` and `beard()`, with `MOUTH` for a moustache that pushes the mouth down; both draw with `strandKit()`. Poses (`POSES`) with a raised arm are a line in `RAISE`, drawn by `raised()` (`flexArm()` draws a flexed arm, `hipArm()` one with its hand on the hip); hands are pixel maps in `HAND`, put down by `hand()` (a hand that comes to the head, for the salute and the ear, is `headHand()`, with that arm's place in `flexArm()`); what a hand holds is in `PROP`, drawn behind the forearm and under the hand (lean it across the forearm, never along it: `Z()` places points along the lean, and the hand is `grip` for an upright prop or `lean` for a leaning one, always the back of the hand, never fingertips; an upright handle runs down x=-13 and shows below the fist, to about y 78); hats are `HATS` and `hat()`; outfits are `GEAR` (the editor's groups), `WEARS` (built on a shirt: neckline, sleeves) or `KIN` (built on another outfit), with what makes each one itself drawn in `wear()`; a new one goes in `NEWG` (the dice and prospects) and `COVERED` works out which have long sleeves; patterns are in `pattern()`, emblems in `PXM` and `PXS`; faces are stamped in `face()` (`JAWS`, `BROWS`, `EBS` for eyebrows with a shape of their own); premade faces are `FACES`, set all at once through `lookPut`, which every editor's setter calls. New rows' dice go in `newer()`. Creature parts (v980) are ordinary choices listed in `BEAST`, which the dice and prospects' faces skip: add any new one there; what stands behind the shoulders also goes in `BACKS` and pieces.js `NECK_OFF`. Height (`ht`) and the second one of them (`n:twin`) are done to the finished picture, at the end of `lookDraw`. The leaning pose (`o:lean`, crossed arms) is `tilt()` in models.js: the body bends at the waist and the head stays level, never slanted. Every drawing becomes pixels through `flatPix()` (v1036), which gives the same ones in Safari and Chrome: never read an SVG's pixels any other way, and never use `crispEdges` (Safari paints it fatter, so live cards stop matching `cast.webp`). Prospects' looks (`ownLook`) are worked out, never saved: a line in `NAMED` (known wrestlers) or `ACTS` (gimmicks), else drawn from their name, with the face rolled by `ownFace()` (v973), then hair, beard, gear and pose from the full set by `ownStyle()` (v1073) — add a line, with a face of its own (`x es eb ns j`; `x:grin/scowl` is face look/heel look), a pose for each side (`o:fist/crossed`; never `claws` on a person, it's a crab's claw) and gear beyond the plain first outfits, when you add a known name to farm.js/`ROH_RAW` or a gimmick

## `models.js`, `bodies.webp`, `cast.js`, `cast.webp`

How every full pixel look is drawn (v984): `modelDraw(w,look)`, called by `lookDraw` (looks.js), which falls back to its own older drawing on an error. **The body from the neck down is a posed 3D model (v1025), never drawn by hand:** `tools/card-bodies.py` poses MakeHuman's body, real finger bones and all, in 13 body types x 21 poses and writes `bodies.webp`, a 96x128 map each (which part a pixel is, its light, how far down the arm; the format is at the top of models.js). To change a shoulder, arm, hand or pose, change the numbers in the tool (`POSES` part: bone directions, finger curls, where the wrist or fingertips go; `B2`: how wide each body is, how thick its arms), rebuild (~80 s; or only some bodies and poses), then run `tools/cast-pics.py` and `tools/staff-pics.py`. Never patch arm pixels in models.js: the user moved to 3D to be done with that. models.js colours the map with the outfit from looks.js (drawn flat, `FLAT`), draws the chest and stomach muscles over it (`torso()`, giving way to the model's own light at the shoulders in `blend()`), then adds the head and the prop, with the hand over it. Only a claw's hand is still drawn (looks.js `HAND`). A new body type goes in `B2`, `TYPES` (models.js, same order as `bodies3d.bin`), `BODYT` and the `b` row (looks.js); a new pose in the tool's `POSE`, models.js `POSES` (same order) and `POSE`; a prop whose pose isn't listed there gets the plain grip. A new outfit, hat, hairstyle or prop is still drawn in looks.js; a loose outfit also goes in `LOOSE`/`HANG`, one whose neckline and straps are worked out on the body in `CUT` (its edges in `cutOf()`), a long hem in `LONG`, one with gloves in `GLOVE`, one with its own shape in `STIFF`, a new expression in `face()`. Hair and beards are shaded by `combed()`, which reads looks.js's strand colours as light and dark steps (`hairKey`); a curly, braided or tied-up hairstyle also goes in its `SHINY`. What the user checks closely: shoulders flowing out of the chest, a salute's upper arm and forearm the same length, a gap at the waist with hands on hips, women's arms not thin, the same good light on every stretch of arm, hands that read. `n:mess` draws the wrestler twice, `messy()` giving the choices for the scruffy half. Faces are friendly ones (v990 in Meatopia, everywhere since v991): `soften()` rounds the head and `cute` (in `features()`) draws eyes, brows, nose, cheeks and the happy mouths; the user chose this strength, short of "kawaii". Every choice in the editor must look different from the others in its row at thumbnail size, so give a new eye, brow or nose a shape of its own in `cute`. Where a chest emblem sits is worked out in `emblems()`; an outfit whose collar, lapel or pocket would cover it has its own place in `SPOT`. Run `tools/staff-pics.py` after changing a face too. Pixel pieces over photos don't use it. `cast.webp` holds the Meatopia cast ready drawn: run `python3 tools/cast-pics.py` (~30 s) after changing sbs.js looks, looks.js or models.js, or those cards draw the old picture. Look at real cards before releasing

## `prints.js`

What models.js lays straight on a figure's own pixels (v992): whole outfits (`OUT`, v1019: a function per outfit gives each pixel's colour, null for skin, undefined to keep the flat drawing), cloth patterns (`PRINT`, all of them), neckwear (`neck()`), collars, tattoos, flies, star face paint. The flat outfit is bent round the body, which shreds anything small or thin, so a new small pattern, chain or motif goes here as well as in looks.js (photo pieces and the 3D ring bodies' neckwear still use the looks.js drawing). Studs and zips are `metal()` in models.js. After a change, look at a sheet of the whole row, men and women: each option must read as its name

## `bout.js`, `bodies3d.bin`

The finish in a Meatopia reveal: a main event's two wrestlers burst out of the real main event banner and fight on the reveal itself (`spot`: the banner, its two portraits, `floor`, the top edge of the show's total that they land on, and `shake`, what a slam rattles; off screen, it draws a stage edge of its own), the winner hits a finishing move, celebrates and drops back into their place. The canvas is see-through and nothing zooms: `room()` sizes the pair to the whole finish. The holes, and where everyone climbs out, are worked out from the banner's real height and the portrait's crop (`figs`, `holes`, `lips`), and the reveal's own glide to the main event (`mcCur`, matchcard.js) stops where the finish has room (`boutView`), so nothing may move or resize when they burst out: check a tall window (1100x1400) and a short one (667x320) after changing them. The winner's banner (`.bt`, v1031) wears the show's look: the poster's own `--mc-*` style (`o.look`) and lettering (`mcWord`, matchcard.js), and sits behind the canvas and just over the winner's hands (`wt`; the pair is sized to leave room for it), with `confetti()` in front. Feet stay where they're put down until they step (`steps()`, worked out once over the finished path), and after the slam `fit()` has the winner get up where they landed, behind the loser (`boutFor`, awaited in `srPlay`; `boutReady` gets the pieces ready). Real 3D bodies, posed live: `bodies3d.bin` is one mesh in thirteen shapes (`tools/bout-mesh.py`); each wrestler fights in the body type on their card (`b` in their look), a little fuller or thinner, at their own height (`TALL` names the cast's by character, matched on a piece of the id; `frameOf` works out the rest); `boutBody(w)` draws one standing. `fit()` adapts every move to the two bodies in it, so write a move for two athletic ones. What's worn on the back (capes, wings) is a flat board on the shoulders (`worn()`, from the kit's `worn` picture), not part of the head. Wrestlers who are several people (`n:posse`, `n:twin`; `SEVERAL`, one line per extra person) bring each of them as a real body, the crew (v1032): `crewTrack` is what they do, `boutPlay` places them behind the fight, and `DIM` keeps them a little dark so the fight reads; a new look that draws extra people goes in `SEVERAL`. Never fill one canvas twice in a frame and draw it both times: Safari can show the last picture in both places (`own1` gives everyone their own). The head rests on the neck joint (`seat()`, `CHINY`), with the skin between drawn by `neck()`. The bodies' proportions are set in `tools/bout-mesh.py` (`BUILD`, then `lines()` with `WAIST`, then `cards()`, which gives them the card's own arms, shoulders and trunk from `B2`, shared with `tools/card-bodies.py`): the side runs from the ribs into the outside of the thigh without pinching, thighs no wider than the hips, arms as thick as the card's; rebuild `bodies3d.bin` there. They are dressed by `modelDraw`'s kit mode (models.js, `kitOf`): the outfit laid out flat plus the card's own head. The flat sheet (`sheetMap`) has the trunk where a card has it, pixel for pixel, so whatever dresses a card (prints.js, emblems, tattoos, `torso()`) dresses these too; `wrap()` in bout.js pins it to each body. Each hand mixes three shapes (`HANDS` in the tool): a pose's `hd` is [open left, open right, grip left, grip right], a fist when all are 0; `gr` closes a hand by itself, and boutspec.js's `holding()` does it for a weapon. A move is a list of timed poses in `MOVES`, five for each fan style; `finOf(w)` is a wrestler's own one (`SIG` names the ones picked by hand); `boutPlay({w,l,move:'ddt',at:2.5})` freezes a moment for checking. Top-rope moves go off the broken edge of a hole in the banner: the poses come from `EDGE` (run, grab, pull up, crouch), and the move's `perch:PERCH(…)` gives the moments, from which `perch()` in `boutPlay` works out where on this screen the wrestler is, since the edge is at a different height on each; a new dive needs both, and a look on a phone, a desktop and 844x390, with a PPV's ten banners as well as a short card: a long one scrolls on a phone (`boutView` leaves headroom over the banner) and `crouch()` keeps the pair small enough to fit between the edge and the top of the screen. They climb with their back to us, so a head's back (`behind()`, models.js) and an outfit's (`open` in `kitOf`: open at the front only) must look right. Box costumes (`STIFF`) are worn without the box `apart()` keeps the two from sinking into each other. A bloodied loser (a move with `blood` set) never lies still, so they don't look dead; everyone else who's down does (the user's call): `writhe()` finds when, `squirm()` cycles them through the `SQ` poses (on their back, face down) with the hurt face. After changing a move or a pose, run `python3 tools/bout-check.py` (~30 s): it measures clipping in every move; about 5.5% deep overall is the baseline, and the mat column stays at -0.5 or above

## `boutspec.js`

The finish by match type and the melee (v993), on top of bout.js (`BOUT.KIT` hands it the poses and the picture's buffers). The reveal's segment carries `st` (stipulation), `mt` (match shape) and `tl` (a title on the line), saved in this mode only; `BOUT.special` turns them into a move through `STIP_FIN`, and a stipulation not named there ends with the winner's own finisher: add a line there with a new stipulation. These moves are `s:'special'`, written as two separate lists of poses put together by `split()`, with props drawn into the bodies' own depth buffer (`rod`, `slab`, `box`, `disc`; `ARMS` holds the weapons that are swung, `ITEM` what hangs over the ladder). What has to be read (the stop sign, the door and its knob, the cake, chain links) is painted flat to us pixel by pixel with `stamp()` and `facing()`; lettering checks `BOUT.flip`. A weapon's `blood` (how much) throws drops (`blood()`) and runs down the face (`bleed()`): only on hardcore ones; `up` carries it upright, `len` keeps its end off the floor, `fly` draws what it breaks into: use `shatter()`, which breaks a painted thing into tumbling pieces of its own picture, and `slivers()`, never plain sticks; what doesn't break gets a dent or a crease (`b` in `d`). `art()` draws a small prize from rows of letters. `inked()` tattoos a word on the loser's forehead (the `ink` move, the Tattoo Gun Ladder Match). `set` is how a weapon waits on the stage when that's not how it's held (the chair stands unfolded, `seat()`). A hand can hold a place on the stage: `gr:{L:['@',[x,y,z]]}`. With more than two in the match, `BOUT.melee` puts a brawl between the move's opening and the rest (`K.gap`; props get the move's own time, `moveT`), and everyone else has their own list of poses (`K.crowd`), after climbing out of the holes in the cards (`climb` in bout.js, the path in `draw`). The winner's partners get their places in the celebration last, from `BOUT.party`, once `fit()` and `apart()` have settled where the winner stands. A move's name is never shown on screen, only read out to screen readers: the picture has to say it. Bodies stay within 24 units of the middle or they're cut off. Look at it in a real reveal on a phone and a desktop, and run `python3 tools/bout-check.py ladder table chair cage dog coffin clutch`

## `boutteam.js`

Tag team finishers: when a team wins and the match type has no ending of its own (`moveOf`, bout.js), the winner and their first partner finish it together. A move (`s:'tag'`) has a third list of poses, `K.mate`, with a pose at each of the same moments, written by role: `low` lifts, `high` flies, and `BOUT.lifter` gives the lifting to the stronger of the two, whoever gets the win, so check each move both ways round. `BOUT.teamPath` fits the three to each other (the loser goes with the lifter) and keeps them clear with `way()` (bout.js) twice. Which team does which is `BY`, two for each style (the winner's), and `OWN`, the established teams' own. Everyone stands at `BACK` afterwards, behind the one who's down. A new move needs very uneven pairs looked at, and `python3 tools/bout-check.py` with its name (carrying someone always counts as overlap, 20 to 40% in the lifts; superkicks, doublechoke, threed and shatter should stay about 10% or under)

## `pieces.js`, `facefit.js`

Pixel pieces over a card photo (v971): `w.px`, the choices (keys from looks.js `OPTS`) plus the player's adjustments; always read through `pxClean`. `pieceDraw` (looks.js) draws the pieces alone, `dress()` lays them over the photo (never changing it) as one cached picture, and a hookStep on `portrait` shows it. Facial hair (`f`, `fc`) is drawn on its own by `pieceDraw` and laid on row by row, so it follows the real lips, chin and jaw. `facefit.js` holds each pack photo's face, mouth, head and shoulder position, written by `tools/face-fit.py` (~20 s, any computer, needs mediapipe; `--fetch` downloads the pack): run it after `tools/photo-pack.py`. A mask it can't read gets a line in its `HAND`. props.js places arc props with it too (`photoFace`). A new hairstyle also goes in `HAIR_ON`, and in `WRAPS` (looks.js) if it comes down past the face; a mostly bare outfit in `GEAR_OFF`

## `rebrand.js`

Fresh-start sheet (makeover, new ring name, face/heel) before a call-up or a prospect signing, ROH or AEW (v341, v944)

## `firstnight.js`

Home's checklist for a new career's first month. Week 1 shows equal Crown tonight and Build to buttons for the vacant world title, with the first PPV deadline. The network executive explains the rewards (`crownWays`, index.html), so Home shows the buttons without them; they appear under the buttons only when the first mandate is a different one (`crownAsked`). Home tracks the chosen title plan and links to its scheduled segment through the first PPV. The PPV checklist shows the title match and offers to book it if unsigned

## `history.js`, `hype.js`, `titlepic.js`

History book, PPV build-up, title picture. Before rating a match, `airPair` rechecks the booked belt with `eligibleTitles`. The aired stakes drive crowd scoring and contract delivery. Dated title-shot promises use the opponent who held the belt when the match started.

## `sbs.js` `oneDiv()`

One division (v1078): every new game has `S.open=1` (Meatopia: `S.sbs`), and `oneDiv()` is the test for both: `w.g` is 'M' for everyone, `sexOf(w)` is the person (pronouns, Men/Women filters), each show has one world, one midcard and one tag belt, and text that says men's, women's or division needs a `oneDiv()` version. Saves from before v1078 have neither flag and keep their six belts and two divisions. Every belt starts vacant (`t.inaug`, `inaugList()`) and its first champion is crowned in a match; naming champions after the draft (v1078–v1093) was taken out at the user's request. Crowning fast and building a belt to a PPV are both meant to be good choices (v1100, the user's call): `FIRST_*` and `firstBig` in index.html are the rule for a first champion made by a hot feud; `firstHeat` rounds to the visible whole-number heat, shared by plans, warnings and the award, so a displayed 65 qualifies, `crownPlan`/`crownHeld` a belt being built to a PPV (the player's words are "Build to", never "save for"; the user's call), `crownNight` how it stands on the night, `crownMain` the world title, the only belt the game asks about by itself (the user's call), `roadCrown`/`roadKeep` in road.js the buttons, and `belt()` in rivalplan.js the rival doing the same. Defending a belt every week, rotating or building it up must stay level (v1107, measured over whole seasons): `REST_FANS`/`REST_FULL`/`titleRest`/`restFans` in index.html are the extra fans a defense brings after a wait (dropping again past `REST_KEEP`), `restSay`, `restRow` and `idleSay` the words; read a belt's wait with `titleIdle(t)`, never `S.week-t.last`, which goes negative in a new year

## `squash.js`, `teamsug.js`

Squash matches, suggested tag teams. Local talent (v1072, `sqLocals`): indie names (`KNOWN_RAW`, gimmicks.js) and gimmick acts as hidden, never-saved entries in `S.w` (ids `lt-…`, `w.lt`): `S.w[id]` finds them, `Object.values(S.w)` doesn't. `ensureTraits` puts them in on every load, before the files after the main script exist

## `openchal.js`

Open challenge matches: who answers (`ocDraw`, `ocHope`: feuds and #1 contenders count), the rivalry an answer starts (`ocAfter`), runs (`w.ocr`, `ocRun`), and the offline rival's own (`ocRival`, called in airPair) (v1042)

## `road.js`

The Road (v1089), inside Book since v1095: The plan (`tab` 'road'), Feuds ('feuds') and Titles ('titles'), separate `tab` values opened from the Road to button on Book (`roadBtn`, hype.js), with the Book tab lit (`roadOn(t)`). Road wrestler cards show the same colour-coded stamina as Book. The bar is Home, Roster, Book (in the middle), five equal tabs that all look alike, Arcs, Office; Arcs keeps its own tab so it's never buried (the user's calls). A planner only (the user's call): a plan (`S.rdp`, private to each GM, format at the top of the file) gives nothing and costs nothing, no rating is predicted, and a stop is an ordinary segment. `WAYS` holds the six feud-building presets (the legacy `apart` key is Save the singles match; keep it for saved plans). Presets alternate direct heat-building beats; Earn it uses a normal win plus a rival's post-match attack (`winheat`). One beat a show is not a guaranteed heat target. `KINDS` holds the kinds of stop (a new one needs a line there, in `says()` and in `make()`, which turns it into tonight's segment); everything is set on the match's own card (v1092: winner with Book's Win button, `boxHtml()` a box a show, `buildHtml()` the preset list), and only the wrestler picker is a sheet: the user found sheets hard to use, so don't add one; every change goes through `change()`; `roadNext` is what can be booked tonight, `roadOwed()` everything the GM owes, taking status and buttons from `attnItems()` (attention.js), so a new kind of promise needs a line in both. `newCard()` applies the same-week Road plan for the exact signed pair via `roadApplySigning()`. Transfer the eligible title, winner by wrestler ID and available stipulation. Honor the planned main event when a special match has not reserved it. Unsigned plans still need an explicit booking. Never offer a Contract Signing for a match that already has a date: it would replace the promise

## `scenarios.js`, `scenarios2.js`, `crises2.js`

Content packs (promo scenes, events)

## `fx.js`, `sfx.js`

Broadcast effects, sound

## `belts.js`, `cut.js`

Belt photos; card photos. All Stars grid cards are built in a worker (`GW_SRC`) with its own copy of the card drawing — change the card look in both places (docs/systems.md)

## `tutorial.js`

Rookie GM orientation, contextual Coach tips and the Settings entry for the rulebook (see [Keep the tutorial current](../CLAUDE.md#keep-the-tutorial-current-required-for-every-gameplay-change))

## `sw.js`, `manifest.webmanifest`

Offline/PWA. Only navigations to the game root or `index.html` are stored under the shared index cache key (v1136); a direct card image or other asset navigation must never overwrite the offline game page

## `desk.js`

Desktop layout, mouse and keyboard at 1100px+ (v374–v375); big screens (v551): CSS zoom on `<body>` at 1.5× a 1080p window or more, `vuFix` rewrites every vh/vw rule to divide by `--tvz`, and `pageZ()` turns `getBoundingClientRect()` screen pixels into page pixels — use it whenever a script sets a position from a rect

## `phone.js`

Phone conventions under 1100px (v377): Go live pinned above the tabs on Book, swipe-down to close sheets, back button closes sheets / goes back a tab, bigger touch areas, minimum card text sizes

## `keyfix.js`

The installed iPhone app's own scroll frame (v996, `SHELL`, `html.shell`): `#app` scrolls, the document never does, and window.scrollY/scrollTo/scrollBy/the scroll event stand for it, so keep using those. Elsewhere, leftover iOS keyboard space (v995): spots a visible area a keyboard short of the page while nobody is typing, tries to reset it (`STEPS`, then a tap), and logs it on the device for ⚙️ Game's Screen check

## `draftcall.js`

"The pick is in" banner for every other GM's draft pick (v412), fed by `S.draft.ids` from `draftPick`; waits while the opening, the draft tour or any sheet is up (`draftHold` in tutorial.js), and steps aside when a sheet opens

## `icons.js`

The game's drawn icons (v875): loaded first, it swaps every emoji on the page for a line icon (`svg.gi`, a `<use>` of a symbol in `#gisprite`) as the page changes. Keep writing emoji in the game's text; a new emoji needs a drawing in its `G` table (24×24, the tab icons' stroke), or it shows as a plain diamond, and its colour goes in `COLS` (palette names in `PAL`; `K(colour, part)` colours one part of a drawing; on a light fill, or a fill its colour doesn't stand out from, an icon keeps its text's colour). Faces are the exception to the line style (v1190, the user's choice): a solid head with large cut-out features, built with `face(eyes,mouth)` from the shared parts, in the colour of the mood (green, lime, yellow, amber, red, deep red); keep features at least 2 units thick, since they show at about 14px, and let `--gcut` colour the cuts (`tint` sets it to the fill behind). `giStrip(s)` drops emoji where an svg can't go; `giHtml(e)` gives an icon's markup

## `sbs.js`, `sbsmode.js`

Meatopia (v975; called TKSim x SBS until v980 and Battle for Meatopia until v994, still `sbs` in the code; "Battle for Meatopia" now names only the coming campaign, a greyed-out row in title.js), the sandbox roster (`S.sbs`, test with `sbsOn()`; solo games only). `sbs.js`: the cast (`SBS_RAW`: stats, tagline (off since v1045: kept in the data, shown nowhere), look), titles and teams (PPVs use the main names; `SBS_PPV_OLD` is for saves from before v1011, `S.sbs===1`). `sbsmode.js`: the main menu's Create a wrestler (`openCaws`, v994; drawn through `inMode`, which lends it an empty Meatopia game, since none may be loaded), the device's own wrestlers it keeps (localStorage `tksim_sbs`), and `sbsRoster`/`sbsOpen`, which put them in a new game with the cast and open its draft. One division: everyone's `w.g` is 'M' so every belt and match is open (three titles a show since v1012, `S.sbs===3`; older saves have six), and a woman has `w.sx='F'` — `w.g` is the division, `sexOf(w)` is the person: use it for pronouns, drawing and the Men/Women filters. `sbsFix` moves later joiners into it (and ROH's back out). A changed look in `SBS_RAW` reaches games under way too (`castLook`, v1018): keep each line well under 30 choices, since a look with more is taken as the player's own; a renamed wrestler goes in `WAS` (old id to new) and `WAS_N` (their old name, or a list when it changed more than once), so saves under way take the new name too (`castNames`, v1054); a finisher comes from the id, so pin theirs in `SIG` (bout.js). A title keeps its original slot in `t.sl`. Text that says men's, women's or division needs an `sbsOn()` version. One-word names go through `lastOf(name)` (sbs.js), never `split(' ')`: a name whose last word doesn't stand for it gets a line in `SHORT_N`, and one that reads badly as "first names small, last word big" on the reveal's banners a line in `POSTER_N` (v1048)

## `city-*.webp`, `cityw-*.webp`

Meatopia's five home cities, one per style, all drawn by `tools/city-cards.py`: behind the cards (v985, 96x128 like the wrestlers) and, 400x200, behind the reveal's banners (v986: `mcCity` and the `.mcci`/`.cty` CSS in matchcard.js, desktop sizes in desk.js). The wrestler is the star: a city is a few close, flat colours, a glow and its landmark, nothing busier (the user asked for this, v987). On a card the landmark stands on the left, clear of the head, with only the glow behind the head (v1009); check any change on real cards. `lookImg` (looks.js) gives the picture a `ct-<style>` class in that mode, `tcCard` then marks the card `pxc` (CSS in sbsmode.js), and the card is the same one every mode has (`fzCard`, cards.js) in the city's colours: a name that splits badly into its small and big line gets a line in `CARD_N` (sbs.js). `FG_PX` (fanbase.js) holds the mode's pixel style marks (v1038): one 16x16 drawing each, two tones, used at every size; `.fgpx` (sbsmode.js) keeps them at whole screen pixels, so never size them anywhere else, and the light comes from the upper left. Photo cards and the other modes keep the standard card

## `px-*.webp`

The staff as they look in Meatopia (v987): X Redditino's moods, THE COACH, Corduroy Blouse, the network's board. Drawn from looks.js choices by `tools/staff-pics.py`; `staffPic(url)` (sbs.js) swaps them in for an `<img>`, the `html.mtp` CSS in sbsmode.js for backgrounds. A new staff photo needs one here too

## `title.js`

The title screen / main menu (v977): `#ttl`, drawn over `#app` when the game opens (not from an invite or alert link). `html.ttboot` (index.html's head) hides `#app` until it's up. Anything that opens a sheet on its own must wait while `titleUp()` is true. A loaded game isn't drawn under it: `render()` returns early while `titleUp()` or `html.ttboot`, and `titleHide()` draws it, so nothing may rely on `#app` holding the game's screen while the menu is up (v1215). Its two pages (v1053) hold the saved games: `titlePage('solo')` and `titlePage('league')`, drawn by `page()` and `row()`; `openGames(kind)` opens one from anywhere

The menu opens before its hand is ready. An iPhone can take over 4 seconds just to open its photo storage, so the hand is also kept as small pictures in the cache the game's own files open from (`tksim-hand`, which `sw.js` keeps from version to version; localStorage had no room beside a few saved games). index.html asks for them first thing (`HANDP`, `HANDQ`). They're written by `handSave()` as soon as `titleFirst()` has dealt the hand, and again after the photos load or the hand changes (`deal()` shows these copies without waiting for smooth frames), and `quick()` deals those at once on the next launch, for the same game (v1207). They're drawn by the menu only and never go in `IMG`, or they'd be saved over the real photos; `stale()` drops them once a card's photo turns out changed or gone. **Saves & backups** says when the menu and its cards showed and whether the copies were used. `idbOpen()` (index.html) asks for the photo storage up to three times and uses the first answer. Photos in the game come before the menu (v1215, the user's call): `idbAll` (index.html) starts reading the moment the game opens, two batches at a time, in `imgOrder()`: your roster, the other shows', everyone else. Each batch goes into `IMG` as it arrives. The cut-outs, a third of it all, wait for the scripts and the menu's hand. Without the small pictures, `titleFirst()` picks the hand by name and reads its photos alongside; nothing waits for it. Without that hand, `cards()` waits for `IMGREADY`, then uses the loaded roster's eligible art or the daily photo-backed stars. If a photo hand is unavailable, `packSync()` starts or joins the launch import and the hand is dealt as soon as enough photos are in, then kept (`KEPT`) until the menu is opened again. After 12 seconds (`late`) the menu deals the cast instead, and photos replace it when they arrive. An active Meatopia game uses its cast without waiting for the pack, and the cast is also the fallback if the import leaves too few photos. `deal()` reveals the hand after the image readiness check, including with reduced motion enabled.

## `packsync.js`

The shared photo pack: `loadPhotoPack()` compares the pack's index with `IMG` and with `tksim_pack` in localStorage (what this device has already dealt with), and downloads only the files holding something new. A download is given up after 15 seconds of silence, never for being slow; one failed file doesn't stop the rest, and `packAgain()` tries what's left after 10 s, 1 and 5 minutes and when the device comes back online. The list and the photos live in different storage, so when under a tenth of the listed photos are still there the list is ignored and they download again (v1205). `loadImg` (index.html) tries the photo storage three times; if it can't be used, `PSAVED` is null and the pack is shown for that session only (`PMEM`), with the list untouched. A device that had the photos and opens without them (`PACKLOST`; `tksim_pack3` in localStorage says the whole pack was here, for when the list didn't fit) also keeps the pack's files in the cache `tksim-pack`, which `sw.js` leaves alone, and takes them from there next time; `loadImg` looks at an empty storage twice first. It gets no "added" message, and **Saves & backups** says none were here at launch and where they came from (v1217). Files after the first download four at a time and are saved in order (v1215). Since v1216 the pack is `index2.json` plus `b-*.bin` files holding the WebP pictures' own bytes, listed in the order to fetch: small versions of the card photos and belts (best-known roster first), the real ones, cut-outs last. A photo listed twice is small first, real last; a small one is fetched only for a wrestler with no photo yet. A photo the player changes or removes while the pack downloads is left alone. When the pack swaps a card photo, `cutMove` (cut.js) re-tags its cut-out so it isn't dropped. A browser without WebP, or a bucket without `index2.json`, gets the first pack (`index.json`, `p-*.json`), so never delete it; `tksim_pack2` in localStorage remembers that the new index has been seen, so a device never goes back to the old one. `facefit.js` lists the hash of every version of a photo (`old/new/small`), so a pack rebuilt with other pictures or quality needs `tools/photo-pack.py` to add its hashes. `IMG` fills while the saved photos are read, so anything that saves photos must read it after `IMGREADY`, or it deletes the ones still loading, and nothing may treat a missing photo as gone before `IMGALL` (`cutSync`, cut.js). Checked by `tools/check-photos.py`.

## `brand.js`

Show looks (v977): `BRANDS` (colours, lettering), `ART` (backdrops; each decoration must read as what it is at phone size, or it goes). Dynamite's classic look is `MC_TV.dynamite` in matchcard.js, on the Neon corners backdrop (`echo`), its lettering a lit fuse (`mcLetters`); Collision's is `MC_TV.collision` on Impact (`hud`), its letters crashing together (`mcCrash`). Both are tributes built on what the names mean: the user doesn't want replicas, so never trace or copy the real shows' logos. A saved look is an id, or a mix `'colours.lettering.backdrop'`; read it through `brPart`, check it with `brOk`. `matchcard.js` paints the posters with it

## `style.css`

All the game's CSS (v509)

## `promos.js`

Promo scenes (SCENES) — plain data, loaded before the main script (v509)

## `howto.js`

The ⚙️ "How it all works" player guide. Settings renders `howtoHtml()` against the open save, with expandable topics and a read-only annotated Book card from `howtoExampleCard` (cards.js, reusing `fzCard`). The Book screen's grid button opens the same diagram beside the style matchups (`bookKey`, traits.js). Keep the diagram labels in sync with the card and check them at phone and desktop widths

## `traits.js`

Traits and fan-group matchups (v425); trait goals (v929): `w.tg` is the one goal a wrestler goes for (only it counts, v933), `w.trE` the fresh moment that brings them to the office door and its head start (TRAIT MOMENTS); `trRoom(b)`: room for a goal (players see every goal as an "ambition"), up to `TR_VIS` a show, all brought to the office by the wrestlers; `trOffer(w)` what a visit offers: a Bronze, a Silver and a Gold, and, when it's their last trait, the rest of what they qualify for, folded up as small tiles (`trSee`) so it's never a wall of choices (v1119; the GM giving out ambitions was dropped for this, the user's call), `trRank` what they suggest: style (`trFit`), what they've done (`trDid`, from `w.trL` and, for older weeks, `w.trT`) and pairs that go together (`TR_GOES`; a new trait needs a line there and in `TR_DID`), with the reason shown (`trWhy`), `TRG` the goals, `TR_TIER` how much each trait is worth (its goal's size), counted from applyMatch/applyPromo/bumpHeat/endFeud and arcFinish, handed out in `trTick` after a show; the rival picks with `trAiGoal` and books for them with `trBookFor` (the balance bot too)

## `ace.js`

The Ace (v978): what one top star per show can earn, on top of their own style (v1068: `fgOf` is unchanged for them; `fgMarks` puts the spade before it). Crowning must only ever add (the user's call: it takes a lot of work, so it has to be worth it). `S.ace[brand]` holds their id and counts only while they're on that show (`aceOf`, `isAce` in fanbase.js). Worth `ACE_MAIN` in a main event (`rateMatch`), at least `GRP_ACE` with everyone (`grpVal`, traits.js), and `ACE_FEED` to each crowd (`fbExpo`); a 32-week year with one ends about 130K fans up. Earned through Crowned the Ace, a special arc in a third slot on the Arcs tab (v1060): the run is `w.ax` (never one of `ARCS` or an ambition, so it sits beside both), opened by `aceWait` (the tab glows, Go live waits) and `aceReveal` (`S.aceSeen`, private to each GM, 2 once played; it also plays for a save that already has an Ace or a run). Naming happens only on the Arcs tab (the user's call). Anyone can be named; reaching the bar is one of its steps, a win in any PPV match the finale. The torch is `w.ax.t='torch'`

## `acefx.js`

The Ace mark (v1060): the spade in seven pieces over the wrestler's greyed-out style mark, one piece a step (`ACE_P`, shards in `ACE_SH`, cut by `tools/ace-shards.py`: change the cracks there and run it). `aceMark` draws one, `aceDuo` the Ace's and the challenger's while the torch is passing (a piece is always on exactly one of them). Plays when someone is named (`aceNameFx`), under a segment's banner (`seg.ax`, `aceSegHtml`), on the Arcs tab and at the crowning (`aceCrownHtml`, in arccel.js), and takes the style mark's place on the wrestler card, where the spade's outline has to read first at a glance (`aceCardHtml`, called by `fgTag`; `acePend` in ace.js gives the pieces tonight's card would win, in half-tone; it stays the size and flatness of the other marks). Meatopia's card draws it on a 16x16 grid (`ACE_PX`). All CSS, so a screen only has to show it

## `arcs.js`

Wrestler arcs: board, stops, payoffs, held stories (v426+). The first arc (v1133, `arcFirst`, `S.arc1`): in week 2 of a new game the lower-card wrestler it would do the most for pitches one at the office; three stops, so it pays off after the first PPV (the user's call: a player shouldn't learn that an arc always fits before one). The popularity a payoff gives always counts in full: call anything that pays one through `popFull` (index.html), since `popTaper` cuts every other gain past 80 (the user's call: only arcs are the exception). `arcWants(i,m)` (v1102) works out what a segment on Book still needs for an arc (stipulation, finish, promo type) by trying each choice through the arc's own test, so a new arc needs no extra data; cards.js draws the line under the segment and puts those tiles first. A stop's or payoff's words must name the stipulation or promo type it takes (`aMark` turns it gold). In v1137 `arcCardCheck`/`arcRisk` use the real step rules on a copy of the arc to mark a booked result that resets a run, an Iron Man Run gap, skipping tonight leaving too few weeks to complete the remaining stops, or a build already short on weeks, or a last-chance payoff (including PPV timing). Arc risk rows in `attnItems` are urgent, gated warnings, never forced booking; `arcOnCard` also handles off-show builds (off TV or a squash loss), and the goal rows allow Book it for their eventual payoff. Do not treat an on-card prediction as a guarantee of the aired star rating. Iron Man Run's four consecutive build matches earn a ×1.5 multiplier on normal payoff fans (`r.fans`, on every payoff quality); Prove It gives 9,600 extra target-crowd fans for a good build or 14,400 for a great build (`ARC_PROVE_CROWD` × `ARC_FANS`), on top of the ordinary payoff. The tier uses the average of the build matches against the wrestler's great-payoff threshold. `arcFinish` includes both the extra group fans and normal payoff fans in the celebration (`celFans`), and names the extra crowd reward in the notes. For story prose outside the show reveal (v1138, user's Option C), use upright Barlow Condensed Bold (`font:700 20px/1.4 'BC','Barlow Condensed',sans-serif`, `.ahd`, `.apst`, `.aphk`, `.arrt>span i`); use natural case and wrapping rather than clipping pitches. Do not restyle the reveal's own arc text.

## `rivalstory.js`

The offline rival's arcs and promises (v492)

## `rivalplan.js`

The offline rival's PPV plan on Normal and Hard (v919): `S.rvPlan` picks its matches after each PPV, builds, signs and delivers them. `DIFF_RULES` (index.html, by `AIQ`) holds every rule a difficulty changes (new games only, `S.dr`); each must be printed on the picker by `diffWords` — no hidden bonuses. How the rival plays each difficulty: `AIQ`, `AI_STORY`, `RV`, `PLAN`

## `xrfeed.js`

X Redditino's timeline after the reveal (v505)

## `era90.js`

All Stars' 80s/90s skin (`html.as90`), Fax Hotlineo (`XR90`). Give Hotline callers their own wording for situations shared with X Redditino. Keep post positions and routing tags when revising existing lines so saved post history and eligibility still work. Card backgrounds always use `var(--cardbg)`, never `url(card-bg.jpg)`. Details: docs/systems.md

## `quarters.js`

Quarter-hour ratings — the reveal's scoreboard (v462). On phones, the crowd results' `Tap for the winner` prompt (`.qhstick`) is docked to the viewport above the home indicator

## `ppvtheme.js`

Each PPV's own reveal stage (v506)

## `budget.js`

Optional stipulations, production and paid Office choices use available cash. Quick cash from sell-outs counts toward the show budget. Switching off a sell-out that the card needs opens a sheet to cut optional stipulations or production, or keep the sell-out.

The network automatically covers eligible shortfalls for Blood & Guts on its night, Money in the Bank and stipulations required by a running arc. The emergency payroll offer lives in `inbox.js`. Track outstanding debt in `S.adv` for repayment and show it on the Office Money card.

## `profile.js`

The wrestler profile sheet (v422)

## `friends.js`

Backstage friend groups (v361)

## `prove.js`

"Prove them wrong" for undrafted signings (v365)

## `opps.js`

Opportunities booked on TV from the office door (v454)

## `draftcrowd.js`

Crowd and alignment tallies and crowd-aware picks in the draft (v443). The pinned strip overlaps the header edge by one pixel to cover the seam during scrolling. The desktop draft table uses the same measured sticky offset. The pinned strip uses `dcPoolF` to filter the available pool through `FL` and switches to Make a pick; the Tale of the tape and Top picks use the same filters. Team strips keep `dcF`/ `dtf` for the Draft board. Alignment tiles use the game’s shared halo and devil icons. Auto-pick and the rival's picks do not use display filters.

## `feuddir.js`

Feud directions: a blood feud needs a direction, each with one ending (feud match or outcome); `fdCap`, `fdLock`, `fdSettle`. Details: docs/systems.md

## `props.js`, `props/`

Arc props on the wrestler card (v889): `DUR` (on while an arc runs, from a stop) and `PAY` (saved in `w.gear` at the payoff), slots and positions in `PROPS` (set on one face, `FACE`; `propAt` moves what's in an `ANCHOR` slot onto each measured photo's own head, lip or shoulder, so a new prop needs only its place on that face and its shape, `a`), `propsPay` from arcFinish, the fly-off / drop-on in arccel.js; buying an arc that brings props from the start pops the card up (`propsPop`, a hookStep on `arcStart`); any other prop new to a card drops on the first time that card is really on screen (`propsWatch`, seen-state per screen, not saved). Pictures are Fluent Emoji (MIT, `props/LICENSE-fluent-emoji.txt`) plus drawn ones

## `camp.js`, `corduroy.webp`

Training camp, the first-time player's 4 weeks to the year's first PPV (a plain one; `calFirst()` in yearcal.js, which also ends firstnight.js's Road to the first PPV). When you change a system a camp checklist line or stop describes, update it too and run `python3 tools/check-camp.py` (~2 min; GitHub also runs it on every push). Details: docs/systems.md
