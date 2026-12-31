#!/usr/bin/env python3
"""How often each self-experiment design gives the right verdict, simulated with the site's own analysis.

Extends analysis/nof1_sim.py (which simulated a block-label permutation test at p < 0.05). Here each run:
  - builds the schedule the site builds: `pairs` pairs of blocks, habit-first or usual-first at random,
    the first `washoutDays` of each block not analysed;
  - simulates daily ratings as AR(1) noise (lag-1 correlation RHO, day-to-day SD = NOISE x the measure's
    smallest meaningful change, `mcid`) plus the true effect on habit days, plus optional carry-over that
    leaks a share of the effect into the first day after a habit block;
  - runs a line-for-line port of analyse() and verdict() in site/js/nof1.js
    (pair differences, exact sign-flip test, lag-1 inflation, normal-normal update with prior SD = mcid);
  - counts how often the verdict is "Likely helps" (green), "Likely not helping" (red) or "Unclear".

  python3 -I analysis/nof1/power.py     -> data/nof1_power.json (seeded, deterministic)
"""
import json, math, os, random, statistics as st

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
NOISE, RHO, NSIM, SEED = 1.5, 0.4, 2000, 2027
EFFECTS = [0.0, 1.0, 2.0]  # true effect in units of the measure's mcid


def phi(z):
    return 0.5 * (1 + math.erf(z / math.sqrt(2)))


def sd(xs):
    return st.stdev(xs) if len(xs) > 1 else 0.0


def analyse(days, mcid):
    """Port of site/js/nof1.js analyse() with higherIsBetter=True, priorSd=mcid."""
    logged = [d for d in days if not d['washout']]
    pairs = sorted({d['pair'] for d in days})
    diffs = []
    for p in pairs:
        a = [d['value'] for d in logged if d['pair'] == p and d['arm'] == 'A']
        b = [d['value'] for d in logged if d['pair'] == p and d['arm'] == 'B']
        if a and b:
            diffs.append(st.mean(a) - st.mean(b))
    if len(diffs) < 2:
        return None
    allv = [d['value'] for d in logged]
    effect, k = st.mean(diffs), len(diffs)
    arm = {x: st.mean([d['value'] for d in logged if d['arm'] == x]) for x in 'AB'}
    res = [d['value'] - arm[d['arm']] for d in logged]  # already in date order
    r1 = 0.0
    if len(res) > 4:
        v = sum(x * x for x in res)
        r1 = sum(res[i + 1] * res[i] for i in range(len(res) - 1)) / v if v else 0.0
    inflate = math.sqrt((1 + r1) / (1 - min(r1, 0.9))) if r1 > 0.3 else 1.0
    se2 = max(sd(diffs) ** 2, (0.25 * (sd(allv) or 1)) ** 2) / k * inflate ** 2
    prec = 1 / mcid ** 2 + 1 / se2
    post_mean = (effect / se2) / prec
    post_sd = math.sqrt(1 / prec)
    return {'effect': effect, 'pHelps': 1 - phi(-post_mean / post_sd)}


def verdict(r):
    if r is None:
        return 'grey'
    if r['pHelps'] >= 0.9 and r['effect'] > 0:
        return 'green'
    if r['pHelps'] <= 0.1:
        return 'red'
    return 'yellow'


def one_run(rng, pairs, block, wash, eff, mcid, carry=0.0):
    days, prev, last = [], 0.0, None
    for p in range(pairs):
        for arm in (('A', 'B') if rng.random() < 0.5 else ('B', 'A')):
            for d in range(block):
                prev = RHO * prev + math.sqrt(1 - RHO ** 2) * rng.gauss(0, NOISE * mcid)
                y = prev + (eff * mcid if arm == 'A' else 0.0)
                if arm == 'B' and last == 'A' and d == 0:
                    y += carry * eff * mcid
                days.append({'pair': p, 'arm': arm, 'washout': d < wash, 'value': y})
            last = arm
    return verdict(analyse(days, mcid))


def rates(rng, design, eff, mcid, carry=0.0, extra_pairs=0):
    c = {'green': 0, 'yellow': 0, 'red': 0, 'grey': 0}
    for _ in range(NSIM):
        c[one_run(rng, design['pairs'] + extra_pairs, design['blockDays'], design['washoutDays'], eff, mcid, carry)] += 1
    return {k: round(v / NSIM, 3) for k, v in c.items() if k != 'grey'}


def main():
    ex = json.load(open(os.path.join(ROOT, 'data', 'experiments.json'), encoding='utf-8'))
    rng = random.Random(SEED)
    out = {'method': {'noise_sd_in_mcid': NOISE, 'lag1_autocorrelation': RHO, 'simulations': NSIM, 'seed': SEED,
                      'analysis': 'port of analyse() and verdict() in site/js/nof1.js (prior SD = mcid)',
                      'effects_in_mcid': EFFECTS, 'script': 'analysis/nof1/power.py',
                      'reading': 'green = share of runs ending "Likely helps"; red = "Likely not helping"'},
           'designs': {}}
    for e in ex['experiments']:
        mcid = ex['measures'][e['measure']]['mcid']
        d = {'pairs': e['pairs'], 'blockDays': e['blockDays'], 'washoutDays': e['washoutDays']}
        d['by_effect'] = {str(x): rates(rng, e, x, mcid) for x in EFFECTS}
        d['plus2pairs_at_1'] = rates(rng, e, 1.0, mcid, extra_pairs=2)
        d['carryover_half_at_1'] = rates(rng, e, 1.0, mcid, carry=0.5)
        out['designs'][e['id']] = d
        print('%-20s %dx%dd+%d  null: green %.2f red %.2f | 1 mcid: green %.2f | 2 mcid: green %.2f | +2 pairs: green %.2f | carry: green %.2f' % (
            e['id'], e['pairs'], e['blockDays'], e['washoutDays'], d['by_effect']['0.0']['green'], d['by_effect']['0.0']['red'],
            d['by_effect']['1.0']['green'], d['by_effect']['2.0']['green'], d['plus2pairs_at_1']['green'], d['carryover_half_at_1']['green']))
    json.dump(out, open(os.path.join(ROOT, 'data', 'nof1_power.json'), 'w'), indent=1)


if __name__ == '__main__':
    main()
