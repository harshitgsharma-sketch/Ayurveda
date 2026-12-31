"""Pre-registered check of the ritu thresholds against IMD station normals, and Udaipur's seasons.

Protocol: research/prereg/seasons-imd-udaipur.md (committed before any IMD file was downloaded).
ritu.py's thresholds are used unchanged.

  python3 -I analysis/seasons/imd_check.py era5 <CURIOSITY-LAB dir>   # Udaipur ERA5 normals + monsoon-onset table (read-only)
  python3 -I analysis/seasons/imd_check.py run                       # H1, H2 -> analysis/seasons/imd_check.json
"""
import calendar, hashlib, json, os, statistics, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
import ritu  # noqa: E402

DATA = os.path.join(ROOT, 'data', 'seasons')
IMD = os.path.join(DATA, 'imd_normals.json')
ERA5 = os.path.join(DATA, 'udaipur_era5.json')
OUT = os.path.join(HERE, 'imd_check.json')
TOL = 14           # days: one ritu-sandhi
H1_SHARE = 0.80
DAYS = [calendar.monthrange(2001, m)[1] for m in range(1, 13)]
NAME = {'NEW_DELHI': 'Delhi', 'NEWTOWN_KOLKATA': 'Kolkata'}


def power(name):
    return json.load(open(os.path.join(HERE, 'raw', 'power_%s.json' % name.replace(' ', '_'))))


def circ(a, b):
    d = abs(a - b) % 365
    return min(d, 365 - d)


def compare(sa, sb):
    """Pair each ritu segment start in run a with the nearest start of the same ritu in run b (and vice versa
    for ritus only in b). Returns one row per boundary; a ritu missing from one run is a failure."""
    rows, used = [], set()
    for s in sa:
        cand = [(circ(s['start'], t['start']), i) for i, t in enumerate(sb) if t['ritu'] == s['ritu'] and i not in used]
        if cand:
            d, i = min(cand)
            used.add(i)
            rows.append({'ritu': s['ritu'], 'a': s['from'], 'b': sb[i]['from'], 'diff_days': d, 'within': d <= TOL})
        else:
            rows.append({'ritu': s['ritu'], 'a': s['from'], 'b': None, 'diff_days': None, 'within': False})
    for i, t in enumerate(sb):
        if i not in used:
            rows.append({'ritu': t['ritu'], 'a': None, 'b': t['from'], 'diff_days': None, 'within': False})
    return rows


def segs(c):
    return [{k: s[k] for k in ('ritu', 'start', 'from', 'days')} for s in ritu.classify(c)['segments']]


def imd_input(v, p):
    return {'T': [round((a + b) / 2, 2) for a, b in zip(v['tmax'], v['tmin'])],
            'P': [round(r * 10 / d, 3) for r, d in zip(v['rf_cm'], DAYS)],
            'RH': [round((a + b) / 2, 1) for a, b in zip(v['rh0830'], v['rh1730'])],
            'W': p['W'],   # IMD sheets give no wind; wind does not enter the ritu boundaries
            'lat': p['lat']}


def era5(cl):
    """Monthly 1991-2020 normals and the yearly Varsha onset from CURIOSITY-LAB's Open-Meteo ERA5 cache (read only)."""
    files = {k: os.path.join(cl, 'data', 'openmeteo_era5_udaipur_%s.json' % k) for k in ('temp', 'wet')}
    t, w = (json.load(open(files[k]))['daily'] for k in ('temp', 'wet'))
    assert t['time'] == w['time']
    acc = {k: [[] for _ in range(12)] for k in ('T', 'P', 'RH')}
    by_year = {}
    for i, day in enumerate(t['time']):
        y, m = int(day[:4]), int(day[5:7]) - 1
        if 1991 <= y <= 2020:
            acc['T'][m].append((t['temperature_2m_max'][i] + t['temperature_2m_min'][i]) / 2)
            acc['P'][m].append(w['precipitation_sum'][i])
            acc['RH'][m].append(w['relative_humidity_2m_mean'][i])
        by_year.setdefault(y, []).append((day, w['precipitation_sum'][i]))
    onset = {}
    for y, rows in sorted(by_year.items()):
        rows = [r for r in rows if r[0] >= '%d-06-01' % y]
        onset[y] = next((rows[k][0][5:] for k in range(len(rows) - 4)
                         if sum(r[1] or 0 for r in rows[k:k + 5]) >= 15), None)
    meta = {'source': 'Open-Meteo historical weather API (ERA5 reanalysis), cached by CURIOSITY-LAB; read only',
            'url': 'https://archive-api.open-meteo.com/v1/archive',
            'grid': {'lat': 24.5, 'lon': 73.75},
            'files': {os.path.basename(f): hashlib.sha256(open(f, 'rb').read()).hexdigest() for f in files.values()},
            'curiosity_lab_commit': os.popen('git -C "%s" rev-parse HEAD' % cl).read().strip() + ' (data/ is gitignored there)',
            'normals': '1991-2020', 'T': 'mean of daily max and min', 'licence': 'CC BY 4.0, Open-Meteo / Copernicus ERA5'}
    jjas = {y: round(sum(r[1] or 0 for r in rows if '06' <= r[0][5:7] <= '09'), 1) for y, rows in sorted(by_year.items())}
    out = {'meta': meta,
           'jjas_rain_mm_by_year': jjas,
           'jjas_normal_mm_1991_2020': round(statistics.mean(jjas[y] for y in range(1991, 2021)), 1),
           'monthly': {k: [round(statistics.mean(v), 2) for v in acc[k]] for k in acc},
           'varsha_onset_by_year': onset,
           'onset_rule': 'first day of the first 5-day run with >= 15 mm in total, on or after 1 June'}
    json.dump(out, open(ERA5, 'w'), indent=1)
    print('wrote', ERA5)


def doy(md):
    return (ritu.datetime.date(2001, int(md[:2]), int(md[3:])) - ritu.datetime.date(2001, 1, 1)).days


def pct(xs, q):
    xs = sorted(xs)
    k = (len(xs) - 1) * q
    f = int(k)
    return xs[f] + (xs[min(f + 1, len(xs) - 1)] - xs[f]) * (k - f)


def run():
    imd = json.load(open(IMD))
    cities, allrows = {}, []
    for key, v in sorted(imd['cities'].items()):
        name = NAME.get(key, key.title())
        p = power(name)
        rows = compare(segs(imd_input(v, p)), segs(p))
        cities[name] = {'station': v['station'], 'boundaries': rows,
                        'within': sum(r['within'] for r in rows), 'n': len(rows)}
        allrows += rows
        print('%-10s %d/%d  ' % (name, cities[name]['within'], len(rows)) +
              ' | '.join('%s %s/%s' % (r['ritu'][:4], r['a'], r['b']) for r in rows))
    share = sum(r['within'] for r in allrows) / len(allrows)
    h1 = {'boundaries': len(allrows), 'within_14d': sum(r['within'] for r in allrows), 'share': round(share, 3),
          'median_abs_diff_days': statistics.median([r['diff_days'] for r in allrows if r['diff_days'] is not None]),
          'missing_in_one_run': sum(r['diff_days'] is None for r in allrows),
          'supported': share >= H1_SHARE}
    e = json.load(open(ERA5))
    p = power('Udaipur')
    rows = compare(segs(dict(e['monthly'], W=p['W'], lat=p['lat'])), segs(p))
    within = sum(r['within'] for r in rows)
    h2 = {'boundaries': rows, 'within_14d': within, 'n': len(rows), 'supported': within >= 5 and len(rows) == 6}
    on = [doy(v) for v in e['varsha_onset_by_year'].values() if v]
    spread = {'years': len(e['varsha_onset_by_year']), 'years_with_onset': len(on),
              'p10': ritu.doy2md(round(pct(on, .1))), 'median': ritu.doy2md(round(pct(on, .5))),
              'p90': ritu.doy2md(round(pct(on, .9))),
              'earliest': ritu.doy2md(min(on)), 'latest': ritu.doy2md(max(on))}
    out = {'protocol': 'research/prereg/seasons-imd-udaipur.md', 'algorithm': 'ritu.py v1 (unchanged)',
           'tolerance_days': TOL, 'H1': h1, 'H2': h2, 'udaipur_varsha_onset_spread': spread, 'cities': cities}
    json.dump(out, open(OUT, 'w'), indent=1, ensure_ascii=False)
    print('H1', h1)
    print('H2', within, '/', len(rows), [(r['ritu'], r['a'], r['b'], r['diff_days']) for r in rows])
    print('onset', spread)


if __name__ == '__main__':
    {'era5': lambda: era5(sys.argv[2]), 'run': run}[sys.argv[1]]()
