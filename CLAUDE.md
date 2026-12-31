# TKSim — shared project instructions (Claude Code and Codex)

- This is the shared source of truth for Claude Code and Codex. Read this short guide in full before editing, then read the linked rules applicable to the task. Keep it current whenever a change alters gameplay, architecture, the approved design, or development/check procedures; update stale sections in place, including the linked rule documents and system reference where applicable, not as a running changelog. Preserve the user's established choices and safety rules unless they explicitly approve a change. Note any edits here in the implementation summary. `AGENTS.md` is only the Codex entry point; do not duplicate the project guide there.
- Push updates straight to `main` (no pull requests).
- Every game release: commit the work without touching the version, writing `vNEXT` wherever its number belongs (README, docs, comments), then run `python3 tools/release.py`. It merges main, takes the next free number, sets `VERSION` in `sw.js` and `APP_VERSION` in `index.html` to match, runs the boot check and pushes to `main`. Never pick or renumber a version by hand: parallel sessions collide. If it stops on a merge conflict, resolve it, commit the merge, rerun the checks it affects and run it again.
- Add any new game runtime files/assets to `FILES` in `sw.js`. Documentation-only and development-tool-only edits are not game releases and should not invalidate players' offline caches: commit and push those with plain git. `python3 tools/check-boot.py` checks the version and `FILES`, then on a phone, a desktop and the All Stars and SBS rosters boots the game, airs the first show and reloads the save (GitHub runs it on relevant pushes).
- Never commit screenshots or mockups to the repo root — check-boot fails on any root image nothing uses.

## Read the code cheaply (important — this repo is big)
`index.html` is ~630 KB. Never read it whole.
- Fonts live in `fonts/` (v290), the shared CSS in `style.css` and the promo scenes (SCENES) in `promos.js` (v509), and the ⚙️ player guide (`HOWTO`) in `howto.js` (v773) — never inline them back into index.html. Some feature files inject their own scoped CSS (e.g. `cards.js`, `arcs.js`); check those as well when changing a feature's appearance.
- `.ignore` keeps `build/`, `firebase-sdk.js` and `vendor/` out of Grep (multi-MB single lines); search them only by explicit path.
- The shared photo pack lives in Firebase Storage (`pack/` in the bucket, public read via `firebase/storage.rules`), never in the repo (v775). `tools/photo-pack.py` writes it to `build/pack/` (gitignored) as WebP with a small version of each photo first (vNEXT); `packsync.js` downloads it with `packUrl()`. Leave the first JPEG pack (`index.json`, `p-*.json`) in the bucket: browsers without WebP still use it.
- Keep the main menu usable while its hand waits for local photos. If a non-Meatopia game or a fresh install lacks enough art for the hand, give the shared pack 12 seconds before dealing the fallback. The download carries on, and photos replace the fallback when they arrive.
- Find code with Grep first (function name, a UI string, or a section marker below), then Read only that line range (`offset`/`limit`, ~50–150 lines). Batch independent searches and reads. Cap each excerpt and keep the combined output of each code-reading batch under 12,000 characters. Narrow the query or read the next relevant section when more context is needed.
- Section markers look like `/* ===================== NAME`. Grep `/\* =====` to get current line numbers — the ranges below drift as code changes.
- Most newer systems live in their own `.js` file. Check the [system reference](docs/system-reference.md) before touching `index.html`.
- Limit broad searches by both match count and line length. Use file names or line numbers to locate code, then read the relevant excerpt. With ripgrep, `-l`, `-m` and `--max-columns` help bound the output.
- `README.md` (~415 KB) is player-facing docs. Don't read it for context; Grep for the paragraph you need to update.
- Skip entirely: `firebase-sdk.js` (bundled SDK), `vendor/`, `tools/icon*.svg`, `photos/`, `sfx/`, root `.png` files.
- Big content files (`promos.js`, `scenarios*.js`, `gimmicks.js`) are mostly written lines. Grep for the specific scene or key; don't read them to learn the engine.
- Keep related work together. When starting a separate change or resuming verification of an already implemented patch in a long thread, use a fresh thread when practical. Carry over the commit or changed files, approved behavior, checks already run, and remaining work.
- Do follow-ups to a Claude Code session within the hour. After an hour idle its cache has expired and the next message pays to re-send the whole conversation, so start a fresh session with the same carry-over. If the user returns to a long session after an hour or more with new work, say so in one line, then do what they asked.
- `.claude/settings.json` (the only tracked file in `.claude/`) makes Claude Code compact its history at about 200,000 tokens instead of running on toward 1M.
- TKSim's project-local `.codex/config.toml` caps individual tool results stored in Codex history at 5,000 tokens and triggers automatic history compaction at 80,000 tokens. These limits apply when Codex loads the trusted project's configuration.

## Read the relevant rules before work
- [Design](docs/design.md): every player-facing visual or layout change.
- [Architecture and index map](docs/architecture.md): locating code in index.html; read the hookStep rules before extending any existing global function. Always use hookStep rather than hand-wrapping unless the documented exception applies.
- [Gameplay rules](docs/gameplay-rules.md): every gameplay change, including booking, league state, warnings, economy and UI that expresses game rules.
- [System reference](docs/system-reference.md): find the owning files or symbols and read all affected entries before modifying code.
- [Tutorial rules](docs/tutorial-rules.md): every gameplay change; keep orientation, HOWTO and README player guide current.
- [Checks](docs/checks.md): use the check selection table and batch procedure for verification; read a tool's section only when its check fails or you're changing what it tests. Run the full boot check locally for every game change and preserve every required check. Use the automatic plan as a starting point, never as a substitute for cross-system judgment. For a tooling-only or documentation-only change, verify the tooling or docs without bumping the game version.

Before committing, review the branch, staged and unstaged diff, scope and whitespace. Report checks, warnings, any unavailable verification, and project guide changes. Push updates straight to main per the release rules above.
