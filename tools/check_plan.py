"""Conservative check recommendations. Path selection is additive, not a proof of coverage."""
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# Feature-specific checks; broad gameplay and visual rules are applied separately.
FEATURES = {
    'arcs.js': ('arcs', 'arcs-aged'),
    'arccel.js': ('arcs', 'arcs-aged'),
    'road.js': ('arcs', 'arcs-aged', 'mandates'),
    'traits.js': ('trait-chase', 'trait-worth', 'league-traitgoals'),
    'starraise.js': ('star-push',),
    'deals.js': ('deal-odds', 'agents', 'league-faoffer'),
    'faanswer.js': ('deal-odds', 'agents', 'league-faoffer'),
    'season.js': ('mandates', 'same', 'league-redraft', 'league-midseason'),
    'yearcal.js': ('mandates', 'same', 'league-redraft', 'league-midseason'),
    'calendar.js': ('mandates', 'same', 'league-redraft', 'league-midseason'),
    'redraft.js': ('draft', 'same', 'league-redraft'),
    'draftcall.js': ('draft', 'league-draft', 'league-redraft', 'same'),
    'draftcrowd.js': ('draft', 'league-draft', 'league-redraft', 'same'),
    'leaguesync.js': ('league', 'league-audit', 'league-disturb', 'league-reload'),
    'online.js': ('league', 'league-audit'),
    'scenarios.js': ('choices',),
    'scenarios2.js': ('choices',),
    'crises2.js': ('choices',),
    'pitches.js': ('pitches',),
    'morale.js': ('choices', 'pitches'),
    'frontoffice.js': ('choices', 'pitches', 'agents', 'visitors'),
    'inbox.js': ('choices', 'pitches', 'agents', 'visitors'),
    'trades.js': ('visitors',),
    'friends.js': ('visitors',),
    'teamsug.js': ('visitors',),
    'openchal.js': ('visitors',),
    'farm.js': ('visitors',),
    'rohleague.js': ('visitors',),
    'opps.js': ('choices',),
    'tutorial.js': ('tutorial',),
    'camp.js': ('camp',),
    'packsync.js': ('photos',),
    'title.js': ('photos',),
}
# Photo and menu files: they can't change ratings, money or what a league sends, so no balance or league checks. title.js also
# opens and joins leagues: SYMBOL_CHECKS adds the league checks back when the changed lines name one of those functions.
PHOTO_ONLY = ('packsync.js', 'title.js')
# Checks that measure something a person has to judge, so the batch can't run them.
BY_HAND = {f: 'python3 tools/bout-check.py (changed moves or poses)' for f in ('bout.js', 'boutspec.js', 'boutteam.js')}
# Release stamps and text the boot check already covers.
QUIET = ('sw.js', 'howto.js')
# GitHub runs these two on every push that touches the game (docs/checks.md): run them here only for what they test.
CI_NOTE = ('GitHub runs tutorial and camp on the push. Leave them out here unless this change is theirs: add tutorial if a screen a tour stop points at changed, '
           'or camp if a system a camp line describes changed.')
# index.html owns many unrelated systems. Select all feature checks as candidates,
# then require explicit review rather than guessing from a filename.
BROAD = ('arcs', 'arcs-aged', 'mandates', 'choices', 'pitches', 'agents', 'visitors',
         'trait-chase', 'trait-worth', 'star-push', 'deal-odds', 'draft',
         'league-redraft', 'league-midseason', 'league-faoffer', 'league-traitgoals')
TOOL_CHECKS = {
    'check-boot.py': ('boot',), 'check-tutorial.py': ('tutorial',),
    'check-camp.py': ('camp',), 'check-photos.py': ('photos',), 'check-same.py': ('same',), 'check-screens.py': ('screens',),
    'balance-sweep.py': ('balance',), 'balance-sim.js': ('balance', 'same', 'draft', 'star-push', 'mandates'),
    'draft-sweep.py': ('draft',), 'check-mandates.py': ('mandates',),
    'arc-sweep.py': ('arcs', 'arcs-aged'), 'arc-sweep.js': ('arcs', 'arcs-aged'),
    'trait-chase.py': ('trait-chase',), 'trait-chase.js': ('trait-chase',),
    'trait-worth.py': ('trait-worth',), 'trait-worth.js': ('trait-worth',),
    'star-push.py': ('star-push',), 'deal-odds.py': ('deal-odds',), 'deal-odds.js': ('deal-odds',),
    'check-choices.py': ('choices', 'pitches', 'agents', 'visitors'),
    'oldbuild.py': ('same', 'screens', 'balance'),
    'browser.py': ('boot', 'same', 'choices'),
    'baseline_cache.py': ('same',),
}


def changed_paths(baseline):
    def git(*args):
        return subprocess.check_output(['git', *args], cwd=ROOT).decode('utf-8', errors='surrogateescape').split('\0')
    return sorted(set(filter(None, git('diff', '--no-renames', '--name-only', '-z', baseline or 'HEAD', '--')
                         + git('ls-files', '--others', '--exclude-standard', '-z'))))


# Supplement paths with known shared engine symbols in changed lines. This intentionally
# over-selects; renamed functions or indirect effects still require manual review.
SYMBOL_CHECKS = (
    (r"\b(?:loadImg|saveImg|saveImgNow|idb|idbAll|idbWrite|PSAVED|IMGREADY)\b", ("photos",)),
    (r"\b(?:MANDS|mandHow|mandAccept)\b", ("mandates",)),
    (r"\b(?:askSal|signCost|CON_LENS)\b", ("deal-odds", "agents", "league-faoffer")),
    (r"\b(?:TRAITS|TR_TIER|trGoalSet|trAiGoal|trBookFor)\b", ("trait-chase", "trait-worth", "league-traitgoals")),
    (r"\b(?:CRISES|crisisCtx)\b", ("choices",)),
    (r"\b(?:PITCHES|pitchChoices|pitchChoose)\b", ("pitches",)),
    (r"\b(?:remapKeys|liftPriv|mpAdvance|mpViewSig|lgRvSet)\b", ("league", "league-audit")),
    (r"\b(?:mpOpen|mpJoin|mpJoinForm|mpHostForm|mpGames|mpFetch|mpSolo)\b", ("league", "league-audit")),
    (r"\b(?:draftPick|draftChoice|finishDraft|simDraft)\b", ("draft", "league-redraft", "league-draft")),
    (r"\b(?:endWeek|SEASON_MID|redraft)\b", ("same", "league-redraft", "league-midseason")),
    (r"\b(?:arcAskPicks|ARCS|arcOffer|arcFill)\b", ("arcs", "arcs-aged")),
)


def changed_symbols(baseline):
    # Only changed runtime JS/HTML/CSS lines, with no unchanged context or file headers.
    diff = subprocess.check_output(
        ['git', 'diff', '--no-renames', '--unified=0', baseline or 'HEAD', '--', '*.js', '*.html', '*.css'],
        cwd=ROOT, text=True, errors='replace')
    return '\n'.join(l[1:] for l in diff.splitlines() if l.startswith(('+', '-')) and not l.startswith(('+++', '---')))


def stamp_only(path, baseline):
    """index.html changed nothing but its version number: a release stamp, not a change to the systems it owns."""
    diff = subprocess.check_output(['git', 'diff', '--unified=0', baseline or 'HEAD', '--', path], cwd=ROOT, text=True, errors='replace')
    lines = [l[1:].strip() for l in diff.splitlines() if l[:1] in '+-' and l[:3] not in ('+++', '---')]
    return bool(lines) and all(re.fullmatch(r"const APP_VERSION='v\d+';?", l) for l in lines)


def symbol_recommendations(changed):
    return sorted({check for pattern, checks in SYMBOL_CHECKS if re.search(pattern, changed) for check in checks})


def recommend(paths, intent, stamped=()):
    """stamped: files whose only change is the version number."""
    checks, notes, unowned, visual, code = set(), [], [], [], False
    if not paths:
        return [], ['No changed files; select checks manually for previously committed work.']
    for path in paths:
        p = Path(path)
        if path.startswith('docs/') or p.suffix == '.md' or path.startswith('.codex/'):
            continue
        if path.startswith('tools/'):
            checks.add('tooling')
            checks.update(TOOL_CHECKS.get(p.name, ()))
            if path.startswith('tools/league/'):
                checks.update(('league', 'league-audit'))
                notes.append(f'Review scenario-specific league checks: {path}')
            elif p.name not in TOOL_CHECKS and p.name not in ('check-batch.py', 'check_plan.py', 'test-check-tools.py', 'release.py'):
                notes.append(f'Review tooling dependencies: {path}')
            continue
        if path.startswith('.github/'):
            checks.add('tooling')
            notes.append(f'Review CI coverage: {path}')
            continue
        checks.add('boot')
        if p.suffix in ('.js', '.html', '.css'):
            if path in QUIET or path in stamped:
                continue
            code = True
            # style alone can't change what a league sends or when it redraws
            if p.suffix != '.css' and path not in PHOTO_ONLY:
                checks.update(('league', 'league-audit'))
            if path in BY_HAND:
                notes.append(f'Run by hand: {BY_HAND[path]}')
            if intent == 'refactor':
                checks.update(('same', 'screens'))
            elif intent == 'gameplay' and p.suffix != '.css' and path not in PHOTO_ONLY:
                checks.add('balance')
            if intent != 'visual':
                checks.update(FEATURES.get(path, ()))
                if path == 'index.html' or (p.suffix == '.js' and path not in FEATURES):
                    unowned.append(path)
                    if path == 'index.html':
                        notes.append('index.html candidates: ' + ', '.join(BROAD))
            else:
                visual.append(path)
        elif p.suffix not in ('.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.webmanifest', '.woff', '.woff2', '.mp3', '.wav'):
            notes.append(f'Review runtime/release dependencies: {path}')
    if unowned:
        notes.append('Review affected systems and add their checks: ' + ', '.join(unowned))
    if visual:
        notes.append('Confirm visual-only (no logic or state change): ' + ', '.join(visual))
    if code and not {'tutorial', 'camp'} <= checks:
        notes.append(CI_NOTE)
    return sorted(checks), notes
