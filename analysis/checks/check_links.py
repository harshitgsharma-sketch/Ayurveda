#!/usr/bin/env python3
"""Check every external link in the guide, research notes and data files.

    python3 -I analysis/checks/check_links.py            # report; exit 1 if any link is gone (404/410/no host)
    python3 -I analysis/checks/check_links.py --limit 50 # a quick sample

Publishers often refuse automated requests (403, 429, browser checks); those are reported as "blocked",
not as broken, because a person can still open them. Run weekly by .github/workflows/links.yml.
"""
import concurrent.futures as cf, json, os, re, sys, urllib.error, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
URL = re.compile(r'https?://[^\s\'"<>\]\[`|;]+[^\s\'"<>\]\[`|,;.:*]')
SKIP = re.compile(r'<|\$\{|example\.|localhost|127\.0\.0\.1|youtube\.com/@$|watch\?v=$|^https://fonts\.g')


def trim(u):
    """Drop a closing bracket that belongs to the surrounding markdown, keeping balanced ones (Wikipedia)."""
    u = u.rstrip('*')
    while u.endswith(')') and u.count(')') > u.count('('):
        u = u[:-1]
    return u
GONE = {404, 410}


def urls():
    found = {}
    for d, dirs, files in os.walk(ROOT):
        dirs[:] = [x for x in dirs if x not in {'.git', '.claude', 'node_modules', 'raw', 'youtube', 'out'}]
        for f in files:
            if f.endswith(('.md', '.json', '.html')) and f not in ('answers.json', 'grades.json'):
                p = os.path.join(d, f)
                for u in map(trim, URL.findall(open(p, encoding='utf-8', errors='ignore').read())):
                    if not SKIP.search(u):
                        found.setdefault(u, os.path.relpath(p, ROOT))
    return found


def probe(u):
    req = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (link checker; Ayurveda guide)'}, method='GET')
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return e.code
    except Exception as e:  # DNS failure, timeout, TLS
        return f'error: {type(e).__name__}'


def main(argv):
    limit = int(argv[argv.index('--limit') + 1]) if '--limit' in argv else None
    found = urls()
    items = sorted(found.items())[:limit]
    with cf.ThreadPoolExecutor(8) as ex:
        res = dict(zip([u for u, _ in items], ex.map(probe, [u for u, _ in items])))
    gone = {u: s for u, s in res.items() if s in GONE or (isinstance(s, str) and 'URLError' in s)}
    blocked = {u: s for u, s in res.items() if u not in gone and not (isinstance(s, int) and 200 <= s < 300)}
    print(f'{len(res)} links: {len(res) - len(gone) - len(blocked)} ok, {len(blocked)} blocked or slow, {len(gone)} gone')
    for u, s in sorted(gone.items()):
        print(f'GONE {s}  {u}  (in {found[u]})')
    for u, s in sorted(blocked.items()):
        print(f'blocked {s}  {u}')
    return 1 if gone else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
