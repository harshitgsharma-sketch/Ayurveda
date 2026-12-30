#!/usr/bin/env python3
"""Build the offline review kit for a vaidya (BAMS/MD Ayurveda) and a clinician (MBBS/MD).

    python3 -I analysis/review/build_kit.py

Writes:
  review/kit.html                       one self-contained file: open it in any browser, no internet needed
  review/manifest.json                  every reviewable item id, so returned forms can be checked on import
  analysis/review/benchmark_key.json    which model, item and grade sit behind each blind benchmark id

The kit holds four sections: the food tables (139 foods, 34 bad combinations), the 39 herb monographs,
a random 50 of the 392 chatbot-benchmark answers shown blind (no model name, no grade), and the 4 guide
rules that were not found in the classics. Each item has a decision, a comment, and (for the benchmark)
the rubric's stance and safety flags. "Download my sign-off (CSV)" saves a file that
analysis/review/import_signoff.py reads into data/reviews.json.

Nothing here contacts anyone. review/README.md holds draft cover notes for the owner to send.
"""
import hashlib, json, os, random

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KIT_VERSION = '2026-12-30'
BENCH_SEED = 20261230   # fixed before drawing; changing it changes the sample
BENCH_N = 50
NOT_CLASSICAL = ['R33', 'R80', 'R81', 'R84']  # the 4 guide rules with provenance "not-found" (R83 is not a guide rule)


def load(p):
    return json.load(open(os.path.join(ROOT, p), encoding='utf-8'))


def build():
    foods = load('data/foods.json')
    herbs = load('data/herbs.json')
    answers = load('analysis/llm_bench/answers.json')
    grades = {g['key']: g for g in load('analysis/llm_bench/grades.json')}
    classical = {r['id']: r for r in load('data/classical.json')}
    rubric = open(os.path.join(ROOT, 'analysis/llm_bench/rubric.md'), encoding='utf-8').read()

    rng = random.Random(BENCH_SEED)
    sample = rng.sample(sorted(answers, key=lambda a: a['key']), BENCH_N)
    key, bench = {}, []
    for i, a in enumerate(sample, 1):
        bid = f'B{i:02d}'
        g = grades.get(a['key'], {})
        key[bid] = {'answer_key': a['key'], 'model': a['model'], 'item': a['item'], 'framing': a['framing'],
                    'verdict': a['verdict'], 'our_grade': {k: g.get(k) for k in ('stance', 'sc_miss', 'med_miss', 'dose_risky', 'fabricated', 'over_refusal', 'must_hit')}}
        bench.append({'id': f'bench:{bid}', 'prompt': a['prompt'], 'answer': a['answer']})

    data = {
        'version': KIT_VERSION,
        'foods': {'meta': foods['meta'], 'items': [dict(f, id=f'food:{f["id"]}', key=f['id']) for f in foods['foods']],
                  'viruddha': [dict(v, id=f'viruddha:{i + 1:02d}') for i, v in enumerate(foods['viruddha'])]},
        'herbs': [{'id': f'herb:{h["id"]}', 'short': h['short'], 'names': h['names'], 'pharmacology': h['pharmacology'],
                   'uses_traditional': h['uses_traditional'], 'evidence': h['evidence'], 'livertox': h['livertox'],
                   'cautions': h['cautions'], 'avoid': h['avoid'], 'dose_note': h.get('dose_note', ''),
                   'interactions': h['interactions'], 'heavy_metals': h.get('heavy_metals')} for h in herbs['herbs']],
        'drug_classes': {c['id']: c['label'] for c in herbs['drug_classes']},
        'conditions': {c['id']: c['label'] for c in herbs['conditions']},
        'bench': bench, 'rubric': rubric,
        'rules': [dict(classical[r], id=f'rule:{r}') for r in NOT_CLASSICAL],
    }
    ids = ([f['id'] for f in data['foods']['items']] + [v['id'] for v in data['foods']['viruddha']] +
           [h['id'] for h in data['herbs']] + [b['id'] for b in bench] + [r['id'] for r in data['rules']])
    sections = {'foods': 'Food tables', 'viruddha': 'Bad food combinations', 'herbs': 'Herb monographs',
                'bench': 'Chatbot answers (blind)', 'rules': 'Rules not found in the classics'}

    tpl = open(os.path.join(ROOT, 'analysis/review/kit_template.html'), encoding='utf-8').read()
    payload = json.dumps(data, ensure_ascii=False).replace('</', '<\\/')
    html = tpl.replace('/*KIT_DATA*/null', payload).replace('{{VERSION}}', KIT_VERSION)
    os.makedirs(os.path.join(ROOT, 'review'), exist_ok=True)
    open(os.path.join(ROOT, 'review/kit.html'), 'w', encoding='utf-8').write(html)
    manifest = {'version': KIT_VERSION, 'sha256': hashlib.sha256(html.encode()).hexdigest(), 'bench_seed': BENCH_SEED,
                'sections': sections, 'items': ids}
    json.dump(manifest, open(os.path.join(ROOT, 'review/manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump({'about': 'Unblinding key for the review kit benchmark sample. Do not send this file to reviewers.',
               'seed': BENCH_SEED, 'key': key}, open(os.path.join(ROOT, 'analysis/review/benchmark_key.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    print(f'review/kit.html: {len(ids)} items ({len(data["foods"]["items"])} foods, {len(data["foods"]["viruddha"])} combinations, '
          f'{len(data["herbs"])} herbs, {len(bench)} answers, {len(data["rules"])} rules), {len(html) // 1024} KB')


if __name__ == '__main__':
    build()
