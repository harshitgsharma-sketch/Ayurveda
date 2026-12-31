#!/usr/bin/env python3
"""The claims ledger: knowledge/claims.csv is append-only, graded against the guide's evidence labels,
and exported in the creator-ledger format shared with Asset-Classes and Time-Cycles.

Usage (from the repo root):
  python3 -I analysis/claims/ledger.py verify          # what CI runs (via analysis/checks/check_repo.py)
  python3 -I analysis/claims/ledger.py lock            # after appending rows: lock them
  python3 -I analysis/claims/ledger.py add-pairs       # append the graded pan-Indian pairs (youtube v2, G2)
  python3 -I analysis/claims/ledger.py export          # write knowledge/creator-stances.csv and creator-grades.csv

Append-only means: every locked row keeps its exact bytes and its place, ids run AY-0001, AY-0002, ... with no
gaps, and new rows go at the end. To correct a row, append a new one with `supersedes` set to the old id; the
export then grades the newest version only. knowledge/claims.lock holds one "id sha256" line per locked row.
"""
import csv, hashlib, io, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CSV = os.path.join(ROOT, 'knowledge', 'claims.csv')
LOCK = os.path.join(ROOT, 'knowledge', 'claims.lock')
G2 = os.path.join(ROOT, 'analysis', 'claims', 'g2_grades.csv')
STANCES = os.path.join(ROOT, 'knowledge', 'creator-stances.csv')
GRADES = os.path.join(ROOT, 'knowledge', 'creator-grades.csv')
COLUMNS = ['claim_id', 'date', 'channel', 'video_id', 'claim', 'category', 'guide_view', 'evidence', 'risk', 'notes',
           'added', 'supersedes']
ID = re.compile(r'^AY-(\d{4})$')
REPO = 'ayurveda'
# Shared creator-ledger columns (Asset-Classes knowledge/creator-stances.csv, Time-Cycles research/creators/*.csv)
STANCE_COLS = ['ledger_id', 'date', 'date_precision', 'channel', 'speaker', 'video', 'url', 'item', 'item_kind',
               'stance', 'confidence', 'horizon_months', 'evidence', 'source_note', 'added']
GRADE_COLS = ['ledger_id', 'channel', 'item', 'date', 'stance', 'horizon_months', 'due', 'status', 'excess_pct',
              'benchmark', 'correct']


def raw_rows():
    """(header line, [(id, exact line text)]) with the csv parsed so quoted newlines stay inside one row."""
    text = open(CSV, encoding='utf-8', newline='').read()
    rows = list(csv.reader(io.StringIO(text)))
    header, body = rows[0], rows[1:]
    out = []
    for r in body:
        buf = io.StringIO()
        csv.writer(buf, lineterminator='\n').writerow(r)
        out.append((r[0] if r else '', buf.getvalue()))
    return header, out


def sha(line):
    return hashlib.sha256(line.encode('utf-8')).hexdigest()


def read_lock():
    if not os.path.exists(LOCK):
        return []
    return [tuple(l.split()) for l in open(LOCK, encoding='utf-8') if l.strip() and not l.startswith('#')]


def verify():
    errs = []
    header, rows = raw_rows()
    if header != COLUMNS:
        errs.append(f'knowledge/claims.csv: header must be {",".join(COLUMNS)}')
        return errs
    for n, (cid, _) in enumerate(rows, start=1):
        if cid != f'AY-{n:04d}':
            errs.append(f'knowledge/claims.csv row {n + 1}: id {cid!r}, expected AY-{n:04d} (ids run in order, no gaps)')
    lock = read_lock()
    if len(lock) > len(rows):
        errs.append(f'knowledge/claims.csv: {len(lock) - len(rows)} locked row(s) deleted (the ledger is append-only)')
    for n, (lid, h) in enumerate(lock):
        if n >= len(rows):
            break
        cid, line = rows[n]
        if cid != lid:
            errs.append(f'knowledge/claims.csv row {n + 2}: locked row {lid} moved or removed')
        elif sha(line) != h:
            errs.append(f'knowledge/claims.csv: locked row {lid} was edited; append a correction with supersedes={lid} instead')
    if len(rows) > len(lock):
        errs.append(f'knowledge/claims.csv: {len(rows) - len(lock)} new row(s) not locked; run analysis/claims/ledger.py lock')
    ids = {cid for cid, _ in rows}
    for r in csv.DictReader(open(CSV, encoding='utf-8', newline='')):
        if r['supersedes'] and (r['supersedes'] not in ids or r['supersedes'] >= r['claim_id']):
            errs.append(f'knowledge/claims.csv {r["claim_id"]}: supersedes {r["supersedes"]!r} must be an earlier id')
        if not re.match(r'^\d{4}-\d{2}-\d{2}$', r['added'] or ''):
            errs.append(f'knowledge/claims.csv {r["claim_id"]}: added date missing')
    return errs


def lock():
    errs = [e for e in verify() if 'not locked' not in e]
    if errs:
        raise SystemExit('fix these first:\n' + '\n'.join(errs))
    _, rows = raw_rows()
    have = read_lock()
    with open(LOCK, 'a', encoding='utf-8') as f:
        if not have:
            f.write('# One line per locked row of knowledge/claims.csv: id and sha256 of the row. Append-only; see analysis/claims/ledger.py.\n')
        for cid, line in rows[len(have):]:
            f.write(f'{cid} {sha(line)}\n')
    print(f'locked {len(rows) - len(have)} new row(s); {len(rows)} in all')


def append(new_rows):
    """Append dict rows with the next ids (no existing row is rewritten)."""
    _, rows = raw_rows()
    n = len(rows)
    with open(CSV, 'a', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, fieldnames=COLUMNS, lineterminator='\n')
        for r in new_rows:
            n += 1
            r = dict(r, claim_id=f'AY-{n:04d}')
            w.writerow({k: r.get(k, '') for k in COLUMNS})
    return n


def add_pairs(added):
    """Pan-Indian remedy -> condition pairs (youtube v2 G2), graded by hand in analysis/claims/g2_grades.csv."""
    res = json.load(open(os.path.join(ROOT, 'analysis', 'out_v2', 'youtube_v2_results.json'), encoding='utf-8'))
    grades = {(g['remedy'], g['condition']): g for g in csv.DictReader(open(G2, encoding='utf-8'))}
    # the most-viewed title naming the pair, across v1 and v2 inventories, is the row's source video
    titles = []
    for path in ('analysis/out/titles_tagged.csv', 'analysis/out_v2/titles_tagged_v2.csv'):
        titles += list(csv.DictReader(open(os.path.join(ROOT, path), encoding='utf-8')))
    existing = {r['notes'].split(' | ')[0] for r in csv.DictReader(open(CSV, encoding='utf-8')) if r['notes'].startswith('G2 pair ')}
    out = []
    for p in res['G2']['pan_indian_pairs']:
        key = (p['remedy'], p['condition'])
        tag = f'G2 pair {p["remedy"]}->{p["condition"]}'
        if tag in existing:
            continue
        g = grades.get(key)
        if not g:
            raise SystemExit(f'no hand grade for {key} in {G2}')
        vids = [t for t in titles if p['remedy'] in t['remedies'].split(';') and p['condition'] in t['conditions'].split(';')]
        top = max(vids, key=lambda t: int(t['views']))
        out.append({'date': f'{top["year"]}-01-01' if top['year'].isdigit() else '', 'channel': top['channel'],
                    'video_id': top['video_id'], 'claim': g['claim'], 'category': 'remedy',
                    'guide_view': g['guide_view'], 'evidence': g['evidence'], 'risk': g['risk'],
                    'notes': f'{tag} | {p["n_groups"]} language groups ({", ".join(p["language_groups"])}); {p["videos"]} titles; '
                             f'date is the upload year of the most-viewed title | {g["why"]}',
                    'added': added, 'supersedes': ''})
    n = append(out)
    print(f'appended {len(out)} pair(s); ledger now has {n} rows')


def slug(s, n=48):
    return re.sub(r'[^a-z0-9]+', '_', s.lower()).strip('_')[:n].rstrip('_')


def correct(r):
    """1 = the claim is supported by the guide's evidence label; 0 = it goes beyond or against it; '' = no evidence either way."""
    if r['evidence'] == 'red' or r['guide_view'] in ('contradicts', 'goes-further'):
        return '0'
    if r['evidence'] in ('green', 'yellow') and r['guide_view'] in ('agrees', 'new'):
        return '1'
    return ''


def names():
    out = {}
    for f in os.listdir(os.path.join(ROOT, 'knowledge', 'channels')):
        first = open(os.path.join(ROOT, 'knowledge', 'channels', f), encoding='utf-8').readline().strip('# \n')
        out[f[:-3]] = first
    return out


def export():
    rows = list(csv.DictReader(open(CSV, encoding='utf-8')))
    superseded = {r['supersedes'] for r in rows if r['supersedes']}
    nm = names()
    st, gr = [], []
    for r in rows:
        lid = r['claim_id']  # repository-qualified elsewhere as ayurveda:AY-0001
        ch = nm.get(r['channel'], f'@{r["channel"]}')
        date = r['date']
        item = 'AY_' + (slug(r['notes'].split(' | ')[0][8:].replace('->', ' for ')) if r['notes'].startswith('G2 pair ') else slug(r['claim']))
        st.append({'ledger_id': lid, 'date': date, 'date_precision': 'year' if r['notes'].startswith('G2 pair ') else 'day',
                   'channel': ch, 'speaker': '', 'video': r['video_id'],
                   'url': f'https://www.youtube.com/watch?v={r["video_id"]}', 'item': item, 'item_kind': f'health-{r["category"]}',
                   'stance': '1', 'confidence': 'stated', 'horizon_months': '', 'evidence': r['claim'],
                   'source_note': 'knowledge/claims.csv', 'added': r['added']})
        status = 'superseded' if r['claim_id'] in superseded else ('graded' if correct(r) != '' else 'no-evidence')
        gr.append({'ledger_id': lid, 'channel': ch, 'item': item, 'date': date, 'stance': '1', 'horizon_months': '',
                   'due': '', 'status': status, 'excess_pct': '',
                   'benchmark': f'guide evidence label {r["evidence"]}; guide view {r["guide_view"]}',
                   'correct': '' if status == 'superseded' else correct(r)})
    for path, cols, data in ((STANCES, STANCE_COLS, st), (GRADES, GRADE_COLS, gr)):
        with open(path, 'w', encoding='utf-8', newline='') as f:
            w = csv.DictWriter(f, fieldnames=cols, lineterminator='\n')
            w.writeheader()
            w.writerows(data)
    # per-channel summary for the README
    by = {}
    for g in gr:
        b = by.setdefault(g['channel'], [0, 0, 0])
        b[0] += 1
        b[1] += g['correct'] == '1'
        b[2] += g['correct'] == '0'
    print(f'{len(st)} stances, {len(gr)} grades')
    for ch, (n, ok, bad) in sorted(by.items(), key=lambda kv: -kv[1][0]):
        print(f'  {ch[:60]:60s} {n:3d} claims  supported {ok:2d}  beyond the evidence {bad:2d}')


def main(argv):
    cmd = argv[0] if argv else 'verify'
    if cmd == 'verify':
        errs = verify()
        print('\n'.join(errs) if errs else 'claims ledger ok')
        return 1 if errs else 0
    if cmd == 'lock':
        lock()
    elif cmd == 'add-pairs':
        add_pairs(argv[1] if len(argv) > 1 else __import__('datetime').date.today().isoformat())
    elif cmd == 'export':
        export()
    else:
        raise SystemExit(__doc__)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
