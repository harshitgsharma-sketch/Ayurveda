#!/usr/bin/env python3
"""Check every herb's liver-injury rating in data/herbs.json against NIH LiverTox itself.

Source: the LiverTox book (NBK547852) in the NCBI Literature Archive open-access subset, which NCBI
offers for bulk download (https://ftp.ncbi.nlm.nih.gov/pub/litarch/; file list at
https://ftp.ncbi.nlm.nih.gov/pub/litarch/file_list.txt). The web pages sit behind a browser check,
so this reads the archive instead of scraping the site.

    curl -O https://ftp.ncbi.nlm.nih.gov/pub/litarch/29/31/livertox_NBK547852.tar.gz
    mkdir lt && tar -xzf livertox_NBK547852.tar.gz -C lt --wildcards '*.nxml'
    python3 -I analysis/herbs/livertox_check.py lt/livertox_NBK547852 2026-12-30

Writes analysis/herbs/livertox_check.json: for every herb, the monograph(s) read, their "updated" date,
the likelihood score(s) quoted verbatim, and, for herbs without a monograph, the files that mention the
herb at all (so "not listed" is a checked statement, not an assumption).
"""
import glob, html, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Herb id -> LiverTox monograph file stem(s). Chosen by reading the monograph titles; an empty list means
# no monograph covers the herb (checked by the name search below).
MONOGRAPHS = {
    'ashwagandha': ['Ashwagandha'], 'turmeric': ['Turmeric'], 'guduchi': ['Tinospora'], 'ginger': ['Ginger'],
    'licorice': ['Licorice'], 'fenugreek': ['Fenugreek'], 'kalonji': ['BlackCumin'], 'gymnema': ['Gymnema'],
    'bitter_gourd': ['BitterMelon'], 'cinnamon': ['Cinnamon'], 'aloe': ['AloeVera'], 'senna': ['Senna'],
    'gokshura': ['Tribulus'], 'moringa': ['Moringa'], 'brahmi': ['Bacopa', 'Centella'], 'sarpagandha': ['Reserpine'],
    'garlic': ['Garlic'], 'black_pepper': ['Piperine', 'BlackPepper'], 'guggulu': ['Guggul', 'Commiphora'],
    'neem': ['MargosaOil'], 'castor_oil': ['CastorOil'], 'kaunch': ['LevodopaCarbodopa'],
    'bhasmas': ['Arsenic', 'HerbalDietarySuppl'],
}
# Search terms for every herb (latin binomial first), used to find any monograph that mentions it.
TERMS = {
    'ashwagandha': ['Withania somnifera', 'ashwagandha'], 'turmeric': ['Curcuma longa', 'turmeric'],
    'amla': ['Phyllanthus emblica', 'Emblica officinalis', 'amla'], 'triphala': ['triphala'],
    'haritaki': ['Terminalia chebula', 'haritaki'], 'brahmi': ['Bacopa monnieri', 'Centella asiatica'],
    'shankhpushpi': ['Convolvulus pluricaulis', 'shankhpushpi'], 'tulsi': ['Ocimum sanctum', 'Ocimum tenuiflorum', 'holy basil', 'tulsi'],
    'guduchi': ['Tinospora cordifolia', 'giloy', 'guduchi'], 'shatavari': ['Asparagus racemosus', 'shatavari'],
    'ginger': ['Zingiber officinale'], 'licorice': ['Glycyrrhiza glabra', 'licorice'], 'guggulu': ['Commiphora wightii', 'Commiphora mukul', 'guggul'],
    'arjuna': ['Terminalia arjuna'], 'sarpagandha': ['Rauwolfia serpentina', 'Rauvolfia serpentina', 'reserpine'],
    'shilajit': ['shilajit', 'mumijo'], 'neem': ['Azadirachta indica', 'neem', 'margosa'], 'fenugreek': ['Trigonella foenum'],
    'kalonji': ['Nigella sativa'], 'gymnema': ['Gymnema sylvestre'], 'bitter_gourd': ['Momordica charantia'],
    'cinnamon': ['Cinnamomum'], 'garlic': ['Allium sativum'], 'black_pepper': ['Piper nigrum', 'piperine'],
    'pippali': ['Piper longum'], 'trikatu': ['trikatu'], 'punarnava': ['Boerhavia diffusa', 'Boerhaavia diffusa'],
    'gokshura': ['Tribulus terrestris'], 'moringa': ['Moringa oleifera'], 'aloe': ['Aloe vera', 'Aloe barbadensis'],
    'senna': ['Senna alexandrina', 'Cassia angustifolia', 'senna'], 'castor_oil': ['Ricinus communis', 'castor oil'],
    'bryophyllum': ['Bryophyllum', 'Kalanchoe pinnata'], 'kutki': ['Picrorhiza kurroa', 'kutki'],
    'chyawanprash': ['chyawanprash', 'chyavanprash'], 'safed_musli': ['Chlorophytum borivilianum', 'safed musli'],
    'kaunch': ['Mucuna pruriens'], 'bhringraj': ['Eclipta prostrata', 'Eclipta alba', 'bhringraj'],
    'bhasmas': ['Ayurvedic', 'rasa shastra', 'bhasma'],
}
MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()


def text_of(xml):
    t = re.sub(r'<[^>]+>', ' ', xml)
    return re.sub(r'\s+', ' ', html.unescape(t))


def read_monograph(path):
    raw = open(path, encoding='utf-8').read()
    part = raw.split('<book-part ', 1)[-1]
    title = text_of(re.search(r'<title>(.*?)</title>', part, re.S).group(1)).strip()
    upd = re.search(r'<date date-type="updated">\s*<day>(\d+)</day>\s*<month>(\d+)</month>\s*<year>(\d+)</year>', part)
    updated = f'{int(upd.group(3)):04d}-{int(upd.group(2)):02d}-{int(upd.group(1)):02d}' if upd else None
    body = text_of(part)
    scores = []
    for m in re.finditer(r'Likelihood score[s]?:\s*(.{0,220}?\))', body):
        s = m.group(1).strip()
        if s not in scores:
            scores.append(s)
    return {'file': os.path.basename(path), 'title': title, 'updated': updated, 'likelihood': scores,
            'url': f'https://www.ncbi.nlm.nih.gov/books/NBK547852/ (archive file {os.path.basename(path)})'}


def main(src, accessed):
    files = sorted(glob.glob(os.path.join(src, '*.nxml')))
    if not files:
        sys.exit(f'no .nxml files in {src}')
    bodies = {os.path.basename(f)[:-5]: text_of(open(f, encoding='utf-8').read().split('<book-part ', 1)[-1]) for f in files}
    herbs = json.load(open(os.path.join(ROOT, 'data/herbs.json'), encoding='utf-8'))['herbs']
    out = {'source': 'NIH LiverTox (NBK547852), NCBI Literature Archive open-access file livertox_NBK547852.tar.gz',
           'archive_url': 'https://ftp.ncbi.nlm.nih.gov/pub/litarch/29/31/livertox_NBK547852.tar.gz',
           'archive_last_modified': '2026-12-01', 'accessed': accessed, 'n_monographs': len(files), 'herbs': {}}
    for h in herbs:
        hid = h['id']
        mons = [read_monograph(os.path.join(src, s + '.nxml')) for s in MONOGRAPHS.get(hid, [])
                if os.path.exists(os.path.join(src, s + '.nxml'))]
        mentions = {}
        for term in TERMS.get(hid, []):
            hits = [k for k, b in bodies.items() if re.search(r'(?<![A-Za-z])' + re.escape(term) + r'(?![A-Za-z])', b, re.I)]
            mentions[term] = hits[:25] + ([f'... {len(hits) - 25} more'] if len(hits) > 25 else [])
        out['herbs'][hid] = {'current': h['livertox']['category'], 'monographs': mons, 'mentioned_in': mentions}
    dst = os.path.join(ROOT, 'analysis/herbs/livertox_check.json')
    json.dump(out, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    for hid, v in out['herbs'].items():
        sc = '; '.join(f"{m['title']} ({m['updated']}): {' | '.join(m['likelihood']) or 'no score line'}" for m in v['monographs'])
        print(f"{hid:14s} now={v['current']!r:28s} {sc or 'no monograph'}")


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
