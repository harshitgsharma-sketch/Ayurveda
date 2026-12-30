// "Test it on yourself": randomised single-person experiments on the guide's habits.
import { makeSchedule, analyse, verdict, iso, pctCap } from './nof1.js';
import { bindTips } from './charts.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = (id) => `ayur:nof1:${id}`;
const load = (id) => { try { return JSON.parse(localStorage.getItem(KEY(id))); } catch { return null; } };
const save = (id, v) => { try { localStorage.setItem(KEY(id), JSON.stringify(v)); } catch { /* private mode */ } };
const fmtDate = (s) => new Date(`${s}T12:00`).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });

let DATA; let POWER;
async function data() {
  if (!DATA) DATA = await fetch('data/experiments.json').then((r) => r.json());
  if (POWER === undefined) POWER = await fetch('data/nof1_power.json').then((r) => (r.ok ? r.json() : null), () => null);
  return DATA;
}

/* ---------- export / import: the file stays on the user's device ---------- */
const FORMAT = 'ayur-nof1';
function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function exportJson(e, st) {
  download(`ayur-experiment-${e.id}-${iso(new Date())}.json`,
    JSON.stringify({ format: FORMAT, version: 1, experiment: e.id, exported: iso(new Date()), started: st.started, days: st.days }, null, 1), 'application/json');
}
function exportCsv(e, st, m) {
  const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [['date', 'pair', 'block', 'arm', 'washout', 'value', 'raw', 'experiment', 'measure'].join(',')]
    .concat(st.days.map((x) => [x.date, x.pair, x.block, x.arm === 'A' ? 'habit' : 'usual', x.washout ? 1 : 0, x.value ?? '', x.raw ?? '', e.id, q(`${m.label} (${m.min}-${m.max})`)].join(',')));
  download(`ayur-experiment-${e.id}-${iso(new Date())}.csv`, `${rows.join('\n')}\n`, 'text/csv');
}
// Check an imported file thoroughly: it comes from outside the app.
function parseImport(text, d) {
  let o;
  try { o = JSON.parse(text); } catch { throw new Error('This isn’t a saved experiment file (not valid JSON).'); }
  if (!o || o.format !== FORMAT || o.version !== 1) throw new Error('This isn’t a file saved by “Test it on yourself”.');
  const e = d.experiments.find((x) => x.id === o.experiment);
  if (!e) throw new Error('This file is for an experiment this site doesn’t have.');
  const m = d.measures[e.measure];
  const lo = e.measure === 'bsfs' ? 0 : m.min; const hi = e.measure === 'bsfs' ? 3 : m.max;
  if (!Array.isArray(o.days) || !o.days.length || o.days.length > 400) throw new Error('The file has no valid schedule.');
  const days = o.days.map((x) => {
    const ok = x && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && Number.isInteger(x.pair) && Number.isInteger(x.block)
      && (x.arm === 'A' || x.arm === 'B') && typeof x.washout === 'boolean'
      && (x.value === undefined || x.value === null || (typeof x.value === 'number' && x.value >= lo && x.value <= hi))
      && (x.raw === undefined || x.raw === null || (Number.isInteger(x.raw) && x.raw >= 1 && x.raw <= 7));
    if (!ok) throw new Error('A day in the file is malformed, so nothing was imported.');
    const day = { date: x.date, pair: x.pair, arm: x.arm, block: x.block, washout: x.washout };
    if (typeof x.value === 'number') day.value = x.value;
    if (Number.isInteger(x.raw)) day.raw = x.raw;
    return day;
  });
  return { e, st: { started: /^\d{4}-\d{2}-\d{2}$/.test(o.started) ? o.started : days[0].date, days } };
}
function importBox(main, d, onDone) {
  const box = main.querySelector('#import');
  if (!box) return;
  const status = box.querySelector('[role=status]');
  box.querySelector('input[type=file]').addEventListener('change', async (ev) => {
    const f = ev.target.files[0];
    if (!f) return;
    try {
      if (f.size > 200000) throw new Error('That file is too large to be a saved experiment.');
      const { e, st } = parseImport(await f.text(), d);
      if (load(e.id) && !window.confirm(`You already have “${e.title}” in progress. Replace it with the file?`)) { status.textContent = 'Import cancelled.'; return; }
      save(e.id, st);
      location.hash = `#/tools/experiments/${e.id}`;
      onDone?.(e);
    } catch (err) { status.textContent = err.message; }
  });
}
const importHtml = `<details class="small" id="import"><summary>Continue an experiment saved on another device</summary>
  <label class="field"><span>Choose a file you downloaded from this tool (.json)</span><input type="file" accept="application/json,.json"></label>
  <p class="muted" role="status" aria-live="polite"></p></details>`;

// How often this design gives the right answer, from analysis/nof1/power.py (simulated with this page's own analysis).
function powerLine(e, m) {
  const p = POWER && POWER.designs[e.id];
  if (!p) return '';
  const tens = (x) => Math.round(x * 10);
  const g1 = p.by_effect['1.0'].green; const g0 = p.by_effect['0.0'].green; const g2 = p.plus2pairs_at_1.green;
  const carry = e.blockDays === 1 && p.carryover_half_at_1.green < g1 - 0.05;
  return `<details class="small"><summary>How well can ${e.pairs} pairs tell?</summary>
    <p>In simulations that use this page’s own analysis, if the habit really improves ${esc(m.label.toLowerCase())} by ${m.mcid} point${m.mcid === 1 ? '' : 's'}, the result reads “Likely helps” about <strong>${tens(g1)} times in 10</strong>. If it does nothing, it wrongly says so about <strong>${Math.max(1, tens(g0))} time${tens(g0) > 1 ? 's' : ''} in 10</strong>. Two more pairs raise the first to about ${tens(g2)} in 10. You can add them when the experiment ends.</p>
    ${carry ? `<p>Because each block is a single day, an effect that lasts into the next day blurs the comparison. If half of it carries over, the chance of seeing it drops to about ${tens(p.carryover_half_at_1.green)} in 10.</p>` : ''}
    <p class="muted">Assumes day-to-day noise of ${POWER.method.noise_sd_in_mcid}× that change and some carry-over of mood between days (${POWER.method.simulations} simulated runs per design). An “Unclear” result is common and honest.</p></details>`;
}

// Bristol type 1-7 is stored as distance from the ideal types 3-4 (0 = ideal, 3 = type 7).
const bristolToDistance = (t) => Math.max(0, Math.abs(t - 3.5) - 0.5);

function list(main, d) {
  main.innerHTML = `
    <nav class="crumbs" aria-label="Breadcrumb"><a href="#/tools">Tools</a> <span aria-hidden="true">/</span> Test it on yourself</nav>
    <header class="page-head"><p class="eyebrow">Single-person experiments</p><h1>Does this habit actually help you?</h1>
      <p class="lead">Studies tell you what works on average. A fair test on yourself tells you what works for you. Each experiment switches a habit on and off in random order, so a good or bad week can’t fool you.</p></header>
    <div class="chapters">${d.experiments.map((e) => {
    const m = d.measures[e.measure];
    const days = e.pairs * 2 * (e.blockDays + e.washoutDays);
    const active = load(e.id);
    return `<a class="chapter" href="#/tools/experiments/${e.id}">
        <span class="chapter-num">${days} days · measures ${esc(m.label.toLowerCase())}</span>
        <span class="chapter-title">${esc(e.title)}</span>
        <span class="muted small">${esc(e.habit)}</span>
        ${active ? '<span class="pill new">In progress</span>' : ''}
      </a>`;
  }).join('')}</div>
    <section class="card note">
      <h2>How it works</h2>
      <ol class="plain small">
        <li>The days are grouped into pairs of blocks. In each pair you do the habit in one block and your usual routine in the other, in a random order you don’t choose.</li>
        <li>Each day you rate one thing (sleep, energy, bloating…) on a simple scale at the same time of day.</li>
        <li>The result compares habit blocks with usual blocks within each pair. An exact randomisation test and a cautious Bayesian estimate tell you how sure you can be.</li>
      </ol>
      <p class="muted small">Based on the CENT 2015 guidance for N-of-1 trials. Self-ratings can’t be blinded, so expectation can colour them. Treat a result as a nudge, not proof.</p>
      <p class="muted small">Your ratings are stored only in this browser. To move an experiment to another device, download it from the experiment page and load it here.</p>
      ${importHtml}
    </section>`;
  importBox(main, d);
}

function intro(main, d, e) {
  const m = d.measures[e.measure];
  const days = e.pairs * 2 * (e.blockDays + e.washoutDays);
  main.innerHTML = `
    <nav class="crumbs" aria-label="Breadcrumb"><a href="#/tools">Tools</a> <span aria-hidden="true">/</span> <a href="#/tools/experiments">Test it on yourself</a> <span aria-hidden="true">/</span> ${esc(e.title)}</nav>
    <header class="page-head"><p class="eyebrow">${days} days · ${e.pairs} pairs of ${e.blockDays}-day blocks${e.washoutDays ? ` (+${e.washoutDays} wash-out day${e.washoutDays > 1 ? 's' : ''} each)` : ''}</p>
      <h1>${esc(e.title)}</h1></header>
    <div class="grid two">
      <section class="card"><h2>What you’ll compare</h2>
        <dl class="kvs"><div class="kv"><dt>Habit days</dt><dd>${esc(e.habit)}</dd></div>
        <div class="kv"><dt>Usual days</dt><dd>${esc(e.usual)}</dd></div>
        <div class="kv"><dt>Daily rating</dt><dd>${esc(m.label)} (${m.min}–${m.max}), ${esc(m.when.toLowerCase())}</dd></div></dl>
        ${e.note ? `<p class="muted small">${esc(e.note)}</p>` : ''}
      </section>
      <section class="card"><h2>What to expect</h2>
        <p class="small">${esc(e.expected)}</p>
        <details><summary class="small">The evidence so far</summary><p class="small muted">${esc(e.evidence)}</p></details>
        ${powerLine(e, m)}
      </section>
    </div>
    <section class="card">
      <h2>Is this safe for you?</h2>
      <p class="small">Don’t run this experiment if any of these apply to you:</p>
      <ul class="crosses small">${e.exclusions.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <label class="confirm"><input type="checkbox" id="ok"> None of these apply to me</label>
      <div class="actions"><button class="btn primary" id="start" disabled>Start tomorrow</button>
        <button class="btn ghost" id="start-today" disabled>Start today</button></div>
    </section>`;
  const ok = main.querySelector('#ok');
  ok.addEventListener('change', () => { main.querySelectorAll('#start, #start-today').forEach((b) => { b.disabled = !ok.checked; }); });
  const begin = (offset) => {
    const start = new Date(); start.setDate(start.getDate() + offset);
    save(e.id, { started: iso(new Date()), days: makeSchedule({ pairs: e.pairs, blockDays: e.blockDays, washoutDays: e.washoutDays, start }) });
    active(main, d, e);
  };
  main.querySelector('#start').addEventListener('click', () => begin(1));
  main.querySelector('#start-today').addEventListener('click', () => begin(0));
}

function dotChart(days, m) {
  const pts = days.filter((x) => typeof x.value === 'number');
  if (pts.length < 2) return '';
  const w = 640; const h = 160; const pad = 24;
  const x = (i) => pad + (i / Math.max(1, days.length - 1)) * (w - 2 * pad);
  const y = (v) => h - pad - ((v - m.min) / (m.max - m.min)) * (h - 2 * pad);
  const blocks = [];
  days.forEach((d, i) => { if (i === 0 || d.block !== days[i - 1].block) blocks.push({ start: i, arm: d.arm }); });
  blocks.forEach((b, i) => { b.end = (blocks[i + 1]?.start ?? days.length) - 1; });
  const bands = blocks.filter((b) => b.arm === 'A').map((b) => `<rect x="${x(b.start) - 4}" y="${pad - 6}" width="${x(b.end) - x(b.start) + 8}" height="${h - 2 * pad + 12}" class="band-a" rx="4"/>`).join('');
  const dots = days.map((d, i) => (typeof d.value === 'number'
    ? `<circle cx="${x(i)}" cy="${y(d.value)}" r="5" class="dot-${d.washout ? 'w' : d.arm.toLowerCase()} hit" tabindex="0" data-tip="${esc(`${fmtDate(d.date)}<br>${d.washout ? 'Wash-out day (not analysed)' : d.arm === 'A' ? 'Habit day' : 'Usual day'}: ${d.raw ?? d.value}`)}"/>` : '')).join('');
  return `<figure class="chart"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Daily ratings, habit days shaded">
      <line x1="${pad}" x2="${w - pad}" y1="${y(m.min)}" y2="${y(m.min)}" class="grid"/><line x1="${pad}" x2="${w - pad}" y1="${y(m.max)}" y2="${y(m.max)}" class="grid"/>
      <text x="${pad - 6}" y="${y(m.max)}" class="axis" text-anchor="end" dominant-baseline="central">${m.max}</text>
      <text x="${pad - 6}" y="${y(m.min)}" class="axis" text-anchor="end" dominant-baseline="central">${m.min}</text>
      ${bands}${dots}</svg>
    <p class="legend small"><span class="key key-a"></span> Habit days (shaded) <span class="key key-b"></span> Usual days <span class="key key-w"></span> Wash-out</p></figure>`;
}

function active(main, d, e) {
  const st = load(e.id);
  const m = d.measures[e.measure];
  const today = iso(new Date());
  const t = st.days.find((x) => x.date === today);
  const due = st.days.filter((x) => x.date <= today);
  const r = analyse(st.days, { higherIsBetter: m.higher, priorSd: m.mcid, mcid: m.mcid });
  const v = verdict(r, 'points');
  const finished = st.days[st.days.length - 1].date < today;
  const isBristol = e.measure === 'bsfs';
  const input = (x) => `<div class="log-row ${x.date === today ? 'today' : ''}">
      <span class="log-date">${fmtDate(x.date)}${x.date === today ? ' · today' : ''}</span>
      <span class="pill ${x.washout ? '' : x.arm === 'A' ? 'k' : ''}">${x.washout ? 'Wash-out' : x.arm === 'A' ? 'Habit' : 'Usual'}</span>
      ${isBristol
    ? `<select data-date="${x.date}" aria-label="Bristol stool type on ${fmtDate(x.date)}"><option value="">–</option>${[1, 2, 3, 4, 5, 6, 7].map((n) => `<option ${x.raw === n ? 'selected' : ''}>${n}</option>`).join('')}</select>`
    : `<input type="range" min="${m.min}" max="${m.max}" step="1" value="${x.value ?? Math.round((m.min + m.max) / 2)}" data-date="${x.date}" aria-label="${esc(m.label)} on ${fmtDate(x.date)}" class="${typeof x.value === 'number' ? 'set' : 'unset'}">
         <output>${typeof x.value === 'number' ? x.value : '–'}</output>`}
    </div>`;
  main.innerHTML = `
    <nav class="crumbs" aria-label="Breadcrumb"><a href="#/tools">Tools</a> <span aria-hidden="true">/</span> <a href="#/tools/experiments">Test it on yourself</a> <span aria-hidden="true">/</span> ${esc(e.title)}</nav>
    <header class="page-head"><p class="eyebrow">Day ${Math.min(due.length, st.days.length)} of ${st.days.length}${finished ? ' · finished' : ''}</p><h1>${esc(e.title)}</h1></header>
    ${t ? `<section class="card today-card ${t.washout ? '' : t.arm === 'A' ? 'arm-a' : 'arm-b'}">
      <p class="eyebrow">Today</p>
      <h2>${t.washout ? 'Wash-out day: switch to ' : ''}${esc(t.arm === 'A' ? e.habit : e.usual)}</h2>
      <p class="muted small">${t.washout ? 'Start the new routine today; this day isn’t analysed, so the last one can wear off.' : `Rate ${esc(m.label.toLowerCase())} ${esc(m.when.toLowerCase())}.`}</p>
    </section>` : !finished ? `<section class="card"><p>Your experiment starts on ${fmtDate(st.days[0].date)}.</p></section>` : ''}
    <section class="card verdict ev-${v.tone}">
      <h2>Result so far</h2>
      <p>${esc(v.text)}</p>
      ${r.ready ? `<dl class="kvs">
        <div class="kv"><dt>Habit days</dt><dd>${r.meanA.toFixed(1)} average</dd></div>
        <div class="kv"><dt>Usual days</dt><dd>${r.meanB.toFixed(1)} average</dd></div>
        <div class="kv"><dt>Chance it helps by a meaningful amount (≥${m.mcid} point${m.mcid === 1 ? '' : 's'})</dt><dd>${pctCap(r.pMeaningful)}%</dd></div>
        <div class="kv"><dt>Randomisation test</dt><dd>p = ${r.pOne.toFixed(2)} one-sided (the smallest possible with ${r.completePairs} pairs is ${r.minP.toFixed(2)})</dd></div>
      </dl>${r.autocorrWarning ? '<p class="muted small">Your ratings run in streaks (one day predicts the next), so the uncertainty has been widened.</p>' : ''}` : ''}
      <p class="muted small">${r.loggedDays} of ${st.days.filter((x) => !x.washout).length} days logged · ${r.completePairs} of ${r.totalPairs} pairs complete.</p>
      ${dotChart(st.days, isBristol ? { ...m, min: 0, max: 3 } : m)}
    </section>
    <section class="card">
      <h2>Daily log</h2>
      <p class="muted small">${isBristol ? 'Pick the Bristol type of your first stool (1 = hard lumps … 4 = smooth sausage … 7 = watery).' : `${esc(m.min)} = ${esc(m.lo.toLowerCase())}, ${esc(m.max)} = ${esc(m.hi.toLowerCase())}.`} Missed a day? Fill it in from memory only if you’re sure; otherwise leave it blank.</p>
      <div class="log">${due.slice().reverse().map(input).join('') || '<p class="muted">Nothing to log yet.</p>'}</div>
      <details class="small"><summary>See the full schedule</summary>
        <ol class="plain schedule">${st.days.map((x) => `<li>${fmtDate(x.date)} · ${x.washout ? 'wash-out, ' : ''}${x.arm === 'A' ? 'habit' : 'usual'}</li>`).join('')}</ol></details>
      ${finished ? `<p class="small">Result still unclear? <button class="btn ghost" id="extend">Add two more pairs</button> (${4 * (e.blockDays + e.washoutDays)} more days, starting tomorrow).</p>` : ''}
      <div class="actions">
        <button class="btn ghost" id="export-json">Download my data (.json)</button>
        <button class="btn ghost" id="export-csv">Download as spreadsheet (.csv)</button>
        <button class="btn ghost" id="stop">Stop and delete this experiment</button></div>
      <p class="muted small">Downloads stay on your device. The .json file can be loaded back on the “Test it on yourself” page, on this or another device. Your ratings are personal health data: don’t post the file publicly.</p>
    </section>`;
  bindTips(main);
  const commit = (date, value, raw) => {
    const s = load(e.id);
    const day = s.days.find((x) => x.date === date);
    day.value = value; if (raw !== undefined) day.raw = raw;
    save(e.id, s);
  };
  main.querySelectorAll('input[type=range]').forEach((inp) => {
    inp.addEventListener('input', () => { inp.nextElementSibling.textContent = inp.value; });
    inp.addEventListener('change', () => { commit(inp.dataset.date, Number(inp.value)); active(main, d, e); main.querySelector(`[data-date="${inp.dataset.date}"]`)?.focus(); });
  });
  main.querySelectorAll('select[data-date]').forEach((sel) => sel.addEventListener('change', () => {
    const n = Number(sel.value);
    commit(sel.dataset.date, sel.value ? bristolToDistance(n) : undefined, sel.value ? n : undefined);
    active(main, d, e);
  }));
  main.querySelector('#export-json').addEventListener('click', () => exportJson(e, load(e.id)));
  main.querySelector('#export-csv').addEventListener('click', () => exportCsv(e, load(e.id), m));
  main.querySelector('#extend')?.addEventListener('click', () => {
    const s = load(e.id);
    const start = new Date(); start.setDate(start.getDate() + 1);
    const p0 = Math.max(...s.days.map((x) => x.pair)) + 1; const b0 = Math.max(...s.days.map((x) => x.block)) + 1;
    const more = makeSchedule({ pairs: 2, blockDays: e.blockDays, washoutDays: e.washoutDays, start })
      .map((x) => ({ ...x, pair: x.pair + p0, block: x.block + b0 }));
    s.days = s.days.concat(more);
    save(e.id, s);
    active(main, d, e);
  });
  main.querySelector('#stop').addEventListener('click', () => {
    if (window.confirm('Delete this experiment and all its ratings? This can’t be undone.')) { localStorage.removeItem(KEY(e.id)); intro(main, d, e); }
  });
}

export default async function view(main, id) {
  const d = await data();
  const e = d.experiments.find((x) => x.id === id);
  if (!e) return list(main, d);
  return load(e.id) ? active(main, d, e) : intro(main, d, e);
}
