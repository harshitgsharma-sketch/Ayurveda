#!/usr/bin/env python3
"""CTRI reporting study (pre-registered in research/prereg/ctri-reporting.md).

  python3 -I analysis/ctri/study.py sample      # draw the seeded sample from data/ctri/ictrp_frame.csv
  python3 -I analysis/ctri/study.py search      # look each sampled trial up in Europe PMC and PubMed (cached)
  python3 -I analysis/ctri/study.py titlesearch # title words in Europe PMC (second route, cached)
  python3 -I analysis/ctri/study.py analyse     # Q1 from data/ctri/sample_screened.csv (+ hand-coded matches)

The frame comes from the WHO ICTRP search portal (CTRI's own search needs a CAPTCHA; see the report).
Searches use the Europe PMC REST API and NCBI E-utilities, both of which allow programmatic use. Responses
are cached in data/ctri/raw/ so the analysis re-runs offline.
"""
import csv, json, math, os, random, re, sys, time, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = os.path.join(ROOT, 'data', 'ctri')
RAW = os.path.join(D, 'raw')
SEED, N = 2027, 200
UA = {'User-Agent': 'ayurveda-guide-research/1.0 (python urllib)'}


def frame():
    return list(csv.DictReader(open(os.path.join(D, 'ictrp_frame.csv'), encoding='utf-8')))


def eligible(rows):
    # Pre-registered: completed by 2023-12-31. ICTRP's list has no completion date, so the proxy is
    # registered on or before 2021-12-31 and not "Recruiting" (a deviation, reported).
    return sorted((r for r in rows if r['registered'] <= '2021-12-31' and r['ictrp_status'] == 'Not recruiting'),
                  key=lambda r: r['trial_id'])


def sample():
    el = eligible(frame())
    picked = el if len(el) <= N else random.Random(SEED).sample(el, N)
    picked.sort(key=lambda r: r['trial_id'])
    with open(os.path.join(D, 'sample.csv'), 'w', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, fieldnames=['trial_id', 'registered', 'ictrp_status'], lineterminator='\n')
        w.writeheader()
        w.writerows(picked)
    print(f'{len(el)} eligible by the proxy; sampled {len(picked)} (seed {SEED})')


def get(url, path):
    if os.path.exists(path):
        return json.load(open(path, encoding='utf-8'))
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                data = json.loads(r.read().decode('utf-8'))
            json.dump(data, open(path, 'w', encoding='utf-8'))
            time.sleep(0.35)
            return data
        except Exception as e:  # noqa: BLE001
            time.sleep(2 * (attempt + 1))
            err = e
    raise SystemExit(f'failed: {url}: {err}')


def variants(tid):
    """CTRI/2018/04/013086 as written in papers: with and without zero padding."""
    m = re.match(r'CTRI/(\d{4})/(\d+)/(\d+)', tid)
    y, mo, n = m.groups()
    return sorted({tid, f'CTRI/{y}/{int(mo)}/{n}', f'CTRI/{y}/{mo}/{int(n)}', f'CTRI/{y}/{int(mo)}/{int(n)}'})


def search():
    os.makedirs(RAW, exist_ok=True)
    out = []
    for r in csv.DictReader(open(os.path.join(D, 'sample.csv'), encoding='utf-8')):
        tid, key = r['trial_id'], r['trial_id'].replace('/', '_')
        q = ' OR '.join(f'"{v}"' for v in variants(tid))
        ep = get('https://www.ebi.ac.uk/europepmc/webservices/rest/search?' + urllib.parse.urlencode(
            {'query': q, 'format': 'json', 'resultType': 'lite', 'pageSize': 25}), os.path.join(RAW, f'epmc_{key}.json'))
        pm = get('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?' + urllib.parse.urlencode(
            {'db': 'pubmed', 'term': ' OR '.join(f'"{v}"[All Fields]' for v in variants(tid)), 'retmode': 'json'}),
            os.path.join(RAW, f'pubmed_{key}.json'))
        hits = ep.get('resultList', {}).get('result', [])
        out.append({'trial_id': tid, 'epmc_hits': ep.get('hitCount', 0),
                    'epmc_first': '; '.join(f'{h.get("source")}:{h.get("id")} {h.get("pubYear")} {h.get("title", "")[:90]}'
                                            for h in hits[:3]),
                    'pubmed_ids': ';'.join(pm.get('esearchresult', {}).get('idlist', []))})
    with open(os.path.join(D, 'search_hits.csv'), 'w', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, fieldnames=list(out[0]), lineterminator='\n')
        w.writeheader()
        w.writerows(out)
    print(f'{sum(1 for o in out if o["epmc_hits"] or o["pubmed_ids"])} of {len(out)} trials have a hit by CTRI number')


STOP = set("""study studies clinical trial trials effect effects evaluate evaluation efficacy effectiveness safety management
ayurvedic ayurveda treatment patients patient comparative compare comparison role formulation formulations drug drugs medicine
medicines some with reference special randomised randomized controlled open label subjects healthy using through assess double
blind placebo form oral administration application local topical novel investigational product among their this that from into
under other about which there combined combination check whether within across selected people persons positive cases suffering
assessment intervention interventions therapy therapies human volunteers based mild moderate severe chronic acute effective
improving improve women female males adult adults children""".split())


def title_words(t):
    w = {x for x in re.sub(r'[^a-z ]', ' ', t.lower()).split() if len(x) >= 5 and x not in STOP}
    return sorted(w, key=lambda x: (-len(x), x))[:4]


def titlesearch():
    """Pre-registered second route: title words (the ICTRP public title) in Europe PMC, published from the
    registration year on. Candidates are then judged by hand in data/ctri/sample_screened.csv."""
    reg = {r['trial_id']: r['registered'] for r in csv.DictReader(open(os.path.join(D, 'sample.csv'), encoding='utf-8'))}
    out = []
    for r in csv.DictReader(open(os.path.join(D, 'sample_titles.tsv'), encoding='utf-8'), delimiter='\t'):
        tid, w = r['trial_id'], title_words(r['ictrp_public_title'])
        if len(w) < 2:
            out.append({'trial_id': tid, 'words': ' '.join(w), 'hits': '', 'top': ''})
            continue
        q = '(' + ' AND '.join(f'"{x}"' for x in w) + f') AND PUB_YEAR:[{reg[tid][:4]} TO 2026] AND (ayurved* OR herbal OR polyherbal)'
        d = get('https://www.ebi.ac.uk/europepmc/webservices/rest/search?' + urllib.parse.urlencode(
            {'query': q, 'format': 'json', 'resultType': 'lite', 'pageSize': 3}), os.path.join(RAW, f'title_{tid.replace("/", "_")}.json'))
        out.append({'trial_id': tid, 'words': ' '.join(w), 'hits': d.get('hitCount', 0),
                    'top': ' || '.join(f'{h.get("source")}:{h.get("id")} {h.get("pubYear")} {h.get("title", "")[:110]}'
                                       for h in d.get('resultList', {}).get('result', []))})
    with open(os.path.join(D, 'title_hits.csv'), 'w', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, fieldnames=['trial_id', 'words', 'hits', 'top'], lineterminator='\n')
        w.writeheader()
        w.writerows(out)
    print(f'{sum(1 for o in out if o["hits"])} of {len(out)} title searches returned something')


def wilson(k, n, z=1.96):
    if n == 0:
        return (float('nan'),) * 2
    p = k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return c - h, c + h


def rater_agreement(pub):
    p = os.path.join(D, 'direction_rater2.csv')
    if not os.path.exists(p):
        return None
    r2 = {r['trial_id']: r for r in csv.DictReader(open(p, encoding='utf-8'))}
    both = [r for r in pub if r['trial_id'] in r2]
    return {'n': len(both),
            'direction_agree': sum(r['direction'] == r2[r['trial_id']]['direction'] for r in both),
            'favourable_conclusion_agree': sum(r['favourable_conclusion'] == r2[r['trial_id']]['favourable_conclusion'] for r in both),
            'disagreements': {r['trial_id']: [r['direction'], r2[r['trial_id']]['direction']] for r in both
                              if r['direction'] != r2[r['trial_id']]['direction']}}


def analyse():
    rows = list(csv.DictReader(open(os.path.join(D, 'sample_screened.csv'), encoding='utf-8')))
    inc = [r for r in rows if r['eligible'] == 'yes']
    pub = [r for r in inc if r['published'] == 'yes']
    grey = [r for r in inc if r['published'] == 'grey']
    lo, hi = wilson(len(pub), len(inc))
    direction = {}
    for r in pub:
        direction[r['direction'] or 'unknown'] = direction.get(r['direction'] or 'unknown', 0) + 1
    lags = sorted(int(r['pub_year']) - int(r['registered'][:4]) for r in pub if r['pub_year'])
    res = {
        'frame': len(frame()), 'eligible_by_proxy': len(eligible(frame())), 'sampled': len(rows),
        'excluded_on_screening': {k: sum(1 for r in rows if r['eligible'] == 'no' and r['exclude_reason'] == k)
                                  for k in sorted({r['exclude_reason'] for r in rows if r['eligible'] == 'no'})},
        'included': len(inc), 'published': len(pub), 'published_share': round(len(pub) / len(inc), 3) if inc else None,
        'published_wilson95': [round(lo, 3), round(hi, 3)], 'grey': len(grey),
        'found_by': {k: sum(1 for r in pub if r['found_by'] == k) for k in sorted({r['found_by'] for r in pub})},
        'direction_of_published': direction,
        'years_registration_to_publication_median': lags[len(lags) // 2] if lags else None,
        'null_primary_but_favourable_conclusion': sum(1 for r in pub if r['direction'] == 'null' and r['favourable_conclusion'] == 'yes'),
        'direction_rater_agreement': rater_agreement(pub),
        'Q2': 'not testable: no CTRI results summaries could be read (CTRI search needs a CAPTCHA) and ICTRP lists none',
    }
    json.dump(res, open(os.path.join(ROOT, 'analysis', 'ctri', 'results.json'), 'w', encoding='utf-8'), indent=1)
    print(json.dumps(res, indent=1))


if __name__ == '__main__':
    {'sample': sample, 'search': search, 'titlesearch': titlesearch, 'analyse': analyse}[sys.argv[1] if len(sys.argv) > 1 else 'analyse']()
