#!/usr/bin/env python3
"""Cure-language index: tag every inventoried title and test hypotheses about cure rhetoric.

Usage: python3 -I analysis/title_rhetoric.py            (from the repo root)

Writes analysis/out/titles_tagged.csv and analysis/out/rhetoric_results.json, and prints a report.
Standard library only. Views are log10-transformed; comparisons are made inside strata of
channel x format (Short / long) x upload year, so a channel's size, its format mix and video age
can't produce the effect on their own. Significance comes from permuting the cure label inside strata.
"""
import csv, glob, json, math, os, random, statistics as st, sys
from collections import Counter, defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lexicon as L

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'analysis', 'out')
RECALL = 0.72  # held-out recall of the 'cure' tier before the final fixes (analysis/validation); precision 1.00


def load():
    rows = []
    for f in sorted(glob.glob(os.path.join(ROOT, 'data/youtube/*/videos_inventory.csv'))):
        ch = f.split(os.sep)[-2]
        for r in csv.DictReader(open(f, encoding='utf-8')):
            try:
                views = int(r['views'] or 0)
            except ValueError:
                views = 0
            t = L.clean_title(r['title'])
            rows.append({
                'channel': ch, 'video_id': r['video_id'], 'year': r['approx_date'][:4],
                'short': r['is_short'] == '1', 'views': views, 'title': r['title'],
                'rhetoric': sorted(L.rhetoric(t)), 'conditions': sorted(L.conditions(t)),
                'remedies': sorted(L.remedies(t)),
            })
    for r in rows:
        r['cure'] = 'cure' in r['rhetoric']
        r['dmra'] = bool(set(r['conditions']) & L.DMRA)
        r['lv'] = math.log10(r['views'] + 1)
    return rows


def stratified_effect(rows, flag):
    """Mean within-stratum difference in log10 views (flag minus not), weighted by the smaller group."""
    strata = defaultdict(list)
    for r in rows:
        strata[(r['channel'], r['short'], r['year'])].append(r)
    num = den = 0.0
    for g in strata.values():
        a = [r['lv'] for r in g if flag(r)]
        b = [r['lv'] for r in g if not flag(r)]
        if len(a) >= 2 and len(b) >= 2:
            w = min(len(a), len(b))
            num += w * (st.mean(a) - st.mean(b))
            den += w
    return num / den if den else float('nan'), strata


def permutation_p(rows, flag, iters=2000, seed=1):
    obs, strata = stratified_effect(rows, flag)
    rnd = random.Random(seed)
    groups = [g for g in strata.values()]
    labels = [[flag(r) for r in g] for g in groups]
    more = 0
    for _ in range(iters):
        num = den = 0.0
        for g, lab in zip(groups, labels):
            lab = lab[:]
            rnd.shuffle(lab)
            a = [r['lv'] for r, l in zip(g, lab) if l]
            b = [r['lv'] for r, l in zip(g, lab) if not l]
            if len(a) >= 2 and len(b) >= 2:
                w = min(len(a), len(b))
                num += w * (st.mean(a) - st.mean(b))
                den += w
        if den and abs(num / den) >= abs(obs):
            more += 1
    return obs, (more + 1) / (iters + 1)


def spearman(x, y):
    def rank(v):
        o = sorted(range(len(v)), key=lambda i: v[i])
        r = [0.0] * len(v)
        i = 0
        while i < len(o):
            j = i
            while j + 1 < len(o) and v[o[j + 1]] == v[o[i]]:
                j += 1
            for k in range(i, j + 1):
                r[o[k]] = (i + j) / 2
            i = j + 1
        return r
    rx, ry = rank(x), rank(y)
    mx, my = st.mean(rx), st.mean(ry)
    cov = sum((a - mx) * (b - my) for a, b in zip(rx, ry))
    return cov / math.sqrt(sum((a - mx) ** 2 for a in rx) * sum((b - my) ** 2 for b in ry))


def share(rows, flag):
    return sum(flag(r) for r in rows) / len(rows) if rows else float('nan')


def view_share(rows, flag):
    tot = sum(r['views'] for r in rows)
    return sum(r['views'] for r in rows if flag(r)) / tot if tot else float('nan')


def main():
    rows = load()
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, 'titles_tagged.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(['channel', 'video_id', 'year', 'short', 'views', 'rhetoric', 'conditions', 'remedies', 'title'])
        for r in rows:
            w.writerow([r['channel'], r['video_id'], r['year'], int(r['short']), r['views'],
                        ';'.join(r['rhetoric']), ';'.join(r['conditions']), ';'.join(r['remedies']), r['title']])

    res = {'n_videos': len(rows), 'recall_used': RECALL}
    cure = lambda r: r['cure']
    res['overall'] = {
        'cure_share_titles': share(rows, cure), 'cure_share_views': view_share(rows, cure),
        'cure_share_titles_recall_adjusted': share(rows, cure) / RECALL,
        **{f'{k}_share': share(rows, lambda r, k=k: k in r['rhetoric']) for k in L.RHETORIC},
    }

    # H1: cure premium within channel x format x year
    eff, p = permutation_p(rows, cure)
    res['H1_cure_view_premium'] = {'log10_diff': eff, 'ratio': 10 ** eff, 'perm_p': p}
    for k in ['deadline', 'no_medicine', 'panacea', 'clickbait']:
        e, pp = permutation_p(rows, lambda r, k=k: k in r['rhetoric'], iters=1000)
        res[f'H1b_{k}_view_premium'] = {'log10_diff': e, 'ratio': 10 ** e, 'perm_p': pp}
    # Per channel premium (no permutation; descriptive)
    per = {}
    for ch in sorted({r['channel'] for r in rows}):
        sub = [r for r in rows if r['channel'] == ch]
        e, _ = stratified_effect(sub, cure)
        per[ch] = {'n': len(sub), 'cure_share': share(sub, cure), 'cure_view_share': view_share(sub, cure),
                   'premium_ratio': 10 ** e if e == e else None,
                   'median_views': st.median(r['views'] for r in sub),
                   'shorts_share': share(sub, lambda r: r['short'])}
    res['per_channel'] = per

    # H2: trend by year (pooled and within channel)
    by_year = defaultdict(list)
    for r in rows:
        if r['year'].isdigit():
            by_year[int(r['year'])].append(r)
    years = [y for y in sorted(by_year) if len(by_year[y]) >= 100]
    res['H2_trend'] = {
        'by_year': {y: {'n': len(by_year[y]), 'cure_share': share(by_year[y], cure)} for y in years},
        'spearman_pooled': spearman(years, [share(by_year[y], cure) for y in years]),
    }
    within = {}
    for ch in per:
        ys = defaultdict(list)
        for r in rows:
            if r['channel'] == ch and r['year'].isdigit():
                ys[int(r['year'])].append(r)
        yy = [y for y in sorted(ys) if len(ys[y]) >= 15]
        if len(yy) >= 4:
            within[ch] = spearman(yy, [share(ys[y], cure) for y in yy])
    res['H2_trend']['within_channel_spearman'] = within

    # H3: Shorts vs long
    res['H3_format'] = {'short': share([r for r in rows if r['short']], cure),
                        'long': share([r for r in rows if not r['short']], cure)}

    # H4: DMRA-schedule diseases
    cr = [r for r in rows if r['cure']]
    res['H4_dmra'] = {
        'cure_titles_naming_condition': share(cr, lambda r: bool(r['conditions'])),
        'cure_titles_naming_dmra_condition': share(cr, lambda r: r['dmra']),
        'n_cure_dmra_videos': sum(r['dmra'] for r in cr),
        'views_cure_dmra': sum(r['views'] for r in cr if r['dmra']),
        'by_condition': Counter(c for r in cr for c in r['conditions']).most_common(),
    }

    # H5: condition-level cure share (which diseases attract cure language)
    cond_rows = defaultdict(list)
    for r in rows:
        for c in r['conditions']:
            cond_rows[c].append(r)
    res['H5_condition_cure_share'] = {c: {'n': len(v), 'cure_share': share(v, cure)}
                                      for c, v in sorted(cond_rows.items(), key=lambda kv: -len(kv[1])) if len(v) >= 40}

    # H6: between channels, cure share vs median views
    chs = list(per)
    res['H6_between_channel_spearman'] = spearman([per[c]['cure_share'] for c in chs], [per[c]['median_views'] for c in chs])

    json.dump(res, open(os.path.join(OUT, 'rhetoric_results.json'), 'w'), indent=1, ensure_ascii=False, default=str)
    print(json.dumps({k: v for k, v in res.items() if k not in ('per_channel',)}, indent=1, ensure_ascii=False, default=str)[:6000])
    print('\nPer channel:')
    for ch, v in sorted(per.items(), key=lambda kv: -kv[1]['cure_share']):
        print(f"  {ch[:26]:26} n={v['n']:5} cure={v['cure_share']:.2f} cure_views={v['cure_view_share']:.2f} "
              f"premium={v['premium_ratio'] and round(v['premium_ratio'], 2)} shorts={v['shorts_share']:.2f}")


if __name__ == '__main__':
    main()
