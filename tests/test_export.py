"""site/data/ must be exactly what analysis/export_site.py produces from the committed sources."""
import filecmp, os, subprocess, sys, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class ExportMatches(unittest.TestCase):
    def test_site_data_is_fresh(self):
        with tempfile.TemporaryDirectory() as tmp:
            env = dict(os.environ, AYUR_SITE_DATA=tmp)
            subprocess.run([sys.executable, '-I', os.path.join(ROOT, 'analysis', 'export_site.py')], env=env, check=True,
                           capture_output=True)
            made = sorted(os.listdir(tmp))
            site = os.path.join(ROOT, 'site', 'data')
            self.assertTrue(made, 'export wrote nothing')
            stale = [f for f in made if not os.path.exists(os.path.join(site, f))
                     or not filecmp.cmp(os.path.join(tmp, f), os.path.join(site, f), shallow=False)]
            self.assertEqual(stale, [], 'site/data is out of date: run python3 -I analysis/export_site.py and commit')
            extra = sorted(set(os.listdir(site)) - set(made))
            self.assertEqual(extra, [], f'site/data has files the export does not make: {extra}')


if __name__ == '__main__':
    unittest.main()
