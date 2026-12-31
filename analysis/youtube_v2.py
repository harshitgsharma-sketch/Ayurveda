#!/usr/bin/env python3
"""Regional and English YouTube study (v2): cure-language shares and claim genealogy across languages.

Usage:
  python3 -I analysis/youtube_v2.py sample     # draw the blind validation sample (seed 2027), titles only
  python3 -I analysis/youtube_v2.py            # run the pre-registered analysis

Pre-registration: research/prereg/youtube-v2.md (committed before this script).
Reads data/youtube_v2/<handle>/videos_inventory.csv and v1's data/youtube/*/videos_inventory.csv.
v1's own outputs in analysis/out/ are not touched. Writes analysis/out_v2/.

One classifier for both sets: the frozen merged lexicon (lexicon.py + lexicon_regional.py) tags v1 and v2
titles alike. v1's published shares (analysis/out/titles_tagged.csv, v1 lexicon) are reported as a check.
"""
import csv, glob, itertools, json, math, os, random, statistics as st, sys
from collections import Counter, defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lexicon_regional as R
from title_rhetoric import stratified_effect

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'analysis', 'out_v2')
VAL = os.path.join(ROOT, 'analysis', 'validation', 'cure_labels_v2.csv')
SEED = 2027

# Language of each studied channel (pre-registered list plus the reported substitutes).
LANG = {
    'DrXavier': 'ml', 'villagetipsofficial': 'ml',
    'ethnichealthcaredr.b.yogav9240': 'ta', 'UnaveaMarunthu': 'ta',
    'drvinayakhebbar': 'kn', 'AyurvedTipsKannada': 'kn', 'DrGowriammaAstrologyAyurveda': 'kn',
    'arhamayurvedmarathi': 'mr', 'jivansanjivanihealth': 'mr',
    'DrTapasDebAYURVEDA': 'bn', 'KnowledgeforGoodHealth': 'bn', 'dr.alokedebnath7938': 'bn',
    'Manhar.D.PatelOfficial': 'gu', 'healthtipsgujarati88': 'gu',
    'TheChopraWell': 'en', 'JohnDouillardsLifeSpa': 'en', 'banyanbotanicals': 'en', 'EasyAyurvedaEnglish': 'en',
}
MIN_VIDEOS = 100  # substitution rule


def read_inv(path, ch):
    rows = []
    for r in csv.DictReader(open(path, encoding='utf-8')):
        try:
            views = int(r['views'] or 0)
        except ValueError:
            views = 0
        t = R.clean_title(r['title'])
        rows.append({
            'channel': ch, 'video_id': r['video_id'], 'year': (r['approx_date'] or '')[:4],
            'short': r['is_short'] == '1', 'views': views, 'title': r['title'],
            'rhetoric': sorted(R.rhetoric(t)), 'conditions': sorted(R.conditions(t)), 'remedies': sorted(R.remedies(t)),
        })
    for r in rows:
        r['cure'] = 'cure' in r['rhetoric']
        r['lv'] = math.log10(r['views'] + 1)
    return rows


def studied():
    """Channels in the study after the substitution rule: the inventory must hold >= MIN_VIDEOS titles."""
    chans, dropped = {}, {}
    for f in sorted(glob.glob(os.path.join(ROOT, 'data/youtube_v2/*/videos_inventory.csv'))):
        ch = f.split(os.sep)[-2]
        rows = read_inv(f, ch)
        (chans if len(rows) >= MIN_VIDEOS else dropped)[ch] = rows
    return chans, dropped


def v1():
    out = {}
    for f in sorted(glob.glob(os.path.join(ROOT, 'data/youtube/*/videos_inventory.csv'))):
        ch = f.split(os.sep)[-2]
        out[ch] = read_inv(f, ch)
    return out


def lang_of(ch):
    return LANG[ch]


def draw_sample():
    chans, _ = studied()
    rnd = random.Random(SEED)
    by_lang = defaultdict(list)
    for ch, rows in chans.items():
        by_lang[lang_of(ch)] += rows
    os.makedirs(os.path.dirname(VAL), exist_ok=True)
    with open(VAL, 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(['lang', 'channel', 'video_id', 'title', 'cure_promise'])
        for lang in sorted(by_lang):
            pool = sorted(by_lang[lang], key=lambda r: (r['channel'], r['video_id']))
            for r in rnd.sample(pool, min(30, len(pool))):
                w.writerow([lang, r['channel'], r['video_id'], r['title'], ''])
    print('wrote', VAL)


def validation(chans):
    if not os.path.exists(VAL):
        return {}
    pred = {r['video_id']: r['cure'] for rows in chans.values() for r in rows}
    res = {}
    rows = list(csv.DictReader(open(VAL, encoding='utf-8')))
    for lang in sorted({r['lang'] for r in rows}):
        tp = fp = fn = tn = 0
        for r in rows:
            if r['lang'] != lang or r['cure_promise'] == '':
                continue
            y, p = r['cure_promise'] == '1', pred.get(r['video_id'], False)
            tp += y and p; fp += (not y) and p; fn += y and not p; tn += (not y) and not p
        prec = tp / (tp + fp) if tp + fp else None
        rec = tp / (tp + fn) if tp + fn else None
        res[lang] = {'n': tp + fp + fn + tn, 'labelled_cure': tp + fn, 'flagged': tp + fp, 'tp': tp,
                     'precision': prec, 'recall': rec,
                     # precision < 0.8 excludes the language; with no flagged titles precision is undefined and the
                     # language stays in (the classifier made no false claim in the sample), as stated in the report.
                     'excluded': prec is not None and prec < 0.8}
    return res


def share(rows):
    return sum(r['cure'] for r in rows) / len(rows) if rows else float('nan')


def perm_two_groups(a, b, iters=20000, seed=SEED, alternative='two-sided', stat='mean'):
    """Permutation test on channel-level values. Exact when the number of splits is small."""
    pooled = a + b
    n = len(a)
    f = (lambda x, y: st.mean(x) - st.mean(y))
    obs = f(a, b)
    combos = math.comb(len(pooled), n)
    count = total = 0

    def hit(d):
        if alternative == 'two-sided':
            return abs(d) >= abs(obs) - 1e-12
        if alternative == 'less':
            return d <= obs + 1e-12
        return d >= obs - 1e-12
    if combos <= 200000:
        idx = range(len(pooled))
        for c in itertools.combinations(idx, n):
            cs = set(c)
            x = [pooled[i] for i in c]
            y = [pooled[i] for i in idx if i not in cs]
            total += 1
            count += hit(f(x, y))
        return obs, count / total, 'exact'
    rnd = random.Random(seed)
    for _ in range(iters):
        p = pooled[:]
        rnd.shuffle(p)
        total += 1
        count += hit(f(p[:n], p[n:]))
    return obs, (count + 1) / (total + 1), f'{iters} permutations'


def mann_whitney_u(a, b):
    u = 0.0
    for x in a:
        for y in b:
            u += 1 if x > y else 0.5 if x == y else 0
    return u


def perm_mwu(a, b, iters=20000, seed=SEED):
    """Two-sided permutation p for Mann-Whitney U (the pre-registered H1 test)."""
    n1, n2 = len(a), len(b)
    mu = n1 * n2 / 2
    obs = mann_whitney_u(a, b)
    pooled = a + b
    rnd = random.Random(seed)
    more = 0
    for _ in range(iters):
        p = pooled[:]
        rnd.shuffle(p)
        if abs(mann_whitney_u(p[:n1], p[n1:]) - mu) >= abs(obs - mu) - 1e-12:
            more += 1
    return obs, (more + 1) / (iters + 1)


def stratified_perm_one_sided(rows, iters=2000, seed=SEED):
    flag = lambda r: r['cure']
    obs, strata = stratified_effect(rows, flag)
    rnd = random.Random(seed)
    groups = list(strata.values())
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
        if den and num / den >= obs:
            more += 1
    n_strata = sum(1 for g in groups if sum(flag(r) for r in g) >= 2 and sum(not flag(r) for r in g) >= 2)
    return obs, (more + 1) / (iters + 1), n_strata


def holm(ps):
    order = sorted(ps, key=lambda k: ps[k])
    m = len(order)
    out, running = {}, 0.0
    for i, k in enumerate(order):
        running = max(running, min(1.0, (m - i) * ps[k]))
        out[k] = running
    return out


def pairs(rows):
    d = defaultdict(list)
    for r in rows:
        for a, b in itertools.product(r['remedies'], r['conditions']):
            d[(a, b)].append(r)
    return d


def main():
    if sys.argv[1:] == ['sample']:
        return draw_sample()
    os.makedirs(OUT, exist_ok=True)
    chans, dropped = studied()
    old = v1()
    val = validation(chans)
    excluded = {l for l, v in val.items() if v['excluded']}

    ch_share = {ch: share(rows) for ch, rows in chans.items()}
    v1_share = {ch: share(rows) for ch, rows in old.items()}
    published = {}
    pub = os.path.join(ROOT, 'analysis', 'out', 'titles_tagged.csv')
    if os.path.exists(pub):
        tmp = defaultdict(list)
        for r in csv.DictReader(open(pub, encoding='utf-8')):
            tmp[r['channel']].append('cure' in r['rhetoric'].split(';'))
        published = {ch: sum(v) / len(v) for ch, v in tmp.items()}

    regional = [ch for ch in chans if lang_of(ch) != 'en' and lang_of(ch) not in excluded]
    english = [ch for ch in chans if lang_of(ch) == 'en' and 'en' not in excluded]

    res = {'generated_by': 'analysis/youtube_v2.py', 'prereg': 'research/prereg/youtube-v2.md',
           'channels': {ch: {'lang': lang_of(ch), 'titles': len(rows), 'cure_share': ch_share[ch],
                             'cure_titles': sum(r['cure'] for r in rows), 'views': sum(r['views'] for r in rows)}
                        for ch, rows in chans.items()},
           'dropped_by_substitution_rule': {ch: len(rows) for ch, rows in dropped.items()},
           'v1_channels': {ch: {'titles': len(rows), 'cure_share_merged_lexicon': v1_share[ch],
                                'cure_share_published': published.get(ch)} for ch, rows in old.items()},
           'validation': val, 'excluded_languages': sorted(excluded)}

    by_lang = defaultdict(list)
    for ch, rows in chans.items():
        by_lang[lang_of(ch)] += rows
    res['languages'] = {l: {'titles': len(rs), 'cure_share': share(rs), 'channels': sorted({r['channel'] for r in rs})}
                        for l, rs in sorted(by_lang.items())}

    a = [ch_share[c] for c in regional]
    b = list(v1_share.values())
    u, p1 = perm_mwu(a, b)
    h1 = {'test': 'two-sided permutation Mann-Whitney U, channel cure shares', 'n_regional': len(a), 'n_v1': len(b),
          'mean_regional': st.mean(a) if a else None, 'mean_v1': st.mean(b), 'median_regional': st.median(a) if a else None,
          'median_v1': st.median(b), 'U': u, 'p': p1}
    pub_b = [v for v in published.values()]
    if pub_b and a:
        _, p1s = perm_mwu(a, pub_b)
        h1['sensitivity_v1_published_shares'] = {'mean_v1': st.mean(pub_b), 'p': p1s}
    obs2, p2, how2 = perm_two_groups([ch_share[c] for c in english], a, alternative='less')
    h2 = {'test': 'one-sided permutation on the mean (English < regional)', 'n_english': len(english), 'n_regional': len(a),
          'mean_english': st.mean([ch_share[c] for c in english]) if english else None,
          'diff': obs2, 'p': p2, 'method': how2}
    keep = [r for ch in regional + english for r in chans[ch]]
    obs3, p3, ns = stratified_perm_one_sided(keep)
    h3 = {'test': 'stratified log10-views difference, cure minus other, 2,000 within-stratum permutations, one-sided',
          'effect_log10': obs3, 'ratio': 10 ** obs3 if obs3 == obs3 else None, 'p': p3, 'strata_used': ns,
          'titles': len(keep), 'cure_titles': sum(r['cure'] for r in keep)}
    adj = holm({'H1': p1, 'H2': p2, 'H3': p3})
    for k, h in (('H1', h1), ('H2', h2), ('H3', h3)):
        h['p_holm'] = adj[k]
        h['supported'] = adj[k] < 0.05
    res['H1'], res['H2'], res['H3'] = h1, h2, h3

    # Genealogy
    old_rows = [r for rows in old.values() for r in rows]
    new_rows = [r for rows in chans.values() for r in rows]
    v1_pairs_pub = []
    cp = os.path.join(ROOT, 'analysis', 'out', 'claims_pairs.csv')
    if os.path.exists(cp):
        v1_pairs_pub = [(r['remedy'], r['condition'], int(r['views'])) for r in csv.DictReader(open(cp, encoding='utf-8'))]
    top10 = [(a_, b_) for a_, b_, _ in sorted(v1_pairs_pub, key=lambda t: -t[2])[:10]]
    np_ = pairs(new_rows)
    op = pairs(old_rows)
    g1 = [{'remedy': a_, 'condition': b_, 'new_channels': sorted({r['channel'] for r in np_.get((a_, b_), [])}),
           'new_languages': sorted({lang_of(r['channel']) for r in np_.get((a_, b_), [])})} for a_, b_ in top10]
    travelled = sum(1 for g in g1 if g['new_channels'])
    res['G1'] = {'v1_top10_by_views': g1, 'appear_in_new_languages': travelled, 'threshold': 5, 'travels': travelled >= 5}
    groups = defaultdict(set)
    for (a_, b_), rs in op.items():
        groups[(a_, b_)].add('hi/te (v1)')
    for (a_, b_), rs in np_.items():
        for r in rs:
            groups[(a_, b_)].add(lang_of(r['channel']))
    allp = defaultdict(list)
    for k, rs in op.items():
        allp[k] += rs
    for k, rs in np_.items():
        allp[k] += rs
    g2 = [{'remedy': a_, 'condition': b_, 'language_groups': sorted(groups[(a_, b_)]), 'n_groups': len(groups[(a_, b_)]),
           'videos': len(allp[(a_, b_)]), 'views': sum(r['views'] for r in allp[(a_, b_)]),
           'cure_share': sum(r['cure'] for r in allp[(a_, b_)]) / len(allp[(a_, b_)])}
          for (a_, b_) in groups if len(groups[(a_, b_)]) >= 3]
    g2.sort(key=lambda t: (-t['n_groups'], -t['views']))
    res['G2'] = {'pan_indian_pairs': g2, 'n': len(g2)}
    newp = [k for k in np_ if k not in op]
    res['G3'] = {'new_pairs': len(np_), 'not_in_v1': len(newp), 'share_new': len(newp) / len(np_) if np_ else None,
                 'examples_by_views': [{'remedy': a_, 'condition': b_, 'views': sum(r['views'] for r in np_[(a_, b_)]),
                                        'languages': sorted({lang_of(r['channel']) for r in np_[(a_, b_)]})}
                                       for a_, b_ in sorted(newp, key=lambda k: -sum(r['views'] for r in np_[k]))[:15]]}

    # Most-viewed cure titles per language (descriptive; for the channel notes)
    res['top_cure_titles'] = {l: [{'channel': r['channel'], 'video_id': r['video_id'], 'views': r['views'], 'title': r['title']}
                                  for r in sorted([r for r in rs if r['cure']], key=lambda r: -r['views'])[:5]]
                              for l, rs in by_lang.items()}

    with open(os.path.join(OUT, 'youtube_v2_results.json'), 'w', encoding='utf-8') as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    with open(os.path.join(OUT, 'titles_tagged_v2.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(['lang', 'channel', 'video_id', 'year', 'short', 'views', 'rhetoric', 'conditions', 'remedies', 'title'])
        for ch in sorted(chans):
            for r in chans[ch]:
                w.writerow([lang_of(ch), ch, r['video_id'], r['year'], int(r['short']), r['views'], ';'.join(r['rhetoric']),
                            ';'.join(r['conditions']), ';'.join(r['remedies']), r['title']])

    print(f"{len(chans)} channels, {len(new_rows)} titles; dropped {res['dropped_by_substitution_rule']}")
    for ch in sorted(chans, key=lambda c: (lang_of(c), c)):
        print(f"  {lang_of(ch)} {ch:34s} {len(chans[ch]):5d} titles  cure {ch_share[ch]:.3f}")
    print('validation:', json.dumps(val))
    for k in ('H1', 'H2', 'H3'):
        print(k, json.dumps({x: y for x, y in res[k].items() if not isinstance(y, dict)}))
    print('G1', travelled, '/ 10;  G2', len(g2), 'pan-Indian pairs;  G3 share new', res['G3']['share_new'])


if __name__ == '__main__':
    main()
