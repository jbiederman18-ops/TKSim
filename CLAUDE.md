# TKSim — notes for Claude

- Push updates straight to `main` (no pull requests).
- Every release: bump `VERSION` in `sw.js` and `APP_VERSION` in `index.html` to match (e.g. `aegm-v131` / `v131`), and add any new file to `FILES` in `sw.js`. `python3 tools/check-boot.py` checks both and boots the game on a phone, a desktop and the All Stars and SBS rosters (GitHub runs it on every push).
- Never commit screenshots or mockups to the repo root — check-boot fails on any root image nothing uses.

## Read the code cheaply (important — this repo is big)
`index.html` is ~700KB (~170k tokens). Never read it whole.
- Fonts live in `fonts/` (v290), all CSS in `style.css` and the promo scenes (SCENES) in `promos.js` (v509), and the ⚙️ player guide (`HOWTO`) in `howto.js` (v773) — never inline them back into index.html.
- `.ignore` keeps `build/`, `firebase-sdk.js` and `vendor/` out of Grep (multi-MB single lines); search them only by explicit path.
- The shared photo pack lives in Firebase Storage (`pack/` in the bucket, public read via `firebase/storage.rules`), never in the repo (v775). `tools/photo-pack.py` writes it to `build/pack/` (gitignored); `packsync.js` downloads it with `packUrl()`.
- Find code with Grep first (function name, a UI string, or a section marker below), then Read only that line range (`offset`/`limit`, ~50–150 lines).
- Section markers look like `/* ===================== NAME`. Grep `/\* =====` to get current line numbers — the ranges below drift as code changes.
- Most newer systems live in their own `.js` file. Check the file table before touching `index.html`.
- `README.md` (~150KB) is player-facing docs. Don't read it for context; Grep for the paragraph you need to update.
- Skip entirely: `firebase-sdk.js` (bundled SDK), `vendor/`, `tools/icon*.svg`, `photos/`, `sfx/`, root `.png` files.
- Big content files (`promos.js`, `scenarios*.js`, `gimmicks.js`) are mostly written lines. Grep for the specific scene or key; don't read them to learn the engine.

## index.html map (line numbers approximate, as of v509 — grep the section markers for current ones)
The CSS is in `style.css`. The game has one look: the **Pay-per-view** block (`html.lk-hy …`, the last section). The "Base" sections above it hold only what that look builds on — v510 removed every base declaration the Pay-per-view block overrides. Change the look in the Pay-per-view block, and when you override a base declaration there, delete the base one instead of leaving it underneath. Straight edges everywhere (no slant since v284). Only cards — wrestler cards and mini portraits, belts, saved games — get rounded corners and a drop shadow; panels, buttons, chips, tiles, tabs, plates and sheets are square with flat fills, no soft shadows or glows (v512). No slanted clip-paths or skews anywhere (v594: the --cut/--slant/--sl/--band variables are none, --frame* are straight outlines); tilted cards in a fanned hand, the promo stamp, the X Redditino opening and the PPV themes' art shapes are the only angles. Deliberate exceptions: the crowd lights' lit glow, the simmering Unleash the Blood Feud boxes and their card clash (feuddir.js), the Go-live dock fade on phones, the dashed drop slot, the X Redditino opening.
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
  cards.js), `card` (index.html, a local).

## External files
| File | System |
|---|---|
| `cards.js` | Card table: tap-to-pick booking sheet, wrestler cards (v273+). The only Book screen since v338 — it draws over `bookView`'s slots, so the classic slot markup is still the base |
| `fanbase.js` | Fan groups and the fan engine (`fgOf`, `S.fb`, `fbCalc`/`fbApply` from airPair, Crowd read, X Redditino results). Details: docs/systems.md |
| `attention.js` | Needs your attention checklist + the This week news panel on Home (v324) |
| `inbox.js` | The line outside your office (Monday decisions; max `DESK_MAX` a week since v341; the network mandate visit, v542, doesn't count against it since v545) |
| `faanswer.js` | League free agents (v903): the first offer alerts every other GM (`MP_PING`, sent by firebase/functions) and brings the agent to their door or waiting screen — counter (deals.js) or pass (`S.offers[id].pass`). Everyone passing signs on the spot (`dealResolveOne`); `FA_WAIT_H` hours unanswered counts as a pass. Test: `SCEN=./faoffer.cjs` |
| `yearcal.js` | The year's calendar (v893): `S.cal` (length, PPV keys by week, specials, Blood & Guts, tournament finals), built by `calYear()` at a new game and in `nextSeason`. `SEASON`, `PPVS`, `SPECIALS`, `RR_WEEK`, `WM_WEEK`, `MITB_WEEK`, `ALLIN_WEEK`, `BNG_WEEK` are global getters on it (never declare them again); `calTour(k)` feeds `TOURS`. A save without `S.cal` reads `CAL_CLASSIC`. All Stars' names: `AS_PPV_NAMES`. Since v895 `calYear` draws a 32-week year of two seasons: `SEASON_MID` (16) ends season one (`S.phase='over'` with `S.brk='mid'`, then `midSeason()`; `nextSeason()` sends it there). `S.season` counts years; the player's season number is `seasonNo()` (`S.sn`), the current season's weeks `seasonSpan()`, and `inSeason(x)` filters `{s,w}` records to it. `calPpvAt(w)` reads past the year's end into next year's draw; `calFirst()` is the week of the year's first PPV |
| `season.js` | Season systems, calendar flow |
| `calendar.js` | Season calendar screen |
| `wwe.js` | WWE roster, titles, PPVs, supplemental draft |
| `leaguesync.js` | Online league sync (3-way merge of every device's save, quiet league updates) and the league reveal (`lgReveal`, `online.rv`). Party night and the TV were removed in v733 |
| `online.js`, `firebase-config.js`, `ONLINE-SETUP.md` | Firebase sync + turn alerts |
| `backstage.js` | Backstage confrontations, locker room whispers |
| `morale.js`, `pitches.js` | Morale, wrestler pitches/grievances |
| `deals.js` | Contracts with strings, negotiation |
| `frontoffice.js`, `trades.js` | Tampering, injury decisions, trades |
| `gotaway.js` | The ones that got away: `w.bye[seat]` remembers how a wrestler left a GM; nightly callbacks (`S.byeHit`), the grudge price (`byeGrudge`, read by `mkt`), homecomings, the season-end recap (v825) |
| `farm.js`, `rohleague.js`, `gimmicks.js` | ROH farm, prospect tapes, gimmick prospects |
| `looks.js` | Pixel-art looks for created wrestlers (v943) and prospects (v944): `w.look={f,h}`, a face and a heel look (v970: a turn keeps the one they have on, `w.lk`, and the wrestler asks for a new one at the office door; turn anyone with `alTurn(w,side)`, never by setting `w.al`), each a short list of choices from the `OPTS` table (cosmetic only). `portrait()`/`hasPhoto()` use it when there's no photo; the editor sits in Create a wrestler and `openLook(id)` on the profile. A new option goes in `OPTS`, `recipe()` and the drawing; a brand-new row also goes in `NEW`, with its odds in `extras()`, and new choices on an older row in `OLD` stay out of `basics()`, so nobody's prospects are reshuffled; signature items and poses are added last, in `finish()`. Hairstyles sit in `HAIRS` (the editor's groups) and are drawn in `hair()`, one line each in `ST`; tall ones set `up`, how many pixels the whole figure moves down to fit; a new one goes in `newHair()` (🎲 only), and in `NOSTREAK` if it draws no streak. Facial hair works the same way: `BEARDS` and `beard()`, with `MOUTH` for a moustache that pushes the mouth down; both draw with `strandKit()`. Poses (`POSES`) with a raised arm are a line in `RAISE`, drawn by `raised()` (`flexArm()` draws a flexed arm, `hipArm()` one with its hand on the hip); hands are pixel maps in `HAND`, put down by `hand()` (a hand that comes to the head, for the salute and the ear, is `headHand()`, with that arm's place in `flexArm()`); what a hand holds is in `PROP`, drawn behind the forearm and under the hand (lean it across the forearm, never along it: `Z()` places points along the lean, and the hand is `grip` for an upright prop or `lean` for a leaning one, always the back of the hand, never fingertips; an upright handle runs down x=-13 and shows below the fist, to about y 78); hats are `HATS` and `hat()`; outfits are `GEAR` (the editor's groups), `WEARS` (built on a shirt: neckline, sleeves) or `KIN` (built on another outfit), with what makes each one itself drawn in `wear()`; a new one goes in `NEWG` (🎲 only) and `COVERED` works out which have long sleeves; patterns are in `pattern()`, emblems in `PXM` and `PXS`; faces are stamped in `face()` (`JAWS`, `BROWS`, `EBS` for eyebrows with a shape of their own); premade faces are `FACES`, set all at once through `lookPut`, which every editor's setter calls. New rows' dice go in `newer()`. Creature parts (v980) are ordinary choices listed in `BEAST`, which the dice and prospects' faces skip: add any new one there; what stands behind the shoulders also goes in `BACKS` and pieces.js `NECK_OFF`. Height (`ht`), the leaning pose (`o:lean`, drawn as crossed arms) and the second one of them (`n:twin`) are done to the finished picture, at the end of `lookDraw`. Prospects' looks (`ownLook`) are worked out, never saved: a line in `NAMED` (known wrestlers) or `ACTS` (gimmicks), else drawn from their name, with the face rolled last by `ownFace()` (v973) — add a line, with a face of its own (`x es eb ns j`; `x:grin/scowl` is face look/heel look), when you add a known name to farm.js/`ROH_RAW` or a gimmick |
| `models.js`, `bodies.webp`, `cast.js`, `cast.webp` | How every full pixel look is drawn (v984): `modelDraw(w,look)`, called by `lookDraw` (looks.js), which falls back to its own older drawing on an error. `bodies.webp` holds a 96x128 map of each build in each pose (which part a pixel is, its light, where it sits on the body); models.js colours it with the outfit from looks.js (drawn flat, `FLAT`), then adds the head, hand and prop. A new outfit, hat, hairstyle or prop is still drawn in looks.js; a loose outfit also goes in `LOOSE`/`HANG`, one whose neckline and straps are worked out on the body in `CUT` (its edges in `cutOf()`), a long hem in `LONG`, one with its own shape in `STIFF`, a new pose in `POSE`, a new expression in `face()`. Hair and beards are shaded by `combed()`, which reads looks.js's strand colours as light and dark steps (`hairKey`); a curly, braided or tied-up hairstyle also goes in its `SHINY`. Pixel pieces over photos don't use it. `cast.webp` holds the Battle for Meatopia cast ready drawn: run `python3 tools/cast-pics.py` (~30 s) after changing sbs.js looks, looks.js or models.js, or those cards draw the old picture. Look at real cards before releasing |
| `bout.js`, `bodies3d.bin` | The finish in a Battle for Meatopia reveal: a main event's two wrestlers burst out of the real main event banner (`spot`: the ring opens from it and closes back into it, and the winner drops back into their place), the winner hits a finishing move and celebrates (`boutFor`, awaited in `srPlay`; `boutReady` gets the pieces ready). Real 3D bodies, posed live: `bodies3d.bin` is one mesh in thirteen shapes (`tools/bout-mesh.py`); each wrestler has their own body, a mix of two of them and a height (`BODIES` names shape and height by character, matched on a piece of the id; `frameOf` works out the rest), used only in the ring, never on cards; `boutBody(w)` draws one standing. `fit()` adapts every move to the two bodies in it, so write a move for two athletic ones. What's worn on the back (capes, wings, the samurai's posse) is a flat board on the shoulders (`worn()`, from the kit's `worn` picture), not part of the head. The head rests on the neck joint (`seat()`, `CHINY`), with the skin between drawn by `neck()`. The bodies' proportions are set in `tools/bout-mesh.py` (`BUILD`, then `lines()` with `WAIST`): the side runs from the ribs into the outside of the thigh without pinching, thighs no wider than the hips, arms as thick as the card's; rebuild `bodies3d.bin` there. They are, dressed by `modelDraw`'s kit mode (models.js, `kitOf`): the outfit laid out flat plus the card's own head. A move is a list of timed poses in `MOVES`, five for each fan style; `finOf(w)` is a wrestler's own one (`SIG` names the ones picked by hand); `boutPlay({w,l,move:'ddt',at:2.5})` freezes a moment for checking. Box costumes (`STIFF`) are worn without the box `apart()` keeps the two from sinking into each other. After changing a move or a pose, run `python3 tools/bout-check.py` (~30 s): it measures clipping in every move; about 5% deep overall is the baseline, and the mat column stays at -0.5 or above |
| `pieces.js`, `facefit.js` | Pixel pieces over a card photo (v971): `w.px`, the choices (keys from looks.js `OPTS`) plus the player's adjustments; always read through `pxClean`. `pieceDraw` (looks.js) draws the pieces alone, `dress()` lays them over the photo (never changing it) as one cached picture, and a hookStep on `portrait` shows it. `facefit.js` holds each pack photo's face, head and shoulder position, written by `tools/face-fit.py` (macOS, ~2 min): run it after `tools/photo-pack.py`. A new hairstyle also goes in `HAIR_ON`, and in `WRAPS` (looks.js) if it comes down past the face; a mostly bare outfit in `GEAR_OFF` |
| `rebrand.js` | Fresh-start sheet (makeover, new ring name, face/heel) before a call-up or a prospect signing, ROH or AEW (v341, v944) |
| `history.js`, `hype.js`, `titlepic.js` | History book, PPV build-up, title picture |
| `squash.js`, `openchal.js`, `teamsug.js` | Squash matches, open challenges, suggested tag teams |
| `challenges.js` | Challenge scenarios |
| `scenarios.js`, `scenarios2.js`, `crises2.js` | Content packs (promo scenes, events) |
| `fx.js`, `sfx.js` | Broadcast effects, sound |
| `belts.js`, `cut.js` | Belt photos; card photos. All Stars grid cards are built in a worker (`GW_SRC`) with its own copy of the card drawing — change the card look in both places (docs/systems.md) |
| `tutorial.js` | Rookie GM orientation (see below) |
| `sw.js`, `manifest.webmanifest` | Offline/PWA |
| `desk.js` | Desktop layout, mouse and keyboard at 1100px+ (v374–v375); big screens (v551): CSS zoom on `<body>` at 1.5× a 1080p window or more, `vuFix` rewrites every vh/vw rule to divide by `--tvz`, and `pageZ()` turns `getBoundingClientRect()` screen pixels into page pixels — use it whenever a script sets a position from a rect |
| `phone.js` | Phone conventions under 1100px (v377): Go live pinned above the tabs on Book, swipe-down to close sheets, back button closes sheets / goes back a tab, bigger touch areas, minimum card text sizes |
| `draftcall.js` | "The pick is in" banner for every other GM's draft pick (v412), fed by `S.draft.ids` from `draftPick`; waits while the opening, the draft tour or any sheet is up (`draftHold` in tutorial.js), and steps aside when a sheet opens |
| `icons.js` | The game's drawn icons (v875): loaded first, it swaps every emoji on the page for a line icon (`svg.gi`, a `<use>` of a symbol in `#gisprite`) as the page changes. Keep writing emoji in the game's text; a new emoji needs a drawing in its `G` table (24×24, the tab icons' stroke), or it shows as a plain diamond, and its colour goes in `COLS` (palette names in `PAL`; `K(colour, part)` colours one part of a drawing; on a light fill, or a fill its colour doesn't stand out from, an icon keeps its text's colour). `giStrip(s)` drops emoji where an svg can't go; `giHtml(e)` gives an icon's markup |
| `sbs.js`, `sbsmode.js` | Battle for Meatopia (v975; called TKSim x SBS until v980, still `sbs` in the code), the sandbox roster (`S.sbs`, test with `sbsOn()`; solo games only). `sbs.js`: the cast (`SBS_RAW`: stats, tagline, look), titles, teams and PPV names. `sbsmode.js`: the cast screen before the draft (phase `rookies`), its editor, and the device's saved changes and own wrestlers (localStorage `tksim_sbs`). One division: everyone's `w.g` is 'M' so every belt and match is open, and a woman has `w.sx='F'` — `w.g` is the division, `sexOf(w)` is the person: use it for pronouns, drawing and the Men/Women filters. `sbsFix` moves later joiners into it (and ROH's back out). A title keeps its original slot in `t.sl`. Text that says men's, women's or division needs an `sbsOn()` version. One-word names go through `lastOf(name)` (sbs.js), never `split(' ')`: a name whose last word doesn't stand for it gets a line in `SHORT_N` |
| `city-*.webp`, `cityw-*.webp` | Battle for Meatopia's five home cities, one per style, all drawn by `tools/city-cards.py`: behind the cards (v985, 96x128 like the wrestlers) and, 400x200, behind the reveal's banners (v986: `mcCity` and the `.mcci`/`.cty` CSS in matchcard.js, desktop sizes in desk.js). The wrestler is the star: a city is a few close, flat colours, a glow and its landmark, nothing busier (the user asked for this, v987). `lookImg` (looks.js) gives the picture a `ct-<style>` class in that mode, `tcCard` then marks the card `pxc` (CSS in sbsmode.js), and `cardName` (sbs.js) keeps the name to two lines: a long name with no nickname in it can have a line in `CARD_N`. `FG_PX` (fanbase.js) holds the mode's pixel style marks. Photo cards and the other modes keep the standard card |
| `px-*.webp` | The staff as they look in Battle for Meatopia (v987): X Redditino's moods, THE COACH, Corduroy Blouse, the network's board. Drawn from looks.js choices by `tools/staff-pics.py`; `staffPic(url)` (sbs.js) swaps them in for an `<img>`, the `html.mtp` CSS in sbsmode.js for backgrounds. A new staff photo needs one here too |
| `title.js` | The title screen / main menu (v977): `#ttl`, drawn over `#app` when the game opens (not from an invite or alert link). Anything that opens a sheet on its own must wait while `titleUp()` is true |
| `brand.js` | Show looks (v977): `BRANDS` (colours, lettering), `ART` (backdrops). A saved look is an id, or a mix `'colours.lettering.backdrop'`; read it through `brPart`, check it with `brOk`. `matchcard.js` paints the posters with it |
| `style.css` | All the game's CSS (v509) |
| `promos.js` | Promo scenes (SCENES) — plain data, loaded before the main script (v509) |
| `howto.js` | The ⚙️ "How it all works" player guide: `howtoHtml()` returns it, and index.html builds `const HOWTO=howtoHtml();` where it used to be defined, so its `${…}` constants read the same (v773) |
| `traits.js` | Traits and fan-group matchups (v425); trait goals (v929): `w.tg` is the one goal a wrestler goes for (only it counts, v933), `w.trE` the fresh moment that brings them to the office door and its head start (TRAIT MOMENTS); `trRoom(b,v)`: room for a goal (players see every goal as an "ambition"): one a wrestler brings to the office (`w.tg.v`, up to `TR_VIS`) or, on top, one of the GM's own picks (`trOwnCap`: one from season 2, one more once `S.trP[brand].f` reaches `TR_AMB` fulfilled goals of either kind, v940), `TRG` the goals, `TR_TIER` how much each trait is worth (its goal's size), counted from applyMatch/applyPromo/bumpHeat/endFeud and arcFinish, handed out in `trTick` after a show; the rival picks with `trAiGoal` and books for them with `trBookFor` (the balance bot too) |
| `ace.js` | The Ace (v978): a style one top star per show can earn. `S.ace[brand]` holds their id and counts only while they're on that show (`aceOf`, `isAce` in fanbase.js), so `fgOf(w)` is `['ace']` for them and `fgWas(w)` the style underneath: use `fgWas` for what suits the wrestler, `fgOf` for matchups and crowds. +4 with everyone (`GRP_ACE`, traits.js), `ACE_FEED` to each crowd (`fbExpo`). Its ambition is `w.tg.t='ace'`; `TRAITS.ace` and `TRG.ace` are non-enumerable, so lists of traits skip it |
| `arcs.js` | Wrestler arcs: board, stops, payoffs, held stories (v426+) |
| `rivalstory.js` | The offline rival's arcs and promises (v492) |
| `rivalplan.js` | The offline rival's PPV plan on Normal and Hard (v919): `S.rvPlan` picks its matches after each PPV, builds, signs and delivers them. `DIFF_RULES` (index.html, by `AIQ`) holds every rule a difficulty changes (new games only, `S.dr`); each must be printed on the picker by `diffWords` — no hidden bonuses. How the rival plays each difficulty: `AIQ`, `AI_STORY`, `RV`, `PLAN` |
| `xrfeed.js` | X Redditino's timeline after the reveal (v505) |
| `era90.js` | All Stars' 80s/90s skin (`html.as90`), Fax Hotlineo (`XR90`). Card backgrounds always use `var(--cardbg)`, never `url(card-bg.jpg)`. Details: docs/systems.md |
| `quarters.js` | Quarter-hour ratings — the reveal's scoreboard (v462) |
| `ppvtheme.js` | Each PPV's own reveal stage (v506) |
| `budget.js` | The budget: only buy what's in the bank, network advances (v501) |
| `profile.js` | The wrestler profile sheet (v422) |
| `friends.js` | Backstage friend groups (v361) |
| `prove.js` | "Prove them wrong" for undrafted signings (v365) |
| `opps.js` | Opportunities booked on TV from the office door (v454) |
| `draftcrowd.js` | Crowd tallies and crowd-aware picks in the draft (v443) |
| `feuddir.js` | Feud directions: a blood feud needs a direction, each with one ending (feud match or outcome); `fdCap`, `fdLock`, `fdSettle`. Details: docs/systems.md |
| `props.js`, `props/` | Arc props on the wrestler card (v889): `DUR` (on while an arc runs, from a stop) and `PAY` (saved in `w.gear` at the payoff), slots and positions in `PROPS`, `propsPay` from arcFinish, the fly-off / drop-on in arccel.js; buying an arc that brings props from the start pops the card up (`propsPop`, a hookStep on `arcStart`); any other prop new to a card drops on the first time that card is really on screen (`propsWatch`, seen-state per screen, not saved). Pictures are Fluent Emoji (MIT, `props/LICENSE-fluent-emoji.txt`) plus drawn ones |
| `camp.js`, `corduroy.webp` | Training camp, the first-time player's 4 weeks to the year's first PPV (a plain one; `calFirst()` in yearcal.js, which also ends firstnight.js's Road to the first PPV). When you change a system a camp checklist line or stop describes, update it too and run `python3 tools/check-camp.py` (~2 min; GitHub also runs it on every push). Details: docs/systems.md |

## Checks to run (how to use each: docs/checks.md — read its section before running one)
| When | Run | Must say |
|---|---|---|
| Cleanup that shouldn't change play (moving code, hookStep conversions, dead code/CSS) | `python3 tools/check-same.py <older-commit>` (+ `tools/check-screens.py` for CSS or screen code) | "Same game ✓" / "Same screens ✓" |
| Any change to ratings, fans, money, popularity, stamina, the card or Suggest the rest | `python3 tools/balance-sweep.py --compare <older-commit>` | compare with the current baseline in its docstring (v937). It prints a short table; only a change marked * is bigger than luck. Go to more `--games` when one you care about isn't marked (win rates are the noisiest) |
| League sync, leaguesync.js, or anything that redraws or opens a sheet on its own; a new per-GM object | `node tools/league/league-sim.cjs`, `GMS=4 SCEN=./audit.cjs` | "LEAGUE SIM PASSED ✓" on the last line; a new per-GM object needs `remapKeys`, or `PRIV` *and* `liftPriv` |
| The season end, the offseason redraft, or anything a new season resets | `GMS=4 SCEN=./redraft.cjs node tools/league/league-sim.cjs` (+ check-same, which plays 50 weeks) | "LEAGUE SIM PASSED ✓" |
| Adding or changing an office-door situation, pitch or agent call | `python3 tools/check-choices.py` (`--pitches`, `--agents`, `--visitors` for the rest of the line) | "0 flagged … ✓" |
| Adding or changing a network mandate (season.js `MANDS`) | `python3 tools/check-mandates.py` | no NEVER, 0 errors; any UNCERTAIN is a mandate that leans on luck |
| Trait goals or what a trait does (traits.js, `TRAITS`) | `python3 tools/trait-chase.py` (~90 s) | "Trait goals check passed ✓" (every goal can be finished; bronze < silver < gold) |
| Arcs (arcs.js) | `python3 tools/arc-sweep.py`, `AGED=1 python3 tools/arc-sweep.py` | "Arc check passed ✓" |
| The draft or the redraft | `python3 tools/draft-sweep.py` | compare with the docstring baseline (each season's win rate is ±.2) |

Run only the checks your change's row calls for; anything else is GitHub's job. GitHub runs check-boot, check-tutorial and check-camp on every push to main, so locally run check-boot always, check-tutorial only when you changed `tutorial.js` or a stop's screen, and check-camp only when you changed `camp.js` or a system a camp line describes. Don't print whole check outputs: grep or tail for the summary lines. If a league sim or other check fails on something your change doesn't touch, run it once on the commit before yours; if it fails there too it's pre-existing — add it to "Known failures" in docs/checks.md and move on rather than debugging it (unless that's the task).

## Keep the tutorial current (required for every gameplay change)
The Rookie GM orientation lives in `tutorial.js`. When you change, add or remove a game system:
The tour is written for someone who has never seen the game, its history or its design — read "WRITING A STOP" at the top of `tutorial.js` first. In short: teach only what the player does to win and why it pays; describe the game as it is, never what it lacks, used to do or was changed from; no design rationale or reassurance lines.
1. Find the stops whose `sys` tags cover that system and **rewrite** them from scratch for a first-time player (and `sel` if the screen changed) — never append the change to the old text. Add a new stop only if a new system is essential to winning.
2. Pull numbers from the game with `tv()` (e.g. `cardMatches`, `SEASON`, `PPVS`, `FAT_OK`, `UPKEEP_AT`, `FTIER`) instead of typing them.
3. If returning players should see the change, bump `TUT_REV` and set that stop's `since` to the new value — they get a short "What's new" replay of just those stops.
4. Update the matching paragraph in `HOWTO` (howto.js) and the README's player guide, by the same rules: describe the game as it is, with no version tags, "no longer", "there's no…" or design rationale. Version history belongs only in the README's changelog entries.
5. Keep every stop under `TUT_WORDS` words (it's a card on a phone) — the full detail goes in `HOWTO`.
6. Run `python3 tools/check-tutorial.py` (needs `pip install playwright`; set `CHROME_PATH` if Playwright's own Chromium isn't installed). It plays every stop and tip headlessly, checks word counts, flags patch-note/design-note phrasing (`TUT_BANNED`), the "What's new" replay for stops at the current `TUT_REV` and the results tip after a real show, and must pass. Run it locally when you changed `tutorial.js` or a screen a stop points at; otherwise GitHub's run on the push covers it.
