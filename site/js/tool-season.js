// Your local seasons: the six ritus computed from a city's climate normals (analysis/seasons/ritu.py).
import { bindTips } from './charts.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const KEY = 'ayur:season:city';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const CUM = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
const doy = (mmdd) => { const [m, d] = mmdd.split('-').map(Number); return CUM[m - 1] + d - 1; }; // 0..364
const fromDoy = (n) => { const x = ((n % 365) + 365) % 365; const m = CUM.findLastIndex((c) => c <= x); return `${x - CUM[m] + 1} ${MONTHS[m]}`; };
const todayDoy = () => { const t = new Date(); return Math.min(364, CUM[t.getMonth()] + t.getDate() - 1); };

// What each ritu means, condensed from chapter 4 of the guide.
export const RITU = {
  Shishira: { name: 'Śiśira', en: 'Late winter', tone: 'cold', dosha: 'Kapha builds up', agni: 'Digestion strong', food: 'Warm, nourishing and oily food; sweet, sour and salty tastes; sesame, jaggery, ghee, soups.', life: 'Daily warm sesame-oil massage, warm clothes, strength training, a little more sleep.' },
  Vasanta: { name: 'Vasanta', en: 'Spring', tone: 'kapha', dosha: 'Kapha flares', agni: 'Digestion dull', food: 'Light, warm and dry; bitter, pungent and astringent tastes; greens, barley, millets, ginger. Less dairy, sweets and fried food.', life: 'The year’s most vigorous exercise. Wake early, skip daytime naps.' },
  Grishma: { name: 'Grīṣma', en: 'Summer', tone: 'hot', dosha: 'Pitta high, Vata builds up', agni: 'Digestion weak', food: 'Cooling, sweet and liquid; fruit, cucumber, coconut water, rice, mung, buttermilk. Less chilli, sour and alcohol.', life: 'Light exercise only, early or late. Short midday rest is fine. Drink before you’re thirsty.' },
  Varsha: { name: 'Varṣā', en: 'Rains', tone: 'rain', dosha: 'Vata flares', agni: 'Digestion weakest', food: 'Light, warm and freshly cooked; soups, old grains, ginger. Boil your water; skip raw salads and street food.', life: 'Keep dry and warm, moderate exercise, oil massage.' },
  Sharad: { name: 'Śarad', en: 'Autumn (after the rains)', tone: 'pitta', dosha: 'Pitta flares', agni: 'Digestion recovering', food: 'Sweet, bitter and astringent; rice, ghee, milk, pomegranate, amla, bitter gourd. Less sour, salty and spicy.', life: 'Keep the head cool; evening walks. Bitters suit this season.' },
  Hemanta: { name: 'Hemanta', en: 'Early winter', tone: 'cold', dosha: 'Pitta settles', agni: 'Digestion strongest', food: 'Heavier, nourishing food; don’t under-eat. Ghee, nuts, root vegetables, warm milk.', life: 'Best season to build strength: oil massage, strength training, rasāyana.' },
};
// Textbook north-Indian calendar (AYU 2011 review), for comparison.
const TEXTBOOK = [['Shishira', '01-15', '03-14'], ['Vasanta', '03-15', '05-14'], ['Grishma', '05-15', '07-14'], ['Varsha', '07-15', '09-14'], ['Sharad', '09-15', '11-14'], ['Hemanta', '11-15', '01-14']]
  .map(([ritu, from, to]) => ({ ritu, from, to }));

// Split ritus into [start, end] day ranges, handling wrap past 31 Dec.
function ranges(ritus) {
  const out = [];
  ritus.forEach((r) => {
    const a = doy(r.from); const b = doy(r.to);
    if (b >= a) out.push({ ...r, a, b }); else { out.push({ ...r, a, b: 364 }); out.push({ ...r, a: 0, b }); }
  });
  return out;
}
const ritusAt = (ritus, d) => ranges(ritus).find((r) => d >= r.a && d <= r.b);

function band(ritus, y, h, w, label, pad) {
  const x = (d) => pad + (d / 365) * (w - pad);
  return `<text x="0" y="${y + h / 2}" class="axis" dominant-baseline="central">${esc(label)}</text>
    ${ranges(ritus).map((r) => { const R = RITU[r.ritu]; const wid = x(r.b + 1) - x(r.a) - 2;
    return `<g class="hit" tabindex="0" data-tip="${esc(`<b>${R.name}</b>, ${R.en.toLowerCase()}<br>${r.from.split('-').reverse().map((v, i) => (i ? MONTHS[v - 1] : +v)).join(' ')} to ${r.to.split('-').reverse().map((v, i) => (i ? MONTHS[v - 1] : +v)).join(' ')}`)}">
      <rect x="${x(r.a) + 1}" y="${y}" width="${Math.max(0, wid)}" height="${h}" rx="4" class="ritu-${R.tone}"/>
      ${wid > 44 ? `<text x="${x(r.a) + 1 + wid / 2}" y="${y + h / 2}" class="ritu-label" text-anchor="middle" dominant-baseline="central">${R.name}</text>` : ''}</g>`; }).join('')}`;
}

function yearChart(city) {
  const w = 760; const pad = 96; const h = 34;
  const x = (d) => pad + (d / 365) * (w - pad);
  const t = todayDoy();
  return `<figure class="chart"><svg viewBox="0 0 ${w} 130" role="img" aria-label="Seasons through the year in ${esc(city.name)} compared with the textbook calendar">
    ${band(city.ritus, 8, h, w, city.name, pad)}
    ${band(TEXTBOOK, 52, h, w, 'Textbook', pad)}
    ${MONTHS.map((m, i) => `<text x="${x(CUM[i] + 15)}" y="112" class="axis" text-anchor="middle">${m}</text>`).join('')}
    <line x1="${x(t)}" x2="${x(t)}" y1="2" y2="94" class="today-line"/><text x="${x(t)}" y="126" class="axis today-text" text-anchor="middle">today</text>
  </svg><figcaption class="muted small">Top: computed from ${esc(city.name)}’s climate. Bottom: the textbook dates for north India. Hover a season for its dates.</figcaption></figure>`;
}

function climateTable(city) {
  return `<details class="small"><summary>Show the climate data (monthly averages, 2001–2025)</summary>
    <div class="table-wrap"><table class="data"><thead><tr><th>Month</th><th>Temperature (°C)</th><th>Rain (mm/month)</th><th>Humidity (%)</th></tr></thead><tbody>
    ${MONTHS.map((m, i) => `<tr><td>${m}</td><td>${city.T[i].toFixed(1)}</td><td>${Math.round(city.P[i] * [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][i])}</td><td>${Math.round(city.RH[i])}</td></tr>`).join('')}
    </tbody></table></div></details>`;
}

// The ritu a city is in today, the next one, and whether today falls in a ritu-sandhi
// (the last 7 days before a season starts or the first 7 after, AH Su 3.58). Used by the Today page too.
export function cityNow(city, t = todayDoy()) {
  const now = ritusAt(city.ritus, t);
  const starts = city.ritus.map((r) => ({ ritu: r.ritu, a: doy(r.from) }));
  const next = starts.map((s) => ({ ...s, dist: (s.a - t + 365) % 365 || 365 })).sort((p, q) => p.dist - q.dist)[0];
  const inSandhi = next.dist <= 7 || starts.some((s) => (t - s.a + 365) % 365 < 7);
  return { now, R: RITU[now.ritu], next, inSandhi, nextFrom: fromDoy(next.a) };
}

function render(main, d, name) {
  const city = d.cities.find((c) => c.name === name) || d.cities[0];
  const { now, R, next, inSandhi } = cityNow(city);
  const weak = city.tropical_mode || city.weak_thermal_seasonality;
  main.innerHTML = `
    <nav class="crumbs" aria-label="Breadcrumb"><a href="#/tools">Tools</a> <span aria-hidden="true">/</span> Your local seasons</nav>
    <header class="page-head"><p class="eyebrow">Ritucharya for where you live</p><h1>Your seasons, not the textbook’s</h1>
      <p class="lead">The classical calendar was written for north India. Here the six seasons are worked out from your own city’s temperature and rain, the way Charaka says regimen should follow place (<em>deśa</em>).</p></header>
    <section class="card">
      <label class="field"><span>Your city</span>
        <select id="city">${[...d.cities].sort((a, b) => a.name.localeCompare(b.name)).map((c) => `<option ${c.name === city.name ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <p class="muted small">${d.cities.length} cities. Not yours? Pick the nearest one with a similar climate.</p>
    </section>
    <section class="card today-card">
      <p class="eyebrow">Right now in ${esc(city.name)}</p>
      <h2>${R.name}: ${esc(R.en.toLowerCase())}</h2>
      <p class="small"><span class="pill">${esc(R.dosha)}</span> <span class="pill">${esc(R.agni)}</span></p>
      ${inSandhi ? `<p class="small"><strong>You’re in a season change (ṛtu-sandhi).</strong> Shift habits gradually over these two weeks and keep meals light.</p>` : ''}
      <dl class="kvs"><div class="kv"><dt>Eat</dt><dd>${esc(R.food)}</dd></div><div class="kv"><dt>Live</dt><dd>${esc(R.life)}</dd></div></dl>
      <p class="small muted">Next: <strong>${RITU[next.ritu].name}</strong> from about ${fromDoy(next.a)}; the change-over runs ${fromDoy(next.a - 7)} to ${fromDoy(next.a + 6)}. <a href="#/learn/04-seasons">Read the seasons chapter →</a></p>
    </section>
    <section class="card">
      <h2>The year in ${esc(city.name)}</h2>
      ${yearChart(city)}
      ${weak ? `<p class="small"><strong>Caution:</strong> ${esc(city.name)} has little difference between its warmest and coolest months (${city.amplitude_C.toFixed(1)} °C), so the seasons here are driven by rain and are less certain. Go by how the weather and your body feel.</p>` : ''}
      ${city.agreement_with_classical != null ? `<p class="muted small">This calendar matches the textbook dates on ${Math.round(city.agreement_with_classical * 100)}% of days.</p>` : ''}
      ${climateTable(city)}
    </section>
    <section class="card note">
      <h2>How this is worked out</h2>
      <ul class="small">
        <li>Each day is placed within the city’s own yearly temperature range. The cold seasons sit in the bottom 35%, summer in the top 20%, and warming or cooling decides spring versus autumn.</li>
        <li>Rains (Varṣā) need at least about 100 mm a month, clearly more than the rest of the year, and warm weather. Cold-season rain doesn’t count.</li>
        <li>Śarad gets at least 30 days after the rains, seasons shorter than three weeks are merged, and the change-over is the last week of one season plus the first of the next (Aṣṭāṅga Hṛdaya Sū 3.58).</li>
        <li>Climate data: NASA POWER averages for 2001–2025 for the ~50 km grid cell around the city. Hill stations next to plains can differ a lot.</li>
      </ul>
      <p class="muted small">The thresholds are a reasoned heuristic, checked against Delhi (79% agreement with the textbook), not a clinically validated rule. In temperate cities the method finds no rainy season and calls autumn Śarad, where Western Ayurveda books call it “Vata season”: the classics and modern practice disagree here. Code: <code>analysis/seasons/ritu.py</code>.</p>
    </section>`;
  bindTips(main);
  main.querySelector('#city').addEventListener('change', (e) => { try { localStorage.setItem(KEY, e.target.value); } catch { /* ignore */ } render(main, d, e.target.value); });
}

export default async function view(main) {
  const d = await fetch('data/cities.json').then((r) => r.json());
  let saved = null; try { saved = localStorage.getItem(KEY); } catch { /* ignore */ }
  render(main, d, saved || 'Delhi');
}
