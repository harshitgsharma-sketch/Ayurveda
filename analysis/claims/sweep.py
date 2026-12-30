#!/usr/bin/env python3
"""Monthly sweep: new titles from the studied channels that make a health claim, as candidates for the ledger.

Usage (from the repo root, once a month):
  python3 -I analysis/claims/sweep.py                    # re-inventory every studied channel (about 1 min each)
  python3 -I analysis/claims/sweep.py --channels DrXavier,banyanbotanicals
  python3 -I analysis/claims/sweep.py --from-dir DIR     # offline: DIR/<handle>/videos_inventory.csv already fetched

A channel is "studied" if it has knowledge/channels/<handle>.md and a queries file in data/youtube/<handle>/ or
data/youtube_v2/<handle>/. The fresh inventory goes to a temporary folder; committed inventories are never changed.
A new title is one whose video id is in no committed inventory. It is a candidate if the frozen lexicon finds cure
language or names a remedy and a condition together.

Writes knowledge/sweeps/<YYYY-MM>.csv (candidates only). Nothing is added to knowledge/claims.csv automatically:
a person reads each candidate (and the video if needed), grades it against the guide, and appends it with
analysis/claims/ledger.py lock. Inventory uses the channel's public search page, as in the studies; see the PR for
the owner's decision on running it.
"""
import argparse, csv, datetime, glob, itertools, os, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'analysis'))
import lexicon_regional as R  # noqa: E402

INVENTORY = os.path.join(ROOT, '.claude', 'skills', 'youtube-channel-insights', 'scripts', 'inventory.py')
COLS = ['channel', 'video_id', 'approx_date', 'views', 'is_short', 'title', 'rhetoric', 'remedies', 'conditions',
        'pairs', 'pair_grade', 'url']


def studied():
    out = {}
    for md in glob.glob(os.path.join(ROOT, 'knowledge', 'channels', '*.md')):
        h = os.path.basename(md)[:-3]
        for base in ('data/youtube_v2', 'data/youtube'):
            q = os.path.join(ROOT, base, h, 'queries.txt')
            if os.path.exists(q):
                out[h] = q
                break
    return out


def known_ids():
    ids = set()
    for f in glob.glob(os.path.join(ROOT, 'data', 'youtube*', '*', 'videos_inventory.csv')):
        ids |= {r['video_id'] for r in csv.DictReader(open(f, encoding='utf-8'))}
    return ids


def pair_grades():
    g = {}
    p = os.path.join(ROOT, 'analysis', 'claims', 'g2_grades.csv')
    if os.path.exists(p):
        for r in csv.DictReader(open(p, encoding='utf-8')):
            g[(r['remedy'], r['condition'])] = f'{r["evidence"]}/{r["guide_view"]}'
    return g


def candidates(handle, inv_csv, known, grades):
    out = []
    for r in csv.DictReader(open(inv_csv, encoding='utf-8')):
        if r['video_id'] in known:
            continue
        t = R.clean_title(r['title'])
        rh, rem, con = sorted(R.rhetoric(t)), sorted(R.remedies(t)), sorted(R.conditions(t))
        prs = [f'{a}->{b}' for a, b in itertools.product(rem, con)]
        if 'cure' not in rh and not prs:
            continue
        out.append({'channel': handle, 'video_id': r['video_id'], 'approx_date': r['approx_date'], 'views': r['views'],
                    'is_short': r['is_short'], 'title': r['title'], 'rhetoric': ';'.join(rh), 'remedies': ';'.join(rem),
                    'conditions': ';'.join(con), 'pairs': ';'.join(prs),
                    'pair_grade': ';'.join(grades.get(tuple(p.split('->')), '') for p in prs),
                    'url': f'https://www.youtube.com/watch?v={r["video_id"]}'})
    return out


def main(argv):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--channels', help='comma-separated handles (default: every studied channel)')
    ap.add_argument('--from-dir', help='use DIR/<handle>/videos_inventory.csv instead of fetching')
    ap.add_argument('--month', default=datetime.date.today().strftime('%Y-%m'))
    ap.add_argument('--out', help='output csv (default knowledge/sweeps/<month>.csv)')
    a = ap.parse_args(argv)
    chans = studied()
    if a.channels:
        chans = {h: q for h, q in chans.items() if h in set(a.channels.split(','))}
    known, grades = known_ids(), pair_grades()
    rows, report = [], []
    tmp = a.from_dir or tempfile.mkdtemp(prefix='sweep-')
    for h, q in sorted(chans.items()):
        inv = os.path.join(tmp, h, 'videos_inventory.csv')
        if not a.from_dir:
            os.makedirs(os.path.dirname(inv), exist_ok=True)
            res = subprocess.run([sys.executable, '-I', INVENTORY, h, q, inv], capture_output=True, text=True)
            if res.returncode != 0 or not os.path.exists(inv):
                report.append(f'{h}: inventory failed ({res.stderr.strip()[-120:]})')
                continue
        if not os.path.exists(inv):
            report.append(f'{h}: no inventory in {tmp}')
            continue
        c = candidates(h, inv, known, grades)
        rows += c
        report.append(f'{h}: {len(c)} candidate(s)')
    out = a.out or os.path.join(ROOT, 'knowledge', 'sweeps', f'{a.month}.csv')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'w', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, fieldnames=COLS, lineterminator='\n')
        w.writeheader()
        w.writerows(sorted(rows, key=lambda r: -int(r['views'] or 0)))
    print('\n'.join(report))
    print(f'{len(rows)} candidates -> {out}')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
