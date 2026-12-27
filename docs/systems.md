# TKSim — system notes

The full notes behind CLAUDE.md's file table, for files whose row there is a summary.

### `fanbase.js`
Fan groups (v397+) and the fan engine (v399): `FG_RAW` group per wrestler id, `fgOf`/`fgTag`; `S.fb[b]` groups (S.fans stays their sum via `fbSync`), `fbCalc`/`fbApply` per show (called from airPair), Crowd read (`fbCrowdCard`, replaces Show flow), The fans + X Redditino (`fbResultsCard`, in fanview.js since v1121), undiscovered leans `S.fgx`, reinvention at the office door; v402 `fbAiTune` (offline rival swaps stipulations for its hungriest crowds, wraps autoBook) and `fbBar` (standings bars)

### `belts.js`, `cut.js`
Belt photos; card photos (cut-outs from Copy Subject set on the backdrop and kept for the All Stars grid — the on-device cut-out tool was removed in v563). **v612:** All Stars grid cards are built in a background worker (`GW_SRC` in cut.js), which carries its own copy of `unpackCut` + `composeC`/`backdrop` — change the card look in both places; phones without OffscreenCanvas use the main-thread copy

### `era90.js`
All Stars' 80s/90s skin (v560): `html.as90` swaps `--cardbg` to the laser grid (`card-bg-80s.jpg`) and the board images (`netboard90*`, `netexecs90*`); `XR90` = Fax Hotlineo's 1-900 hotline calls, read by xrfeed.js through `xrSk()`. Photos: cut.js keeps each wrestler's cut-out (`IMG['cut:'+id]`) and rebuilds the card on the laser grid while `html.as90` is on. Card backgrounds everywhere use `var(--cardbg)`, never `url(card-bg.jpg)`

### `feuddir.js`
Feud directions (v759): a feud reaches blood feud (🔥75) only with a direction — `FD_DIRS` (what they're fighting over) each ending in a feud match (`FD_STIPS`, added to STIPS with `fd:1`, bookable only for that pair via `fdStipOk`) with its own blowoff line per winner (`wa`/`wb`, read by `fdLast`; a write-in gets "gets the last word"). Only write-ins can end in an outcome (turn / written off / title). Heat caps at `FD_CAP` (`fdCap` in bumpHeat/applyEv); `fdLock` in applyMatch's feud loop blocks every other blow-off; `fdSettle` ends it. A write-in can end in a match the GM names: its own STIPS entry `fdx_<pair>` (`d.sn`, price `FD_OWN_C`), re-made from `S.fs` by `fdReg` on render/airPair/feudInit. The Unleash the Blood Feud boxes (Home, Your feuds) and card clash (`fdUnleash`); the storyline plays in the reveal (`fdEvHtml` via matchcard.js `mcNote`). The ending stays secret from other GMs

### `camp.js`, `corduroy.webp`
Training camp (v755): the first-time player's 4 weeks to the Royal Rumble, framed as Corduroy Blouse (executive assistant, portrait `corduroy.webp`) pulling you out of the stands after The Boss's (the late GM, never named) steamroller incident. Weekly checklist `CAMP_WK` → `CAMP_T` (live/post checks), lessons `PLAN` (Corduroy's `CAMP_S` stops + THE COACH's `TUT_STEPS` by id, played in the tutorial overlay as track `camp`), report cards, graduation, `campCareer()` starts a Normal game at the draft. Scenes use `storyScene()` (tutorial.js). When you change a system a checklist line or stop describes, update it too, and run `python3 tools/check-camp.py` (~2 min)
