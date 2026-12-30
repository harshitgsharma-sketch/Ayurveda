"""Personal self-experiment results must never be committed: check_repo's 'personal' check catches them."""
import importlib.util, os, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('check_repo', os.path.join(ROOT, 'analysis', 'checks', 'check_repo.py'))
cr = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cr)


class Personal(unittest.TestCase):
    def setUp(self):
        cr.errors.clear()

    def test_repo_is_clean(self):
        cr.check_personal(cr.tracked_files())
        self.assertEqual(cr.errors, [])

    def test_export_name_is_caught(self):
        cr.check_personal(['ayur-experiment-early_dinner-2026-12-30.json', 'data/personal/sleep.csv'])
        self.assertEqual(len(cr.errors), 2)

    def test_renamed_export_is_caught(self):
        path = os.path.join(ROOT, 'data', '_tmp_renamed_export.json')
        with open(path, 'w') as f:
            f.write('{"format": "ayur-nof1", "version": 1, "experiment": "early_dinner", "days": []}')
        try:
            cr.check_personal(['data/_tmp_renamed_export.json'])
        finally:
            os.remove(path)
        self.assertEqual(len(cr.errors), 1)


if __name__ == '__main__':
    unittest.main()
