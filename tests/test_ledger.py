"""The claims ledger is append-only: editing, deleting or reordering a locked row fails the check."""
import importlib.util, os, shutil, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('ledger', os.path.join(ROOT, 'analysis', 'claims', 'ledger.py'))
L = importlib.util.module_from_spec(spec)
spec.loader.exec_module(L)


class LedgerTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.csv, self.lock = os.path.join(self.tmp, 'claims.csv'), os.path.join(self.tmp, 'claims.lock')
        shutil.copy(L.CSV, self.csv)
        shutil.copy(L.LOCK, self.lock)
        self.saved = L.CSV, L.LOCK
        L.CSV, L.LOCK = self.csv, self.lock

    def tearDown(self):
        L.CSV, L.LOCK = self.saved
        shutil.rmtree(self.tmp)

    def text(self):
        return open(self.csv, encoding='utf-8').read()

    def write(self, s):
        open(self.csv, 'w', encoding='utf-8').write(s)

    def test_committed_ledger_verifies(self):
        self.assertEqual(L.verify(), [])

    def test_edit_fails(self):
        self.write(self.text().replace(',goes-further,', ',agrees,', 1))
        self.assertTrue(any('was edited' in e for e in L.verify()))

    def test_delete_fails(self):
        lines = self.text().splitlines(keepends=True)
        self.write(''.join(lines[:-1]))
        self.assertTrue(any('deleted' in e for e in L.verify()))

    def test_append_then_lock_passes(self):
        L.append([{'date': '2026-12-30', 'channel': 'DrXavier', 'video_id': 'x', 'claim': 'c', 'category': 'cure',
                   'guide_view': 'goes-further', 'evidence': 'none', 'risk': 'low', 'notes': '', 'added': '2026-12-30',
                   'supersedes': 'AY-0001'}])
        self.assertTrue(any('not locked' in e for e in L.verify()))
        L.lock()
        self.assertEqual(L.verify(), [])


if __name__ == '__main__':
    unittest.main()
