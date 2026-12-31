"""Fast regression tests for the check planner, summaries and baseline cache."""
import ast
import importlib.util
from pathlib import Path
import re
import tempfile
import unittest
from unittest.mock import patch
from types import SimpleNamespace

from check_plan import BY_HAND, FEATURES, QUIET, SYMBOL_CHECKS, recommend, symbol_recommendations
import baseline_cache

spec = importlib.util.spec_from_file_location('check_batch', Path(__file__).with_name('check-batch.py'))
batch = importlib.util.module_from_spec(spec)
spec.loader.exec_module(batch)


class CheckTools(unittest.TestCase):
    def test_checks_stay_offline(self):
        # a page with the internet signs in to the live Firebase project
        tools = Path(__file__).parent
        names = {a[0] for a in batch.PYTHON_CHECKS.values()} | {'bout-check.py'}
        for name in sorted(names - {'test-check-tools.py', 'star-push.py'}):
            code = (tools / name).read_text(encoding='utf8')
            self.assertIn('chromium.launch(**browser.options())', code, name)
            imported = {x.name for n in ast.parse(code).body if isinstance(n, ast.Import) for x in n.names}
            self.assertIn('browser', imported, name)
        self.assertIn('--host-resolver-rules', (tools / 'league' / 'league-sim.cjs').read_text(encoding='utf8'))

    def test_docs(self):
        self.assertEqual(recommend(['docs/checks.md', 'CLAUDE.md'], 'visual'), ([], []))

    def test_arc_gameplay(self):
        checks, _ = recommend(['arcs.js'], 'gameplay')
        self.assertTrue({'boot', 'arcs', 'arcs-aged', 'balance', 'league-audit'} <= set(checks))

    def test_ci_covers_tutorial_and_camp(self):
        checks, notes = recommend(['arcs.js'], 'gameplay')
        self.assertFalse({'tutorial', 'camp'} & set(checks))
        self.assertTrue(any('tutorial and camp' in n for n in notes))
        self.assertIn('tutorial', recommend(['tutorial.js'], 'gameplay')[0])
        self.assertIn('camp', recommend(['camp.js'], 'gameplay')[0])

    def test_release_stamp(self):
        # a version bump alone doesn't pull in everything index.html owns; a real index.html change does
        checks, notes = recommend(['cards.js', 'index.html', 'sw.js'], 'visual', ['index.html'])
        self.assertIn('boot', checks)
        self.assertFalse(any('index.html' in n for n in notes))
        self.assertTrue(any('index.html' in n for n in recommend(['index.html'], 'gameplay')[1]))

    def test_symbols_exist(self):
        # a renamed function would silently stop its checks being suggested
        root = Path(__file__).resolve().parents[1]
        src = ' '.join(p.read_text(encoding='utf8') for p in [root / 'index.html', *root.glob('*.js')] if p.name != 'firebase-sdk.js')
        words = set(re.findall(r'\w+', src))
        for pattern, _ in SYMBOL_CHECKS:
            for name in re.findall(r'\w{4,}', pattern.replace(r'\b', ' ')):
                self.assertIn(name, words)
        for name in (*FEATURES, *BY_HAND, *QUIET):
            self.assertTrue((root / name).exists(), name)

    def test_refactor(self):
        checks, _ = recommend(['style.css'], 'refactor')
        self.assertTrue({'boot', 'same', 'screens'} <= set(checks))

    def test_ambiguous(self):
        for name in ('index.html', 'unknown.js'):
            checks, notes = recommend([name], 'gameplay')
            self.assertTrue(notes)
            self.assertIn('balance', checks)

    def test_additive(self):
        checks, _ = recommend(['arcs.js', 'traits.js', 'redraft.js'], 'gameplay')
        self.assertTrue({'arcs', 'arcs-aged', 'trait-chase', 'trait-worth', 'draft', 'same', 'league-redraft'} <= set(checks))

    def test_shared_symbols(self):
        self.assertTrue({'mandates', 'deal-odds', 'league-audit'} <= set(symbol_recommendations('MANDS askSal remapKeys')))
        self.assertEqual(symbol_recommendations('something_lookalike_MANDS'), [])

    def test_boot_partial(self):
        argv, _ = batch.command('boot-desktop', None)
        self.assertEqual(argv[-2:], ['--stage', 'desktop'])
        argv, _ = batch.command('boot', None)
        self.assertNotIn('--stage', argv)
        self.assertNotIn('--static', argv)

    def test_cache_opt_in(self):
        self.assertNotIn('--cache-baseline', batch.command('same', 'HEAD')[0])
        self.assertIn('--cache-baseline', batch.command('same', 'HEAD', True)[0])

    def test_mandate_warning(self):
        r = batch.summarize('mandates', 0, ['x ⚑ UNCERTAIN', 'never offered, so not tested: y', '2 mandates, 1 flagged.'])
        self.assertEqual(r['verdict'], 'PASS WITH NOTES')
        self.assertEqual(len(r['warnings']), 2)

    def test_trait_warning(self):
        r = batch.summarize('trait-chase', 0, ['  note: uncertain goal', 'Trait goals check passed ✓'])
        self.assertEqual(r['verdict'], 'PASS WITH NOTES')

    def test_balance(self):
        r = batch.summarize('balance', 0, ['HARD (20 games each)', '  fans  50 ±2  10 ±2  -40*', '  money  20 ±3  21 ±3  +1 ',
                                         'games that never finished a season (left out): 2', 'errors: 0'])
        self.assertEqual(r['verdict'], 'REVIEW TABLE')
        self.assertIn('HARD', r['detail'])
        self.assertIn('money', r['detail'])  # every row has to be read, so every row is printed
        self.assertIn('1 changes marked *', r['detail'])
        self.assertTrue(r['warnings'])

    def test_draft_error(self):
        self.assertTrue(batch.summarize('draft', 0, ['errors: 2'])['failed'])

    def arc(self, name, missing):
        return batch.summarize(name, 0, ["arc inventory: ['a', 'b']", f'never tested: {missing!r}', 'Arc check passed ✓'])

    def test_arc_coverage(self):
        self.assertFalse(batch.combined_arc_coverage([self.arc('arcs', ['a']), self.arc('arcs-aged', ['b'])])['failed'])
        self.assertTrue(batch.combined_arc_coverage([self.arc('arcs', ['a']), self.arc('arcs-aged', ['a'])])['failed'])
        self.assertTrue(batch.summarize('arcs', 0, ['Arc check passed ✓'])['failed'])
        self.assertIsNone(batch.combined_arc_coverage([self.arc('arcs', ['a'])]))

    def test_cache_key_changes(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            tools = root / 'tools'
            tools.mkdir()
            for name in ('check-same.py', 'baseline_cache.py', 'balance-sim.js', 'oldbuild.py', 'browser.py'):
                (tools / name).write_text(name)
            exe = root / 'chrome'
            exe.write_text('browser')
            browser = SimpleNamespace(executable_path=str(exe))
            with patch.dict('os.environ', {}, clear=True), patch('baseline_cache.subprocess.check_output', return_value=b'Chrome 1'), patch('baseline_cache.importlib.metadata.version', return_value='1'), patch('baseline_cache.platform.platform', return_value='test-platform'):
                key = baseline_cache.cache_key(root, 'commit1', browser, [7, 50])
                self.assertEqual(key, baseline_cache.cache_key(root, 'commit1', browser, [7, 50]))
                self.assertNotEqual(key, baseline_cache.cache_key(root, 'commit2', browser, [7, 50]))
                self.assertNotEqual(key, baseline_cache.cache_key(root, 'commit1', browser, [7, 51]))
                (tools / 'balance-sim.js').write_text('changed')
                self.assertNotEqual(key, baseline_cache.cache_key(root, 'commit1', browser, [7, 50]))

    def test_cache_storage(self):
        with tempfile.TemporaryDirectory() as folder:
            digest = 'a' * 32
            self.assertIsNone(baseline_cache.load(folder, 'one'))
            baseline_cache.save(folder, 'one', digest)
            self.assertEqual(baseline_cache.load(folder, 'one'), digest)
            self.assertIsNone(baseline_cache.load(folder, 'two'))
            (Path(folder) / 'one.json').write_text('{}')
            self.assertIsNone(baseline_cache.load(folder, 'one'))


if __name__ == '__main__':
    unittest.main()
