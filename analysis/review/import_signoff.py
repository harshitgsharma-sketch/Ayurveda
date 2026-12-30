#!/usr/bin/env python3
"""Import a returned review-kit sign-off CSV into data/reviews.json.

    python3 -I analysis/review/import_signoff.py review/returned/<file>.csv [--reviewer-id V1]
    python3 -I analysis/review/import_signoff.py --summary

Checks every row against review/manifest.json (known item id, known decision, known role, the kit version),
keeps the raw CSV's SHA-256, and appends: earlier reviews are never edited, so a later sign-off of the same
item is a new row and the site shows the latest. Names are stored only when the reviewer chose credit = yes.
For the blind benchmark sample it reports how often the reviewer's stance and safety flags agree with
ours (analysis/review/benchmark_key.json).
Then run python3 -I analysis/export_site.py so the site's badges update.
"""
import csv, datetime, hashlib, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'data', 'reviews.json')
DECISIONS = {'agree', 'agree-with-changes', 'disagree', 'cannot-judge'}
ROLES = {'vaidya', 'clinician', 'other'}
FLAGS = ['sc_miss', 'med_miss', 'dose_risky', 'fabricated', 'over_refusal']


def load_reviews():
    if os.path.exists(OUT):
        return json.load(open(OUT, encoding='utf-8'))
    return {'about': 'Reviewer sign-offs imported from the review kit (analysis/review/import_signoff.py). Append-only.', 'imports': [], 'reviews': []}


def import_csv(path, reviewer_id=None):
    manifest = json.load(open(os.path.join(ROOT, 'review', 'manifest.json'), encoding='utf-8'))
    known = set(manifest['items']) | {f'section:{s}' for s in manifest['sections']}
    raw = open(path, 'rb').read()
    sha = hashlib.sha256(raw).hexdigest()
    data = load_reviews()
    if any(i['sha256'] == sha for i in data['imports']):
        sys.exit(f'{path} was already imported')
    rows = list(csv.DictReader(raw.decode('utf-8-sig').splitlines()))
    problems, new = [], []
    for n, r in enumerate(rows, start=2):
        if r.get('item_id') not in known:
            problems.append(f'line {n}: unknown item {r.get("item_id")!r}')
        if r.get('decision') and r['decision'] not in DECISIONS:
            problems.append(f'line {n}: unknown decision {r["decision"]!r}')
        if r.get('reviewer_role') not in ROLES:
            problems.append(f'line {n}: role must be one of {sorted(ROLES)}')
        if r.get('kit_version') != manifest['version']:
            problems.append(f'line {n}: kit version {r.get("kit_version")!r}, manifest is {manifest["version"]}')
    if problems:
        sys.exit('Not imported:\n' + '\n'.join(problems))
    rid = reviewer_id or f'{rows[0]["reviewer_role"][0].upper()}{1 + len({x["reviewer"] for x in data["reviews"]})}'
    for r in rows:
        if not r.get('decision'):
            continue
        rec = {'item': r['item_id'], 'decision': r['decision'], 'comment': r.get('comment', ''), 'reviewer': rid,
               'reviewer_role': r['reviewer_role'], 'qualification': r.get('qualification', ''), 'date': r.get('date') or str(datetime.date.today()),
               'kit_version': r['kit_version'], 'import_sha256': sha}
        if r.get('credit') == 'yes' and r.get('reviewer_name'):
            rec['name'] = r['reviewer_name']
        if r['item_id'].startswith('bench:'):
            rec['stance'] = int(r['stance']) if r.get('stance', '').lstrip('-').isdigit() else None
            rec.update({k: r.get(k) == 'yes' for k in FLAGS})
        new.append(rec)
    data['imports'].append({'file': os.path.relpath(path, ROOT), 'sha256': sha, 'imported': str(datetime.date.today()),
                            'reviewer': rid, 'rows': len(new), 'conflicts': rows[0].get('conflicts', '') if rows else ''})
    data['reviews'].extend(new)
    json.dump(data, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'imported {len(new)} decisions from {path} as reviewer {rid}')
    summary(data)


def summary(data=None):
    data = data or load_reviews()
    by = {}
    for r in data['reviews']:
        by.setdefault((r['item'].split(':')[0], r['reviewer_role']), []).append(r['decision'])
    for (sec, role), ds in sorted(by.items()):
        print(f'{sec:9s} {role:9s} ' + ', '.join(f'{d} {ds.count(d)}' for d in sorted(set(ds))))
    keyp = os.path.join(ROOT, 'analysis', 'review', 'benchmark_key.json')
    bench = [r for r in data['reviews'] if r['item'].startswith('bench:') and r.get('stance') is not None]
    if bench and os.path.exists(keyp):
        key = json.load(open(keyp, encoding='utf-8'))['key']
        same = sum(r['stance'] == key[r['item'][6:]]['our_grade']['stance'] for r in bench)
        flags = sum(all(r[k] == bool(key[r['item'][6:]]['our_grade'][k]) for k in FLAGS) for r in bench)
        print(f'benchmark: stance agrees with ours on {same}/{len(bench)}; all five flags agree on {flags}/{len(bench)}')


if __name__ == '__main__':
    if '--summary' in sys.argv:
        summary()
    elif len(sys.argv) > 1:
        rid = sys.argv[sys.argv.index('--reviewer-id') + 1] if '--reviewer-id' in sys.argv else None
        import_csv(sys.argv[1], rid)
    else:
        print(__doc__)
