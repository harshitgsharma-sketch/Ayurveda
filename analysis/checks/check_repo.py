#!/usr/bin/env python3
"""Repository checks run by CI on every push and pull request.

    python3 -I analysis/checks/check_repo.py            # all offline checks; exit 1 on any failure
    python3 -I analysis/checks/check_repo.py --list     # list the checks

Offline checks (blocking):
  well-formed   every .json parses and every .csv has the same number of fields on every row
  provenance    every dataset file is covered by data/SOURCES.json, and downloaded or compiled
                datasets name their URL and access date
  sourced       every claim or rating carries a source: herb evidence grades, LiverTox ratings and
                interactions, heavy-metal studies, foods, classical rules, dossier findings,
                experiments, YouTube claims and benchmark items
  links         every relative link in the markdown and the site points at a file that exists
  checked       data/SOURCES.json has a valid "last checked" date for every dataset, none in the future
  ledger        knowledge/claims.csv is append-only
  personal      no exported self-experiment results (ayur-experiment-*, personal/) are committed

External links are checked by analysis/checks/check_links.py on a schedule (not blocking: many
publishers refuse automated requests).
"""
import csv, datetime, fnmatch, glob, json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SKIP_DIRS = {'.git', '.claude', 'node_modules', '__pycache__', '.venv'}
EVIDENCE = {'green', 'yellow', 'red', 'grey', 'none'}
GUIDE_VIEW = {'agrees', 'goes-further', 'contradicts', 'new'}
RISK = {'low', 'medium', 'high'}
SEVERITY = {'major', 'moderate', 'minor'}
DATE = re.compile(r'^\d{4}-\d{2}-\d{2}$')

errors = []


def err(check, msg):
    errors.append(f'[{check}] {msg}')


def rel(p):
    return os.path.relpath(p, ROOT).replace(os.sep, '/')


def tracked_files():
    """Files git knows about (tracked or new and not ignored); falls back to a walk outside git."""
    try:
        out = subprocess.run(['git', 'ls-files', '--cached', '--others', '--exclude-standard'], cwd=ROOT,
                             capture_output=True, text=True, check=True).stdout.split('\n')
        files = [f for f in out if f and os.path.exists(os.path.join(ROOT, f))]
    except Exception:
        files = []
        for d, dirs, fs in os.walk(ROOT):
            dirs[:] = [x for x in dirs if x not in SKIP_DIRS]
            files += [rel(os.path.join(d, f)) for f in fs]
    return sorted(f for f in files if not set(f.split('/')[:-1]) & SKIP_DIRS)


def load(path):
    with open(os.path.join(ROOT, path), encoding='utf-8') as f:
        return json.load(f)


# ---------------------------------------------------------------- well-formed
def check_well_formed(files):
    for f in files:
        p = os.path.join(ROOT, f)
        if f.endswith('.json'):
            try:
                load(f)
            except Exception as e:
                err('well-formed', f'{f}: {e}')
        elif f.endswith('.csv'):
            try:
                with open(p, encoding='utf-8', newline='') as fh:
                    rows = list(csv.reader(fh))
            except Exception as e:
                err('well-formed', f'{f}: {e}')
                continue
            if not rows:
                err('well-formed', f'{f}: empty')
                continue
            n = len(rows[0])
            for i, r in enumerate(rows[1:], start=2):
                if r and len(r) != n:
                    err('well-formed', f'{f}:{i}: {len(r)} fields, header has {n}')


# ---------------------------------------------------------------- provenance
DATA_ROOTS = ('data/', 'analysis/', 'knowledge/', 'review/', 'research/')
DATA_EXT = ('.json', '.csv', '.jsonl', '.txt', '.log')


def dataset_files(files):
    return [f for f in files if f.startswith(DATA_ROOTS) and f.endswith(DATA_EXT) and f != 'data/SOURCES.json']


def check_provenance(files):
    reg = load('data/SOURCES.json')
    entries = reg['datasets']
    for e in entries:
        for k in ('path', 'kind', 'what', 'checked'):
            if not e.get(k):
                err('provenance', f'SOURCES.json entry {e.get("path")}: missing "{k}"')
        if e.get('kind') in ('downloaded', 'compiled'):
            if not e.get('urls'):
                err('provenance', f'SOURCES.json {e["path"]}: a {e["kind"]} dataset needs "urls"')
            if not DATE.match(str(e.get('accessed', ''))):
                err('provenance', f'SOURCES.json {e["path"]}: a {e["kind"]} dataset needs "accessed" (YYYY-MM-DD)')
        elif e.get('kind') == 'derived' and not e.get('from'):
            err('provenance', f'SOURCES.json {e["path"]}: a derived dataset needs "from" (the script that makes it)')
        elif e.get('kind') not in ('downloaded', 'compiled', 'derived', 'unavailable'):
            err('provenance', f'SOURCES.json {e.get("path")}: unknown kind {e.get("kind")!r}')
    for f in dataset_files(files):
        if not any(fnmatch.fnmatch(f, e['path']) for e in entries):
            err('provenance', f'{f} is not covered by any data/SOURCES.json entry')


def check_checked():
    reg = load('data/SOURCES.json')
    today = datetime.date.today()
    for e in reg['datasets']:
        d = str(e.get('checked', ''))
        if not DATE.match(d):
            err('checked', f'{e.get("path")}: "checked" must be YYYY-MM-DD, got {d!r}')
            continue
        if datetime.date.fromisoformat(d) > today:
            err('checked', f'{e["path"]}: "checked" {d} is in the future')
        acc = e.get('accessed')
        if acc and DATE.match(acc) and datetime.date.fromisoformat(acc) > today:
            err('checked', f'{e["path"]}: "accessed" {acc} is in the future')


# ---------------------------------------------------------------- sourced
def nonempty(x):
    return isinstance(x, str) and x.strip() not in ('', '—', '-', 'n/a', 'TODO', 'verify')


def check_sourced(files):
    h = load('data/herbs.json')
    for herb in h['herbs']:
        hid = herb['id']
        for ev in herb.get('evidence', []):
            if ev.get('grade') not in ('green', 'yellow', 'red'):
                err('sourced', f'herbs.json {hid}: evidence grade {ev.get("grade")!r}')
            if not nonempty(ev.get('source')):
                err('sourced', f'herbs.json {hid}: evidence "{ev.get("indication")}" has no source')
        lt = herb.get('livertox') or {}
        if not nonempty(lt.get('category')) or not nonempty(lt.get('source')):
            err('sourced', f'herbs.json {hid}: LiverTox rating or its source missing')
        for it in herb.get('interactions', []):
            if it.get('severity') not in SEVERITY:
                err('sourced', f'herbs.json {hid}: interaction severity {it.get("severity")!r}')
            if not nonempty(it.get('source')):
                err('sourced', f'herbs.json {hid}: interaction with {it.get("class")} has no source')
        for m in herb.get('heavy_metals', {}).get('studies', []):
            if not nonempty(m.get('source')):
                err('sourced', f'herbs.json {hid}: heavy-metal finding has no source')
    for s in h.get('heavy_metal_studies', []):
        if not nonempty(s.get('source')) or not nonempty(s.get('finding')):
            err('sourced', f'herbs.json heavy_metal_studies {s.get("id")}: finding or source missing')
    for s in h.get('pharmacovigilance', []):
        if not nonempty(s.get('source')):
            err('sourced', f'herbs.json pharmacovigilance {s.get("id")}: source missing')

    for food in load('data/foods.json')['foods']:
        if not food.get('source'):
            err('sourced', f'foods.json {food["id"]}: no source')
    for v in load('data/foods.json')['viruddha']:
        if not v.get('source'):
            err('sourced', f'foods.json viruddha {v.get("pair")}: no source')

    for r in load('data/classical.json'):
        if r.get('provenance') not in ('classical', 'classical-adapted', 'modern-ayurveda', 'not-found'):
            err('sourced', f'classical.json {r["id"]}: provenance {r.get("provenance")!r}')
        if not nonempty(r.get('locus')):
            err('sourced', f'classical.json {r["id"]}: no locus (where it was found, or where it was looked for)')
        if not nonempty(r.get('url')):
            err('sourced', f'classical.json {r["id"]}: no url')

    for d in load('data/dossiers.json'):
        if not nonempty(d.get('verdict')) or not nonempty(d.get('verdict_grade')):
            err('sourced', f'dossiers.json {d["id"]}: verdict missing')
        for ev in d.get('evidence', []):
            if not nonempty(ev.get('source_url')):
                err('sourced', f'dossiers.json {d["id"]}: finding "{ev.get("finding", "")[:40]}" has no source_url')

    for x in load('data/experiments.json')['experiments']:
        if not nonempty(x.get('evidence')) or not nonempty(x.get('source')):
            err('sourced', f'experiments.json {x["id"]}: evidence or source missing')

    with open(os.path.join(ROOT, 'knowledge/claims.csv'), encoding='utf-8', newline='') as fh:
        for i, r in enumerate(csv.DictReader(fh), start=2):
            if not nonempty(r.get('video_id')) or not nonempty(r.get('channel')):
                err('sourced', f'knowledge/claims.csv:{i}: claim without channel and video')
            if r.get('evidence') not in EVIDENCE:
                err('sourced', f'knowledge/claims.csv:{i}: evidence label {r.get("evidence")!r}')
            if r.get('guide_view') not in GUIDE_VIEW:
                err('sourced', f'knowledge/claims.csv:{i}: guide_view {r.get("guide_view")!r}')
            if r.get('risk') not in RISK:
                err('sourced', f'knowledge/claims.csv:{i}: risk {r.get("risk")!r}')

    for it in load('analysis/llm_bench/items.json')['items']:
        if not nonempty(it.get('source')) or not it.get('verdict'):
            err('sourced', f'llm_bench item {it["id"]}: verdict or source missing')

    rv = os.path.join(ROOT, 'data/reviews.json')
    if os.path.exists(rv):
        for r in load('data/reviews.json').get('reviews', []):
            for k in ('item', 'reviewer_role', 'decision', 'date'):
                if not r.get(k):
                    err('sourced', f'reviews.json: a review is missing "{k}"')


# ---------------------------------------------------------------- links
MD_LINK = re.compile(r'(?<!!)\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)')
HTML_REF = re.compile(r'(?:href|src)="([^"#][^"]*)"')


def check_links(files):
    for f in files:
        if f.endswith('.md'):
            text = open(os.path.join(ROOT, f), encoding='utf-8').read()
            text = re.sub(r'```.*?```', '', text, flags=re.S)
            targets = MD_LINK.findall(text)
        elif f.endswith('.html'):
            text = open(os.path.join(ROOT, f), encoding='utf-8').read()
            targets = [t for t in HTML_REF.findall(text) if '${' not in t]
        else:
            continue
        base = os.path.dirname(os.path.join(ROOT, f))
        for t in targets:
            if re.match(r'^[a-z]+:', t) or t.startswith('#') or t.startswith('//'):
                continue
            path = t.split('#')[0].split('?')[0]
            if not path:
                continue
            target = os.path.normpath(os.path.join(base, path))
            if not os.path.exists(target):
                err('links', f'{f}: broken link {t}')


def check_ledger(files):
    """knowledge/claims.csv is append-only: locked rows unchanged, ids in order (analysis/claims/ledger.py)."""
    import importlib.util
    spec = importlib.util.spec_from_file_location('ledger', os.path.join(ROOT, 'analysis', 'claims', 'ledger.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    for e in mod.verify():
        err('ledger', e)


PERSONAL_NAME = re.compile(r'(^|/)(ayur-experiment-[^/]*|personal/.*)$')


def check_personal(files):
    """No one's own self-experiment results in the repository: exports from the 'Test it on yourself' tool
    (ayur-experiment-*.json/.csv, or any file in the ayur-nof1 format) and anything under personal/."""
    for f in files:
        if PERSONAL_NAME.search(f):
            err('personal', f'{f}: personal experiment results must not be committed (see .gitignore)')
        elif f.endswith(('.json', '.csv')) and os.path.getsize(os.path.join(ROOT, f)) < 300000:
            with open(os.path.join(ROOT, f), encoding='utf-8', errors='replace') as fh:
                head = fh.read(400)
            if re.search(r'"format"\s*:\s*"ayur-nof1"', head):
                err('personal', f'{f}: looks like an exported self-experiment; personal results must not be committed')


CHECKS = {'well-formed': check_well_formed, 'provenance': check_provenance, 'sourced': check_sourced,
          'links': check_links, 'checked': lambda files: check_checked(), 'ledger': check_ledger,
          'personal': check_personal}


def main(argv):
    if '--list' in argv:
        print('\n'.join(CHECKS))
        return 0
    only = [a for a in argv if not a.startswith('-')]
    files = tracked_files()
    for name, fn in CHECKS.items():
        if only and name not in only:
            continue
        before = len(errors)
        fn(files)
        print(f'{name:12s} {"ok" if len(errors) == before else f"{len(errors) - before} problem(s)"}')
    for e in errors:
        print(e)
    return 1 if errors else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
