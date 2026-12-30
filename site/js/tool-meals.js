// Six-taste meal planner and food-combination (viruddha) checker, built on data/foods.json.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'ayur:meals:prefs';
const TASTES = ['sweet', 'sour', 'salty', 'pungent', 'bitter', 'astringent'];
const TASTE_HI = { sweet: 'madhura', sour: 'amla', salty: 'lavaṇa', pungent: 'kaṭu', bitter: 'tikta', astringent: 'kaṣāya' };
const SEASONS = { shishira: 'Late winter (Śiśira)', vasanta: 'Spring (Vasanta)', grishma: 'Summer (Grīṣma)', varsha: 'Rains (Varṣā)', sharad: 'Autumn (Śarad)', hemanta: 'Early winter (Hemanta)' };
const DOSHA = { v: 'Vata', p: 'Pitta', k: 'Kapha' };
// Only true food-pair rules: the other viruddha types in the data illustrate a context (place, habit, digestion), not a pair.
const PAIR_TYPES = /^(samyoga|virya|samskara|parihara|upachara)/;

// Meal templates: which food groups make up each meal.
const MEALS = {
  Breakfast: [['grain', 'fruit'], ['dairy', 'nut_seed', 'fruit'], ['spice', 'beverage']],
  Lunch: [['grain'], ['pulse'], ['vegetable'], ['vegetable'], ['dairy', 'condiment'], ['spice']],
  Dinner: [['grain'], ['pulse', 'vegetable'], ['vegetable'], ['spice']],
};

const rng = (seed) => { let s = seed % 2147483647 || 1; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; };
const loadPrefs = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const savePrefs = (p) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* ignore */ } };

function defaultSeason() {
  // Textbook north-Indian months; the Local seasons tool gives a better answer for other places.
  return ['shishira', 'shishira', 'vasanta', 'vasanta', 'grishma', 'grishma', 'varsha', 'varsha', 'sharad', 'sharad', 'hemanta', 'hemanta'][new Date().getMonth()];
}
function quizDoshas() {
  try {
    const q = JSON.parse(localStorage.getItem('ayur:quiz'));
    const s = q && (q.vikriti && Object.values(q.vikriti).some(Boolean) ? q.vikriti : q.prakriti);
    if (!s) return null;
    const tot = s.v + s.p + s.k || 1;
    return { v: s.v / tot, p: s.p / tot, k: s.k / tot };
  } catch { return null; }
}

function pairsIndex(d) {
  const ids = new Set(d.foods.map((f) => f.id));
  return d.viruddha.filter((v) => PAIR_TYPES.test(v.type) && v.pair.every((p) => ids.has(p)) && v.pair[0] !== v.pair[1]);
}
const clashes = (ids, pairs) => pairs.filter((v) => ids.includes(v.pair[0]) && ids.includes(v.pair[1]));

// Score a food for this person and season: lower dosha aggravation is better.
function score(f, w, season) {
  let s = -(w.v * f.dosha.v + w.p * f.dosha.p + w.k * f.dosha.k) * 2;
  if (f.seasons_good.includes(season)) s += 1;
  if (f.seasons_avoid.includes(season)) s -= 3;
  return s;
}

function plan(d, prefs, pairs) {
  const w = prefs.w; const season = prefs.season;
  const pool = d.foods.filter((f) => (prefs.diet === 'veg' ? f.group !== 'animal' : !['beef', 'pork'].includes(f.id) || prefs.diet === 'all'))
    .filter((f) => !['oil', 'sweetener'].includes(f.group))
    .map((f) => ({ f, s: score(f, w, season) }))
    .filter((x) => x.s > -2.5);
  const rand = rng(prefs.seed || 7);
  const pick = (groups, used, meal) => {
    const c = pool.filter((x) => groups.includes(x.f.group) && !used.has(x.f.id) && !(meal === 'Dinner' && x.f.id === 'yogurt'))
      .sort((a, b) => b.s - a.s).slice(0, 8);
    if (!c.length) return null;
    // Weighted towards the best, with variety across the week.
    const tot = c.reduce((t, x, i) => t + (8 - i), 0); let r = rand() * tot;
    for (let i = 0; i < c.length; i++) { r -= 8 - i; if (r <= 0) return c[i].f; }
    return c[0].f;
  };
  const days = [];
  for (let day = 0; day < 7; day++) {
    const used = new Set(); const meals = {};
    Object.entries(MEALS).forEach(([meal, slots]) => {
      const items = [];
      slots.forEach((groups) => {
        for (let tries = 0; tries < 6; tries++) {
          const f = pick(groups, used, meal);
          if (!f) break;
          if (clashes([...items.map((x) => x.id), f.id], pairs).length) { used.add(f.id); continue; }
          items.push(f); used.add(f.id); break;
        }
      });
      meals[meal] = items;
    });
    // Fill any missing taste with the best-scoring food that carries it.
    const have = new Set(Object.values(meals).flat().flatMap((f) => f.rasa));
    const added = [];
    TASTES.filter((t) => !have.has(t)).forEach((t) => {
      const f = pool.filter((x) => x.f.rasa.includes(t) && !used.has(x.f.id) && ['spice', 'condiment', 'vegetable', 'fruit', 'dairy'].includes(x.f.group)
        && !clashes([...meals.Lunch.map((m) => m.id), x.f.id], pairs).length).sort((a, b) => b.s - a.s)[0]?.f;
      if (f) { meals.Lunch.push(f); used.add(f.id); added.push(t); }
    });
    days.push({ meals, tastes: new Set(Object.values(meals).flat().flatMap((f) => f.rasa)), added });
  }
  return days;
}

const tasteDots = (set) => `<span class="tastes" aria-label="Tastes covered: ${[...set].join(', ')}">${TASTES.map((t) => `<span class="taste ${set.has(t) ? 'on' : ''}" title="${t} (${TASTE_HI[t]})">${t[0].toUpperCase()}</span>`).join('')}</span>`;

function render(main, d, pairs) {
  const p = loadPrefs();
  const quiz = quizDoshas();
  const prefs = { season: p.season || defaultSeason(), diet: p.diet || 'veg', seed: p.seed || 7, w: p.dosha ? { v: 0, p: 0, k: 0, [p.dosha]: 1 } : (quiz || { v: 1 / 3, p: 1 / 3, k: 1 / 3 }), dosha: p.dosha || '' };
  const days = plan(d, prefs, pairs);
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const sel = (id, opts, val) => `<select id="${id}">${opts.map(([v, l]) => `<option value="${v}" ${v === val ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const domin = Object.entries(prefs.w).sort((a, b) => b[1] - a[1])[0][0];
  main.innerHTML = `
    <nav class="crumbs" aria-label="Breadcrumb"><a href="#/tools">Tools</a> <span aria-hidden="true">/</span> Six-taste meal planner</nav>
    <header class="page-head"><p class="eyebrow">${d.foods.length} foods · ${pairs.length} classical bad combinations</p><h1>A week of meals with all six tastes</h1>
      <p class="lead">Ayurveda asks for all six tastes every day, foods that calm your dominant dosha, and food that suits the season. This planner does that and steers clear of the classical bad combinations.</p></header>
    <section class="card">
      <div class="filters-row">
        <label class="field"><span>Dosha to balance</span>${sel('dosha', [['', quiz ? `From my quiz (mostly ${DOSHA[domin]})` : 'Balanced (no quiz yet)'], ['v', 'Vata'], ['p', 'Pitta'], ['k', 'Kapha']], prefs.dosha)}</label>
        <label class="field"><span>Season</span>${sel('season', Object.entries(SEASONS), prefs.season)}</label>
        <label class="field"><span>Diet</span>${sel('diet', [['veg', 'Vegetarian'], ['nonveg', 'Non-vegetarian (no beef or pork)'], ['all', 'Everything']], prefs.diet)}</label>
      </div>
      <div class="actions"><button class="btn ghost" id="shuffle">Shuffle the week</button>${quiz ? '' : ' <a class="btn ghost" href="#/quiz">Take the dosha quiz</a>'}</div>
    </section>
    <section class="card">
      <h2>Your week</h2>
      <p class="muted small">Letters show the six tastes covered each day: <b>S</b>weet, s<b>O</b>ur… hover for names. Portions and cooking are up to you; cook with a little ghee or oil and your usual spices.</p>
      <div class="week">${days.map((day, i) => `
        <article class="day">
          <header><h3>${DAYS[i]}</h3>${tasteDots(day.tastes)}</header>
          ${Object.entries(day.meals).map(([m, items]) => `<p class="small"><strong>${m}:</strong> ${items.map((f) => esc(f.hindi ? `${f.name.split('(')[0].trim()}` : f.name)).join(', ') || '<span class="muted">—</span>'}</p>`).join('')}
        </article>`).join('')}</div>
    </section>
    <section class="card" id="combo">
      <h2>Check a combination</h2>
      <p class="small">Pick foods you plan to eat together.</p>
      <input list="foodlist" id="food-in" placeholder="Type a food, e.g. milk" aria-label="Add a food" class="text-in">
      <datalist id="foodlist">${d.foods.map((f) => `<option value="${esc(f.name)}">${esc(f.hindi || '')}</option>`).join('')}</datalist>
      <div class="chips" id="combo-chips"></div>
      <div id="combo-out"></div>
      <p class="muted small">The rules come from Charaka Saṃhitā Sū 26 and, where marked, from modern Ayurveda books. None has been tested in modern trials (see chapter 7). Treat them as tradition, not proven harm, and don’t worry about an occasional mix.</p>
    </section>
    <p class="muted small">Food properties are compiled from Bhāvaprakāśa, Charaka Sū 27 and Vasant Lad’s tables, and haven’t yet been checked verse by verse by a vaidya. If you have diabetes, kidney disease or food allergies, your clinician’s advice comes first.</p>`;
  const update = (k, v) => { const n = { ...loadPrefs(), [k]: v }; savePrefs(n); render(main, d, pairs); };
  main.querySelector('#dosha').addEventListener('change', (e) => update('dosha', e.target.value));
  main.querySelector('#season').addEventListener('change', (e) => update('season', e.target.value));
  main.querySelector('#diet').addEventListener('change', (e) => update('diet', e.target.value));
  main.querySelector('#shuffle').addEventListener('click', () => update('seed', Math.floor(Math.random() * 1e9)));
  combo(main, d, pairs);
}

function combo(main, d, pairs) {
  const chosen = [];
  const inp = main.querySelector('#food-in');
  const draw = () => {
    main.querySelector('#combo-chips').innerHTML = chosen.map((f) => `<button class="chip" data-id="${f.id}" aria-label="Remove ${esc(f.name)}">${esc(f.name)} ✕</button>`).join('');
    main.querySelectorAll('#combo-chips .chip').forEach((b) => b.addEventListener('click', () => { chosen.splice(chosen.findIndex((f) => f.id === b.dataset.id), 1); draw(); }));
    const hits = clashes(chosen.map((f) => f.id), pairs);
    const name = (id) => d.foods.find((f) => f.id === id)?.name;
    main.querySelector('#combo-out').innerHTML = chosen.length < 2 ? '' : hits.length
      ? hits.map((v) => `<div class="card verdict ev-yellow"><p><strong>${esc(name(v.pair[0]))} + ${esc(name(v.pair[1]))}</strong> <span class="pill">${/lad|modern|popular/i.test(v.reason) ? 'Modern list' : 'Classical'}</span></p><p class="small">${esc(v.reason)}</p></div>`).join('')
      : '<p class="small"><strong>No classical clash found</strong> among these foods.</p>';
  };
  inp.addEventListener('change', () => {
    const f = d.foods.find((x) => x.name.toLowerCase() === inp.value.trim().toLowerCase() || (x.hindi || '').toLowerCase().split(/[\s/(),]+/).includes(inp.value.trim().toLowerCase()));
    if (f && !chosen.includes(f)) chosen.push(f);
    inp.value = ''; draw();
  });
}

export default async function view(main) {
  const d = await fetch('data/foods.json').then((r) => r.json());
  render(main, d, pairsIndex(d));
  (await import('./review.js')).mark(main, ['section:foods', 'section:viruddha'], 'Food properties and bad combinations.');
}
