"""The Hindi pages must stay in step with the data and keep every warning (site/assets/hi.js, data/myth_cards.json)."""
import csv, json, os, re, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HI = open(os.path.join(ROOT, 'site', 'assets', 'hi.js'), encoding='utf-8').read()
EMOJI = {'🟢': 'green', '🟡': 'yellow', '🔴': 'red', '⚪': 'grey'}


def block(name):
    """Top-level keys of the `name: { ... }` object in hi.js (string-aware brace scan)."""
    i = HI.index('\n  %s: {' % name) + len('\n  %s: {' % name)
    depth, keys, quote, tok = 1, set(), None, ''
    while depth:
        ch = HI[i]
        if quote:
            if ch == '\\':
                i += 1
            elif ch == quote:
                quote = None
        elif ch in '\'"`':
            quote = ch
        elif ch in '{[':
            depth += 1
        elif ch in '}]':
            depth -= 1
        elif ch == ':' and depth == 1:
            m = re.search(r"'?([A-Za-z0-9_]+)'?\s*$", HI[max(0, i - 40):i])
            if m:
                keys.add(m.group(1))
        i += 1
    return keys


class Hindi(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.herbs = json.load(open(os.path.join(ROOT, 'data', 'herbs.json'), encoding='utf-8'))

    def test_every_herb_medicine_and_condition_has_hindi(self):
        self.assertEqual(block('herbs'), {h['id'] for h in self.herbs['herbs']})
        self.assertEqual(block('drugs'), {d['id'] for d in self.herbs['drug_classes']})
        self.assertEqual(block('conds'), {c['id'] for c in self.herbs['conditions']})

    def test_every_ritu_and_severity(self):
        self.assertEqual(block('ritu'), {'Shishira', 'Vasanta', 'Grishma', 'Varsha', 'Sharad', 'Hemanta'})
        self.assertEqual(block('sev'), {'major', 'moderate', 'minor'})

    def test_evidence_rows_match_chapter_7(self):
        md = open(os.path.join(ROOT, '07-safety-and-evidence.md'), encoding='utf-8').read()
        table = md.split('## 7.1')[1].split('\n---')[0]
        rows = [l for l in table.split('\n') if l.startswith('| ') and not l.startswith('| Practice') and '---' not in l]
        en = [[EMOJI[e] for e in re.findall('🟢|🟡|🔴|⚪', l.split('|')[2])] for l in rows]
        hi = [re.findall(r"'(\w+)'", m) for m in re.findall(r'\{ r: \[([^\]]+)\]', HI)]
        self.assertEqual(hi, en, 'Hindi evidence ratings must match Chapter 7.1 row by row')

    def test_safety_text_is_present(self):
        for phrase in ('कभी बंद न करें', 'टेली-मानस 14416', 'गर्भावस्था में या बच्चों को कभी नहीं'):
            self.assertIn(phrase, HI)

    def test_myth_cards(self):
        d = json.load(open(os.path.join(ROOT, 'data', 'myth_cards.json'), encoding='utf-8'))
        ids = {r['claim_id'] for r in csv.DictReader(open(os.path.join(ROOT, 'knowledge', 'claims.csv'), encoding='utf-8'))}
        for c in d['cards']:
            self.assertIn(c['verdict'], d['meta']['verdicts'])
            self.assertEqual(bool(c['safety_en']), bool(c['safety_hi']), c['id'] + ': a warning must exist in both languages')
            for f in re.findall(r'[\w./-]+\.(?:md|json)', c['source']):
                self.assertTrue(os.path.exists(os.path.join(ROOT, f)), f)
            for i in re.findall(r'AY-\d{4}', c['source']):
                self.assertIn(i, ids)


if __name__ == '__main__':
    unittest.main()
