#!/usr/bin/env python3
"""Claim genealogy: which remedy -> condition pairs recur across channels, and who says them first.

Usage: python3 -I analysis/claim_genealogy.py   (after title_rhetoric.py has written analysis/out/titles_tagged.csv)

A "claim" here is a (remedy, condition) pair named in the same title, e.g. fenugreek + diabetes.
That is a proxy: a title naming both usually recommends the remedy for the condition, but not always.
Dates are approximate (YouTube's "N years ago"), and re-uploads carry the re-upload date (Rajiv Dixit
died in 2010; his channel re-posts old lectures), so "first" means first upload in this inventory.

Writes analysis/out/claims_pairs.csv, analysis/out/genealogy.json (for the site) and prints a report.
"""
import csv, itertools, json, math, os, statistics as st
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'analysis', 'out')


def main():
    rows = list(csv.DictReader(open(os.path.join(OUT, 'titles_tagged.csv'), encoding='utf-8')))
    pairs = defaultdict(list)
    for r in rows:
        r['views'] = int(r['views'])
        rem = [x for x in r['remedies'].split(';') if x]
        con = [x for x in r['conditions'].split(';') if x]
        for a, b in itertools.product(rem, con):
            pairs[(a, b)].append(r)
    n_channels = len({r['channel'] for r in rows})

    table = []
    for (rem, con), vs in pairs.items():
        chans = defaultdict(list)
        for v in vs:
            chans[v['channel']].append(v)
        firsts = {}
        for ch, cv in chans.items():
            ys = [int(v['year']) for v in cv if v['year'].isdigit()]
            if ys:
                firsts[ch] = min(ys)
        order = sorted(firsts, key=lambda c: firsts[c])
        table.append({
            'remedy': rem, 'condition': con, 'videos': len(vs), 'channels': len(chans),
            'views': sum(v['views'] for v in vs),
            'cure_share': sum('cure' in v['rhetoric'] for v in vs) / len(vs),
            'first_year': min(firsts.values()) if firsts else None,
            'first_channels': [c for c in order if firsts[c] == firsts[order[0]]] if order else [],
            'spread': [[c, firsts[c]] for c in order],
            'top_video': max(vs, key=lambda v: v['views'])['video_id'],
        })
    table.sort(key=lambda t: (-t['channels'], -t['views']))

    with open(os.path.join(OUT, 'claims_pairs.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(['remedy', 'condition', 'videos', 'channels', 'views', 'cure_share', 'first_year', 'first_channels', 'spread', 'top_video'])
        for t in table:
            w.writerow([t['remedy'], t['condition'], t['videos'], t['channels'], t['views'], round(t['cure_share'], 3),
                        t['first_year'], ';'.join(t['first_channels']), ' > '.join(f'{c}:{y}' for c, y in t['spread']), t['top_video']])

    # Concentration: how much of the remedy-for-condition content sits in a few pairs?
    tot_v = sum(t['videos'] for t in table)
    tot_views = sum(t['views'] for t in table)
    by_views = sorted(table, key=lambda t: -t['views'])
    conc = {f'top{k}': {'videos': sum(t['videos'] for t in by_views[:k]) / tot_v,
                         'views': sum(t['views'] for t in by_views[:k]) / tot_views} for k in (10, 20, 50)}
    # Gini over pair views
    xs = sorted(t['views'] for t in table)
    n = len(xs)
    gini = (2 * sum((i + 1) * x for i, x in enumerate(xs)) / (n * sum(xs))) - (n + 1) / n

    canon = [t for t in table if t['channels'] >= 5]
    multi = [t for t in table if t['channels'] >= 3]

    # Lead-lag: for pairs in >=3 channels, how early is each channel (0 = first, 1 = last)?
    early = defaultdict(list)
    for t in multi:
        sp = t['spread']
        ys = sorted({y for _, y in sp})
        if len(ys) < 2:
            continue
        for c, y in sp:
            early[c].append(ys.index(y) / (len(ys) - 1))
    lead = {c: {'pairs': len(v), 'mean_rank': st.mean(v)} for c, v in early.items()}

    # Channel similarity: Jaccard over the pairs each channel uses (>=2 videos on that pair)
    uses = defaultdict(set)
    for t in table:
        for c, _ in t['spread']:
            uses[c].add((t['remedy'], t['condition']))
    chans = sorted(uses)
    sim = {f'{a}|{b}': len(uses[a] & uses[b]) / len(uses[a] | uses[b]) for a, b in itertools.combinations(chans, 2)}

    # Remedy breadth: how many different conditions each remedy is pitched for ("panacea score")
    breadth = defaultdict(set)
    for t in table:
        breadth[t['remedy']].add(t['condition'])
    rem_views = Counter()
    for t in table:
        rem_views[t['remedy']] += t['views']

    out = {
        'n_pairs': len(table), 'n_pair_videos': tot_v, 'gini_views': gini, 'concentration': conc,
        'canon_5plus_channels': [{k: t[k] for k in ('remedy', 'condition', 'videos', 'channels', 'views', 'cure_share', 'first_year', 'first_channels', 'spread', 'top_video')} for t in canon],
        'pairs_3plus_channels': len(multi), 'pairs_1_channel': sum(t['channels'] == 1 for t in table),
        'lead_lag': lead, 'channel_similarity': sim,
        'remedy_breadth': sorted(([r, len(c), rem_views[r]] for r, c in breadth.items()), key=lambda x: -x[1]),
        'top_pairs': [{k: t[k] for k in ('remedy', 'condition', 'videos', 'channels', 'views', 'cure_share', 'first_year', 'spread', 'top_video')} for t in by_views[:60]],
        'n_channels': n_channels,
    }
    json.dump(out, open(os.path.join(OUT, 'genealogy.json'), 'w'), indent=1, ensure_ascii=False)

    print(f"pairs={len(table)} pair-videos={tot_v} gini(views)={gini:.2f}")
    print('concentration', {k: {kk: round(vv, 2) for kk, vv in v.items()} for k, v in conc.items()})
    print(f"pairs in >=3 channels: {len(multi)}; >=5 channels (canon): {len(canon)}; single-channel: {out['pairs_1_channel']}")
    print('\nCANON (>=5 channels):')
    for t in canon[:30]:
        print(f"  {t['remedy']:>13} -> {t['condition']:<12} ch={t['channels']} vids={t['videos']:3} views={t['views']/1e6:6.1f}M cure={t['cure_share']:.2f} first={t['first_year']} {','.join(t['first_channels'])[:40]}")
    print('\nLEAD (0 = first to a shared claim):')
    for c, v in sorted(lead.items(), key=lambda kv: kv[1]['mean_rank']):
        print(f"  {c[:26]:26} pairs={v['pairs']:3} mean_rank={v['mean_rank']:.2f}")
    print('\nREMEDY BREADTH (conditions pitched):', out['remedy_breadth'][:15])
    print('\nMOST SIMILAR CHANNEL PAIRS:', sorted(sim.items(), key=lambda kv: -kv[1])[:8])


if __name__ == '__main__':
    main()
