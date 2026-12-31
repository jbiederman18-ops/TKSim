"""Fast regression tests for the check planner, summaries and baseline cache."""
import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from types import SimpleNamespace

from check_plan import recommend, symbol_recommendations
import baseline_cache

spec = importlib.util.spec_from_file_location('check_batch', Path(__file__).with_name('check-batch.py'))
batch = importlib.util.module_from_spec(spec)
spec.loader.exec_module(batch)


class CheckTools(unittest.TestCase):
    def test_docs(self):
        self.assertEqual(recommend(['docs/checks.md', 'CLAUDE.md'], 'visual'), ([], []))

    def test_arc_gameplay(self):
        checks, _ = recommend(['arcs.js'], 'gameplay')
        self.assertTrue({'boot', 'arcs', 'arcs-aged', 'balance', 'camp', 'tutorial', 'league-audit'} <= set(checks))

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
        r = batch.summarize('balance', 0, ['HARD (20 games each)', 'fans 50 10 -40*', 'money 20 21 +1',
                                         'games that never finished a season (left out): 2', 'errors: 0'])
        self.assertEqual(r['verdict'], 'REVIEW TABLE')
        self.assertIn('HARD: fans', r['detail'])
        self.assertNotIn('money', r['detail'])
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
            for name in ('check-same.py', 'baseline_cache.py', 'balance-sim.js', 'oldbuild.py'):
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
