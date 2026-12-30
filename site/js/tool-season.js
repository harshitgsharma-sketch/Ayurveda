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

const md = (mmdd) => (mmdd ? fromDoy(doy(mmdd)) : '—');

// How far the season starts move when the same method is fed IMD station normals (analysis/seasons/imd_check.py).
function imdLine(city, check) {
  const c = check && check.cities[city.name];
  if (!c) return '';
  const diffs = c.boundaries.filter((b) => b.diff_days != null).map((b) => b.diff_days);
  return `<details class="small"><summary>Checked against IMD station normals: ${c.within} of ${c.n} season starts within two weeks</summary>
    <p class="muted">Same method, fed the India Meteorological Department’s normals for ${esc(c.station)} instead of NASA’s grid data. Largest shift: ${Math.max(...diffs)} days.</p>
    <div class="table-wrap"><table class="data"><thead><tr><th>Season</th><th>IMD station</th><th>NASA grid (shown above)</th><th>Days apart</th></tr></thead><tbody>
    ${c.boundaries.map((b) => `<tr><td>${RITU[b.ritu].name}</td><td>${md(b.a)}</td><td>${md(b.b)}</td><td>${b.diff_days ?? 'missing'}</td></tr>`).join('')}
    </tbody></table></div></details>`;
}

// Udaipur: three sources side by side, and how much the start of the rains moves from year to year.
function udaipurSection(city, { check, udaipur }) {
  const imd = check && check.cities.Udaipur;
  const era = check && check.H2.boundaries;
  const gaps = city.ritus.flatMap((r) => [imd && imd.boundaries.find((b) => b.ritu === r.ritu), era && era.find((b) => b.ritu === r.ritu)])
    .map((b) => (b && b.a ? Math.min((doy(b.a) - 0 - (doy(b.b)) + 365) % 365, (doy(b.b) - doy(b.a) + 365) % 365) : 0));
  const maxGap = Math.max(...gaps);
  const on = Object.entries(udaipur.varsha_onset_by_year).filter(([, v]) => v);
  const sp = check && check.udaipur_varsha_onset_spread;
  const w = 760; const pad = 40; const h = 150;
  const x0 = doy('06-01'); const x1 = doy('07-31');
  const x = (dd) => pad + ((dd - x0) / (x1 - x0)) * (w - 2 * pad);
  const years = on.map(([y]) => +y); const ymin = Math.min(...years); const ymax = Math.max(...years);
  const y = (yr) => 10 + ((yr - ymin) / (ymax - ymin)) * (h - 40);
  const jj = Object.entries(udaipur.jjas_rain_mm_by_year).filter(([yr]) => +yr <= 2025).map(([, v]) => v).sort((a, b) => a - b);
  const q = (p) => jj[Math.round((jj.length - 1) * p)];
  return `<section class="card" id="udaipur">
    <p class="eyebrow">City page</p>
    <h2>Udaipur’s seasons in detail</h2>
    <p>Udaipur sits in the Aravalli hills at about 570 m. Its days are as hot as Jaipur’s, but its nights are cooler. Its year has all six seasons. Winter is cold enough for Śiśira (January nights average about 7 °C at Dabok) and the rains are short: 89% of the year’s rain falls from June to September.</p>
    <div class="table-wrap"><table class="data"><caption class="small muted">Start of each season from three independent climate sources, using the same method</caption>
      <thead><tr><th>Season</th><th>NASA POWER grid (used by this tool)</th><th>IMD station, Dabok airport</th><th>ERA5 reanalysis, 1991–2020</th></tr></thead><tbody>
      ${city.ritus.map((r) => { const i = imd && imd.boundaries.find((b) => b.ritu === r.ritu); const e = era && era.find((b) => b.ritu === r.ritu);
        return `<tr><td>${RITU[r.ritu].name} <span class="muted">· ${esc(RITU[r.ritu].en.toLowerCase())}</span></td><td>${md(r.from)}</td><td>${md(i && i.a)}</td><td>${md(e && e.a)}</td></tr>`; }).join('')}
    </tbody></table></div>
    <p class="small">Both other sources put every season start within ${maxGap} days of the tool’s date, so the dates above are reasonably solid <em>as averages</em>. Any single year can differ, most of all for the rains.</p>
    <h3>When do the rains actually start?</h3>
    ${sp ? `<p class="small">Counting the rains as starting with the first five days after 1 June that bring 15 mm or more: in a typical year that’s about <strong>${esc(md(sp.median))}</strong>. In 8 years out of 10 it falls between <strong>${esc(md(sp.p10))}</strong> and <strong>${esc(md(sp.p90))}</strong>. The latest start in ${sp.years} years was ${esc(md(sp.latest))}.</p>` : ''}
    <figure class="chart"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Start of the rains in Udaipur each year from ${ymin} to ${ymax}, mostly between early June and early July">
      ${['06-01', '06-15', '07-01', '07-15', '07-31'].map((m) => `<line x1="${x(doy(m))}" x2="${x(doy(m))}" y1="4" y2="${h - 26}" class="grid"/><text x="${x(doy(m))}" y="${h - 10}" class="axis" text-anchor="middle">${md(m)}</text>`).join('')}
      ${on.map(([yr, v]) => `<g class="hit" data-tip="${esc(`${yr}: rains from ${md(v)}`)}"><circle cx="${x(doy(v))}" cy="${y(+yr)}" r="3" class="mark"/></g>`).join('')}
      <text x="2" y="14" class="axis">${ymin}</text><text x="2" y="${h - 30}" class="axis">${ymax}</text>
    </svg><figcaption class="muted small">One dot per year, ${ymin} at the top to ${ymax} at the bottom. Source: ERA5 reanalysis (Open-Meteo), grid cell 24.5° N 73.75° E, from CURIOSITY-LAB’s data cache.</figcaption></figure>
    <details class="chart-table"><summary>Show the start of the rains for every year</summary>
      <div class="table-wrap"><table class="data"><thead><tr><th>Year</th><th>Rains from</th><th>June–Sept rain (mm)</th></tr></thead><tbody>
      ${on.map(([yr, v]) => `<tr><td>${yr}</td><td>${md(v)}</td><td>${+yr <= 2025 ? Math.round(udaipur.jjas_rain_mm_by_year[yr]) : '—'}</td></tr>`).join('')}
      </tbody></table></div><p class="muted small">2026 rain total left out: the latest season’s reanalysis numbers are still preliminary and don’t yet match other sources.</p></details>
    <p class="small">June–September rain in that grid cell: half of the monsoons from 1950 to 2025 brought between about ${Math.round(q(0.25))} and ${Math.round(q(0.75))} mm. The wettest brought ${Math.round(jj[jj.length - 1])} mm and the driest ${Math.round(jj[0])} mm. For this year’s monsoon against normal, see CURIOSITY-LAB’s <em>Monsoon to Plate</em>, which uses a different rain series.</p>
    <p class="small"><strong>What it means for routine.</strong> Follow the season card above. Since the rains here can start anywhere from early June to mid-July, switch to the Varṣā routine when the rains actually settle in, not by the calendar: freshly cooked, light food, and boiled or filtered water. Udaipur’s short, sharp rains and dry heat before them make the Grīṣma advice to drink before you’re thirsty especially relevant in May and June.</p>
  </section>`;
}

function render(main, d, name, extra = {}) {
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
      ${imdLine(city, extra.check)}
      ${climateTable(city)}
    </section>
    ${city.name === 'Udaipur' && extra.udaipur ? udaipurSection(city, extra) : ''}
    <section class="card note">
      <h2>How this is worked out</h2>
      <ul class="small">
        <li>Each day is placed within the city’s own yearly temperature range. The cold seasons sit in the bottom 35%, summer in the top 20%, and warming or cooling decides spring versus autumn.</li>
        <li>Rains (Varṣā) need at least about 100 mm a month, clearly more than the rest of the year, and warm weather. Cold-season rain doesn’t count.</li>
        <li>Śarad gets at least 30 days after the rains, seasons shorter than three weeks are merged, and the change-over is the last week of one season plus the first of the next (Aṣṭāṅga Hṛdaya Sū 3.58).</li>
        <li>Climate data: NASA POWER averages for 2001–2025 for the ~50 km grid cell around the city. Hill stations next to plains can differ a lot.</li>
        ${extra.check ? `<li>Checked against the India Meteorological Department’s station normals for ${Object.keys(extra.check.cities).length} Indian cities (a pre-registered test): ${extra.check.H1.within_14d} of ${extra.check.H1.boundaries} season starts (${Math.round(extra.check.H1.share * 100)}%) land within two weeks of the dates shown here, a median of ${extra.check.H1.median_abs_diff_days} days apart. The worst fit is Kochi, where the seasons are driven by rain. <a href="../research/seasons-imd.md">Report</a></li>` : ''}
      </ul>
      <p class="muted small">The thresholds are a reasoned heuristic, checked against Delhi (79% agreement with the textbook), not a clinically validated rule. In temperate cities the method finds no rainy season and calls autumn Śarad, where Western Ayurveda books call it “Vata season”: the classics and modern practice disagree here. Code: <code>analysis/seasons/ritu.py</code>.</p>
    </section>`;
  bindTips(main);
  main.querySelector('#city').addEventListener('change', (e) => { try { localStorage.setItem(KEY, e.target.value); } catch { /* ignore */ } render(main, d, e.target.value, extra); });
}

export default async function view(main, arg) {
  const get = (f) => fetch(`data/${f}.json`).then((r) => (r.ok ? r.json() : null), () => null);
  const [d, check, udaipur] = await Promise.all([fetch('data/cities.json').then((r) => r.json()), get('seasons_check'), get('udaipur')]);
  const extra = { check, udaipur };
  const fromUrl = arg && d.cities.find((c) => c.name.toLowerCase() === decodeURIComponent(arg).toLowerCase());
  let saved = null; try { saved = localStorage.getItem(KEY); } catch { /* ignore */ }
  render(main, d, fromUrl ? fromUrl.name : saved || 'Delhi', extra);
}
