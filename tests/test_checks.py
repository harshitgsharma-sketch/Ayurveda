"""The repository checks pass, and they catch the problems they are meant to catch."""
import json, os, shutil, sys, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'analysis', 'checks'))
import check_repo  # noqa: E402


class Checks(unittest.TestCase):
    def setUp(self):
        check_repo.errors.clear()

    def test_repository_passes(self):
        self.assertEqual(check_repo.main([]), 0, '\n'.join(check_repo.errors))

    def test_catches_problems(self):
        tmp = tempfile.mkdtemp()
        try:
            open(os.path.join(tmp, 'a.md'), 'w').write('[gone](missing.md) [ok](a.md) [web](https://x.org)')
            open(os.path.join(tmp, 'b.json'), 'w').write('{"x": ')
            open(os.path.join(tmp, 'c.csv'), 'w').write('a,b\n1,2\n3\n')
            old = check_repo.ROOT
            check_repo.ROOT = tmp
            try:
                files = ['a.md', 'b.json', 'c.csv']
                check_repo.check_links(files)
                check_repo.check_well_formed(files)
            finally:
                check_repo.ROOT = old
            text = '\n'.join(check_repo.errors)
            self.assertIn('broken link missing.md', text)
            self.assertNotIn('a.md: broken link a.md', text)
            self.assertIn('b.json', text)
            self.assertIn('c.csv:3', text)
        finally:
            shutil.rmtree(tmp)

    def test_herb_ratings_have_no_verify_marks(self):
        herbs = json.load(open(os.path.join(ROOT, 'data', 'herbs.json'), encoding='utf-8'))['herbs']
        marked = [h['id'] for h in herbs if 'verify' in h['livertox']['category'].lower()]
        self.assertEqual(marked, [])
        unchecked = [h['id'] for h in herbs if not h['livertox'].get('checked')]
        self.assertEqual(unchecked, [], 'every LiverTox rating must record when it was checked')


if __name__ == '__main__':
    unittest.main()
