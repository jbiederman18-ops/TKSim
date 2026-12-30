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
    'tutorial.js': ('tutorial',),
    'camp.js': ('camp',),
}
# index.html owns many unrelated systems. Select all feature checks as candidates,
# then require explicit review rather than guessing from a filename.
BROAD = ('arcs', 'arcs-aged', 'mandates', 'choices', 'pitches', 'agents', 'visitors',
         'trait-chase', 'trait-worth', 'star-push', 'deal-odds', 'draft',
         'league-redraft', 'league-midseason', 'league-faoffer', 'league-traitgoals')
TOOL_CHECKS = {
    'check-boot.py': ('boot',), 'check-tutorial.py': ('tutorial',),
    'check-camp.py': ('camp',), 'check-same.py': ('same',), 'check-screens.py': ('screens',),
    'balance-sweep.py': ('balance',), 'balance-sim.js': ('balance', 'same', 'draft', 'star-push', 'mandates'),
    'draft-sweep.py': ('draft',), 'check-mandates.py': ('mandates',),
    'arc-sweep.py': ('arcs', 'arcs-aged'), 'arc-sweep.js': ('arcs', 'arcs-aged'),
    'trait-chase.py': ('trait-chase',), 'trait-chase.js': ('trait-chase',),
    'trait-worth.py': ('trait-worth',), 'trait-worth.js': ('trait-worth',),
    'star-push.py': ('star-push',), 'deal-odds.py': ('deal-odds',), 'deal-odds.js': ('deal-odds',),
    'check-choices.py': ('choices', 'pitches', 'agents', 'visitors'),
    'oldbuild.py': ('same', 'screens', 'balance'),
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
    (r"\b(?:MANDS|mandHow|mandAccept)\b", ("mandates",)),
    (r"\b(?:askSal|signCost|CON_LENS)\b", ("deal-odds", "agents", "league-faoffer")),
    (r"\b(?:TRAITS|TR_TIER|traitGoal)\b", ("trait-chase", "trait-worth", "league-traitgoals")),
    (r"\b(?:CRISES|crisisAnswer)\b", ("choices",)),
    (r"\b(?:remapKeys|liftPriv|mpAdvance|mpViewSig|lgRvSet)\b", ("league", "league-audit")),
    (r"\b(?:draftPick|draftChoice|finishDraft|simDraft)\b", ("draft", "league-redraft", "league-draft")),
    (r"\b(?:endWeek|SEASON_MID|redraft)\b", ("same", "league-redraft", "league-midseason")),
    (r"\b(?:arcAskPicks|ARCS|arcPayoff)\b", ("arcs", "arcs-aged")),
)


def changed_symbols(baseline):
    # Only changed runtime JS/HTML/CSS lines, with no unchanged context or file headers.
    diff = subprocess.check_output(
        ['git', 'diff', '--no-renames', '--unified=0', baseline or 'HEAD', '--', '*.js', '*.html', '*.css'],
        cwd=ROOT, text=True, errors='replace')
    return '\n'.join(l[1:] for l in diff.splitlines() if l.startswith(('+', '-')) and not l.startswith(('+++', '---')))


def symbol_recommendations(changed):
    return sorted({check for pattern, checks in SYMBOL_CHECKS if re.search(pattern, changed) for check in checks})


def recommend(paths, intent):
    checks, notes = set(), []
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
            elif p.name not in TOOL_CHECKS and p.name not in ('check-batch.py', 'check_plan.py', 'test-check-tools.py'):
                notes.append(f'Review tooling dependencies: {path}')
            continue
        if path.startswith('.github/'):
            checks.add('tooling')
            notes.append(f'Review CI coverage: {path}')
            continue
        checks.add('boot')
        if p.suffix in ('.js', '.html', '.css'):
            checks.update(('tutorial', 'camp', 'league', 'league-audit'))
            if intent == 'refactor':
                checks.update(('same', 'screens'))
            elif intent == 'gameplay' and p.suffix != '.css':
                checks.add('balance')
            if intent != 'visual':
                checks.update(FEATURES.get(path, ()))
                if path == 'index.html' or (p.suffix == '.js' and path not in FEATURES):
                    notes.append(f'Review affected systems and add their checks: {path}')
                    if path == 'index.html':
                        notes.append('index.html candidates: ' + ', '.join(BROAD))
            else:
                notes.append(f'Confirm visual-only (no logic or state change): {path}')
        elif p.suffix not in ('.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.webmanifest', '.woff', '.woff2', '.mp3', '.wav'):
            notes.append(f'Review runtime/release dependencies: {path}')
    return sorted(checks), notes
