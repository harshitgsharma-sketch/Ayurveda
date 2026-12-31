#!/usr/bin/env python3
"""Export compact JSON for the website (site/data/) from analysis outputs and research data.

Usage: python3 -I analysis/export_site.py   (after title_rhetoric.py and claim_genealogy.py)

Each export is skipped with a note if its source file doesn't exist yet, so this can run at any stage.
"""
import csv, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'analysis', 'out')
SITE = os.environ.get('AYUR_SITE_DATA') or os.path.join(ROOT, 'site', 'data')  # override for the export test
DATA = os.path.join(ROOT, 'data')

NAMES = {
    'AyurvedaforEveryoneOfficial': 'Ayurveda for Everyone', 'DrMuraliManoharChirumamilla': 'Dr. Murali Manohar',
    'DrRobinSharma': 'Dr. Robin Sharma', 'Mishraveda': 'MishraVeda', 'NityanandamAyurveda': 'Nityanandam',
    'RajivdixitjiOfficial': 'Rajiv Dixit', 'Sanyasi_Ayurveda': 'Sanyasi Ayurveda', 'SatvicMovement': 'Satvic Movement',
    'SwamiRamdevOfficial': 'Swami Ramdev', 'VidyaSagarAyurveda': 'Vidya Sagar', 'goyalsahabkenuskhe': 'Goyal Sahab',
}


def write(name, obj):
    os.makedirs(SITE, exist_ok=True)
    with open(os.path.join(SITE, name), 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))
    print('wrote site/data/' + name, os.path.getsize(os.path.join(SITE, name)) // 1024, 'KB')


def r3(x):
    return round(x, 3) if isinstance(x, float) else x


def titles():
    rp = os.path.join(OUT, 'rhetoric_results.json')
    gp = os.path.join(OUT, 'genealogy.json')
    if not (os.path.exists(rp) and os.path.exists(gp)):
        print('skip titles.json (run title_rhetoric.py and claim_genealogy.py)')
        return
    r = json.load(open(rp, encoding='utf-8'))
    g = json.load(open(gp, encoding='utf-8'))
    rows = list(csv.DictReader(open(os.path.join(OUT, 'titles_tagged.csv'), encoding='utf-8')))
    # Long-form per-year trend and per-channel long-form view shares (the base comparison.md used)
    longf = [x for x in rows if x['short'] == '0']
    years = {}
    for x in longf:
        if x['year'].isdigit():
            y = years.setdefault(x['year'], [0, 0])
            y[0] += 1
            y[1] += 'cure' in x['rhetoric']
    chan = {}
    for ch, v in r['per_channel'].items():
        lf = [x for x in longf if x['channel'] == ch]
        tv = sum(int(x['views']) for x in lf) or 1
        chan[ch] = {
            'name': NAMES.get(ch, ch), 'n': v['n'], 'cure': r3(v['cure_share']), 'cureViews': r3(v['cure_view_share']),
            'premium': r3(v['premium_ratio']), 'shorts': r3(v['shorts_share']),
            'longCureViews': r3(sum(int(x['views']) for x in lf if 'cure' in x['rhetoric']) / tv),
        }
    examples = sorted((x for x in rows if 'cure' in x['rhetoric']), key=lambda x: -int(x['views']))[:12]
    write('titles.json', {
        'n': r['n_videos'], 'overall': {k: r3(v) for k, v in r['overall'].items()},
        'premium': {k.replace('H1b_', '').replace('_view_premium', '').replace('H1_cure', 'cure'): {'ratio': r3(v['ratio']), 'p': r3(v['perm_p'])}
                    for k, v in r.items() if k.startswith('H1')},
        'years': {y: {'n': a, 'cure': r3(b / a)} for y, (a, b) in sorted(years.items()) if a >= 60},
        'format': {k: r3(v) for k, v in r['H3_format'].items()},
        'dmra': {k: r3(v) for k, v in r['H4_dmra'].items() if k != 'by_condition'},
        'conditions': {k: {'n': v['n'], 'cure': r3(v['cure_share'])} for k, v in r['H5_condition_cure_share'].items()},
        'channels': chan,
        'genealogy': {
            'pairs': g['n_pairs'], 'pairVideos': g['n_pair_videos'], 'gini': r3(g['gini_views']),
            'singleChannel': g['pairs_1_channel'], 'multi3': g['pairs_3plus_channels'],
            'concentration': {k: {kk: r3(vv) for kk, vv in v.items()} for k, v in g['concentration'].items()},
            'top': [{'remedy': t['remedy'], 'condition': t['condition'], 'videos': t['videos'], 'channels': t['channels'],
                     'views': t['views'], 'cure': r3(t['cure_share']), 'video': t['top_video'],
                     'spread': [[NAMES.get(c, c), y] for c, y in t['spread']]} for t in g['top_pairs'][:30]],
            'breadth': g['remedy_breadth'][:12],
        },
        'examples': [{'title': x['title'], 'channel': NAMES.get(x['channel'], x['channel']), 'views': int(x['views']),
                      'video': x['video_id'], 'tags': x['rhetoric'].split(';')} for x in examples],
    })


def passthrough(src, dst):
    """Copy a research JSON (already shaped for the site) into site/data/."""
    p = os.path.join(ROOT, src)
    if not os.path.exists(p):
        print(f'skip {dst} ({src} not found)')
        return
    write(dst, json.load(open(p, encoding='utf-8')))


def checked():
    """Last-checked dates for the site footer and tool pages, from data/SOURCES.json."""
    reg = json.load(open(os.path.join(DATA, 'SOURCES.json'), encoding='utf-8'))
    by = {e['path']: e['checked'] for e in reg['datasets']}
    write('checked.json', {'site': max(by.values()), 'datasets': by})


if __name__ == '__main__':
    titles()
    checked()
    for src, dst in [('data/herbs.json', 'herbs.json'), ('data/foods.json', 'foods.json'),
                     ('data/cities.json', 'cities.json'), ('data/experiments.json', 'experiments.json'),
                     ('data/dossiers.json', 'dossiers.json'), ('data/classical.json', 'classical.json'),
                     ('analysis/llm_bench/results.json', 'bench.json'), ('analysis/llm_bench_v2/results.json', 'bench_v2.json'),
                     ('data/channels_scout.json', 'channels.json'), ('data/reviews.json', 'reviews.json'),
                     ('analysis/seasons/imd_check.json', 'seasons_check.json'), ('data/nof1_power.json', 'nof1_power.json'), ('data/myth_cards.json', 'myth_cards.json'), ('data/seasons/udaipur_era5.json', 'udaipur.json')]:
        passthrough(src, dst)
