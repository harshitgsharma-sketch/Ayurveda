import {
  CHAPTERS, DOSHAS, CLOCK, FOCUS, TONGUE, SEASON_MODES, CARD_EVIDENCE, RATING_LABEL, GLOSSARY,
} from './data.js';
import {
  loadChapter, getQuiz, getHabits, getSeasonTable, getEvidence, toCards,
} from './content.js';

/* ---------- storage (per-browser; never required for the page to work) ---------- */
const PREFIX = 'ayur:';
const store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(PREFIX + key);
      return v == null ? fallback : JSON.parse(v);
    } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch { /* private mode */ }
  },
};

/* ---------- helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inline = (md) => window.marked.parseInline(md);
const pad = (n) => String(n).padStart(2, '0');
const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const DAY = 86400000;
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

const main = $('#main');
let timers = [];
const clearTimers = () => { timers.forEach(clearInterval); timers = []; };

function rankDoshas(score) {
  return Object.entries(score).sort((a, b) => b[1] - a[1]).map(([k]) => k);
}
function typeName(score) {
  const [a, b] = rankDoshas(score);
  return score[a] - score[b] <= 1 ? `${DOSHAS[a].name}-${DOSHAS[b].name}` : DOSHAS[a].name;
}

function errorView(err) {
  main.innerHTML = `<section class="card error"><h2>Something didn’t load</h2>
    <p>${esc(err.message)}</p>
    <p class="muted">The site reads the guide’s markdown files, so it has to be served from the repository root (for example <code>python3 -m http.server</code>), not opened as a file.</p></section>`;
}

/* ---------- Today ---------- */
function polar(c, r, deg) {
  const a = ((deg - 90) * Math.PI) / 180;
  return [c + r * Math.cos(a), c + r * Math.sin(a)];
}
function segPath(c, a0, a1, ro, ri) {
  const [x0, y0] = polar(c, ro, a0); const [x1, y1] = polar(c, ro, a1);
  const [x2, y2] = polar(c, ri, a1); const [x3, y3] = polar(c, ri, a0);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M${x0} ${y0} A${ro} ${ro} 0 ${large} 1 ${x1} ${y1} L${x2} ${y2} A${ri} ${ri} 0 ${large} 0 ${x3} ${y3} Z`;
}
function currentBlock(now = new Date()) {
  const h = now.getHours();
  return CLOCK.find((b) => (h - b.start + 24) % 24 < 4);
}
function clockSVG(now = new Date()) {
  const c = 130; const ro = 104; const ri = 72;
  const cur = currentBlock(now);
  const segs = CLOCK.map((b) => {
    const a0 = b.start * 15 + 0.6; const a1 = (b.start + 4) * 15 - 0.6;
    const [lx, ly] = polar(c, (ro + ri) / 2, (a0 + a1) / 2);
    const active = b === cur;
    return `<path d="${segPath(c, a0, a1, ro, ri)}" class="seg ${b.dosha} ${active ? 'active' : ''}"/>
      <text x="${lx}" y="${ly}" class="seg-label ${active ? 'active' : ''}" dominant-baseline="central" text-anchor="middle">${DOSHAS[b.dosha].name[0]}</text>`;
  }).join('');
  const ticks = [[0, '12am'], [6, '6am'], [12, '12pm'], [18, '6pm']].map(([h, t]) => {
    const [x, y] = polar(c, ro + 16, h * 15);
    return `<text x="${x}" y="${y}" class="tick" dominant-baseline="central" text-anchor="middle">${t}</text>`;
  }).join('');
  const deg = (now.getHours() + now.getMinutes() / 60) * 15;
  const [nx, ny] = polar(c, ro + 4, deg);
  const [bx, by] = polar(c, ri - 6, deg);
  const time = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return `<svg viewBox="0 0 260 260" role="img" aria-label="Dosha clock: it is ${esc(time)}, ${DOSHAS[cur.dosha].name} time">
    ${segs}${ticks}
    <line x1="${bx}" y1="${by}" x2="${nx}" y2="${ny}" class="needle"/>
    <circle cx="${nx}" cy="${ny}" r="5" class="needle-dot"/>
    <text x="${c}" y="${c - 10}" class="clock-dosha ${cur.dosha}" text-anchor="middle">${DOSHAS[cur.dosha].name}</text>
    <text x="${c}" y="${c + 16}" class="clock-time" text-anchor="middle">${esc(time)}</text>
  </svg>`;
}
function renderClock(el) {
  const cur = currentBlock();
  el.innerHTML = `<div class="clock">${clockSVG()}</div>
    <p class="now"><span class="pill ${cur.dosha}">${esc(cur.label)}</span> ${esc(cur.now)}</p>
    <p class="muted small">The fixed 4-hour blocks are a modern scheme; the classics divide the day into thirds from sunrise. <a href="#/learn/02-daily-routine/1">Where this comes from</a></p>`;
}

function seasonNow(modeKey, now = new Date()) {
  const { seasons } = SEASON_MODES[modeKey];
  const sorted = [...seasons].sort((a, b) => (a.start[0] * 100 + a.start[1]) - (b.start[0] * 100 + b.start[1]));
  const today = (now.getMonth() + 1) * 100 + now.getDate();
  let idx = -1;
  sorted.forEach((s, i) => { if (s.start[0] * 100 + s.start[1] <= today) idx = i; });
  if (idx < 0) idx = sorted.length - 1;
  const cur = sorted[idx]; const next = sorted[(idx + 1) % sorted.length];
  const t = startOfDay(now);
  let nextDate = new Date(now.getFullYear(), next.start[0] - 1, next.start[1]);
  if (nextDate <= t) nextDate = new Date(now.getFullYear() + 1, next.start[0] - 1, next.start[1]);
  let curDate = new Date(now.getFullYear(), cur.start[0] - 1, cur.start[1]);
  if (curDate > t) curDate = new Date(now.getFullYear() - 1, cur.start[0] - 1, cur.start[1]);
  const toNext = Math.round((nextDate - t) / DAY);
  const since = Math.round((t - curDate) / DAY);
  return { cur, next, toNext, since, transition: toNext <= 7 || since < 7 };
}

// The seasons table uses arrows for exercise intensity; spell them out.
function exerciseWords(v) {
  const map = { '↑↑↑': 'Most vigorous of the year', '↑↑': 'Strong', '↓': 'Light', '↓/moderate': 'Light to moderate' };
  return map[v.trim()] || v;
}

// The local-seasons tool's ritus, mapped to the Chapter 4 checklist columns and the dosha to watch.
const RITU_COL = { Shishira: ['Winter', 'k'], Vasanta: ['Spring', 'k'], Grishma: ['Summer', 'p'], Varsha: ['Monsoon', 'v'], Sharad: ['Autumn', 'p'], Hemanta: ['Winter', 'k'] };
async function citySeason() {
  let name = null; try { name = localStorage.getItem('ayur:season:city'); } catch { /* ignore */ }
  const [{ cityNow, RITU }, d] = await Promise.all([import('./tool-season.js'), fetch('data/cities.json').then((r) => r.json())]);
  const city = d.cities.find((c) => c.name === name) || d.cities.find((c) => c.name === 'Delhi');
  const n = cityNow(city);
  const [col, dosha] = RITU_COL[n.now.ritu];
  const days = n.next.dist;
  return {
    city: city.name,
    cur: { name: `${n.R.name} · ${n.R.en.toLowerCase()}`, dosha, col },
    next: { name: `${RITU[n.next.ritu].name} · ${RITU[n.next.ritu].en.toLowerCase()}` },
    toNext: days, transition: n.inSandhi,
  };
}

async function renderSeason(el) {
  const mode = store.get('seasonMode', 'india');
  const table = await getSeasonTable();
  const s = mode === 'city' ? await citySeason() : seasonNow(mode);
  const col = table[s.cur.col] || {};
  const rows = ['Main taste', 'Exercise', 'Oil', 'Avoid', 'Sleep']
    .filter((k) => col[k])
    .map((k) => `<div class="kv"><dt>${esc(k)}</dt><dd>${inline(k === 'Exercise' ? exerciseWords(col[k]) : col[k])}</dd></div>`).join('');
  const options = [['city', { label: 'My city (from its climate)' }], ...Object.entries(SEASON_MODES)]
    .map(([k, m]) => `<option value="${k}" ${k === mode ? 'selected' : ''}>${esc(m.label)}</option>`).join('');
  el.innerHTML = `
    <div class="card-head">
      <h2>Season</h2>
      <label class="select"><span class="sr-only">Season calendar</span><select id="season-mode">${options}</select></label>
    </div>
    <p class="season-name"><span class="dot ${s.cur.dosha}"></span>${esc(s.cur.name)}</p>
    <p class="muted small">${DOSHAS[s.cur.dosha].name} is the dosha to watch. Next: ${esc(s.next.name)} in ${s.toNext} day${s.toNext === 1 ? '' : 's'}.</p>
    ${s.transition ? `<p class="callout"><strong>Season transition.</strong> The two weeks between seasons are when people fall ill most. Change habits gradually and keep food light.</p>` : ''}
    <dl class="kvs">${rows}</dl>
    ${mode === 'city' ? `<p class="muted small">Computed from ${esc(s.city)}’s climate. <a href="#/tools/season">Change city or see the year →</a></p>` : mode !== 'india' ? '<p class="muted small">This three-season scheme is modern, not classical. Try “My city” for seasons from your own climate.</p>' : ''}
    <a class="link" href="#/learn/04-seasons">Read the seasons chapter →</a>`;
  $('#season-mode', el).addEventListener('change', (e) => { store.set('seasonMode', e.target.value); renderSeason(el); });
}

function focusCard(quiz) {
  const top = rankDoshas(quiz.vikriti)[0];
  const f = FOCUS[top];
  return `<section class="card focus ${top}">
    <div class="card-head"><h2>Your focus: ${esc(f.headline)}</h2><span class="pill ${top}">${DOSHAS[top].name}</span></div>
    <p class="muted">${esc(f.why)}</p>
    <div class="cols">
      <div><h3>Do more</h3><ul class="ticks">${f.do.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <div><h3>Ease off</h3><ul class="crosses">${f.ease.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
    </div>
    <dl class="kvs"><div class="kv"><dt>Breath</dt><dd>${esc(f.breath)}</dd></div><div class="kv"><dt>Move</dt><dd>${esc(f.move)}</dd></div></dl>
  </section>`;
}

async function renderChecklist(el) {
  const habits = await getHabits();
  const startISO = store.get('pathStart', null);
  if (!startISO) {
    const first = habits.filter((h) => h.week === 1);
    el.innerHTML = `<div class="card-head"><h2>Your 12-week path</h2></div>
      <p class="muted">One new habit each week, starting small. Week 1:</p>
      <ul class="plain">${first.map((h) => `<li><strong>${inline(h.add)}</strong><br><span class="muted small">Minimum: ${inline(h.min)}</span></li>`).join('')}</ul>
      <button class="btn primary" id="start-path">Start my path today</button>`;
    $('#start-path', el).addEventListener('click', () => { store.set('pathStart', dateKey()); renderChecklist(el); });
    return;
  }
  const [y, m, d] = startISO.split('-').map(Number);
  const days = Math.max(0, Math.floor((startOfDay(new Date()) - new Date(y, m - 1, d)) / DAY));
  const week = Math.min(12, Math.floor(days / 7) + 1);
  const unlocked = habits.filter((h) => h.week <= week);
  const key = dateKey();
  const checks = store.get('checks', {});
  const today = checks[key] || {};
  const done = unlocked.filter((h) => today[h.week]).length;
  el.innerHTML = `<div class="card-head">
      <h2>Today’s habits</h2>
      <span class="muted small">Week ${week} of 12 · ${done}/${unlocked.length} done</span>
    </div>
    <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${unlocked.length}" aria-valuenow="${done}"><span style="width:${(done / unlocked.length) * 100}%"></span></div>
    <ul class="checklist">${unlocked.slice().reverse().map((h) => `
      <li><label class="${today[h.week] ? 'done' : ''}">
        <input type="checkbox" data-week="${h.week}" ${today[h.week] ? 'checked' : ''}>
        <span class="box" aria-hidden="true"></span>
        <span class="text"><span class="title">${inline(h.add)}${h.week === week ? ' <span class="pill new">New this week</span>' : ''}</span>
        <span class="muted small">Minimum: ${inline(h.min)}</span></span>
      </label></li>`).join('')}</ul>
    <p class="muted small">Missed a day? Do the minimum version. Streaks matter less than rhythm.</p>`;
  el.querySelectorAll('input[type=checkbox]').forEach((cb) => cb.addEventListener('change', () => {
    const all = store.get('checks', {});
    all[key] = { ...(all[key] || {}), [cb.dataset.week]: cb.checked };
    store.set('checks', all);
    renderChecklist(el);
    $(`input[data-week="${cb.dataset.week}"]`, el)?.focus();
  }));
}

function renderTongue(el) {
  const key = dateKey();
  const all = store.get('tongue', {});
  const val = all[key];
  el.innerHTML = `<div class="card-head"><h2>Tongue check</h2></div>
    <p class="muted small">After scraping, look at the coating. It’s your daily digestion gauge.</p>
    <div class="seg-buttons" role="group" aria-label="Tongue coating">
      ${Object.entries(TONGUE).map(([k, t]) => `<button class="chip ${val === k ? 'on' : ''}" data-v="${k}" aria-pressed="${val === k}">${esc(t.label)}</button>`).join('')}
    </div>
    ${val ? `<p class="hint">${esc(TONGUE[val].hint)}</p>` : ''}`;
  el.querySelectorAll('button[data-v]').forEach((b) => b.addEventListener('click', () => {
    const next = store.get('tongue', {});
    next[key] = next[key] === b.dataset.v ? undefined : b.dataset.v;
    store.set('tongue', next);
    renderTongue(el);
    $(`button[data-v="${b.dataset.v}"]`, el)?.focus();
  }));
}

async function viewToday() {
  const extras = await import('./today-extras.js');
  const quiz = store.get('quiz', null);
  const now = new Date();
  const hello = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening';
  main.innerHTML = `
    <header class="page-head">
      <p class="eyebrow">${now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1>${hello}${quiz ? `, ${esc(typeName(quiz.prakriti))}` : ''}.</h1>
    </header>
    ${quiz ? '' : `<section class="card hero">
      <div><h2>Know your type in 3 minutes</h2>
      <p>13 quick questions show your natural constitution and what’s out of balance right now. The rest of the site then adapts to you.</p></div>
      <a class="btn primary" href="#/quiz">Take the quiz</a></section>`}
    <div class="grid">
      <section class="card" id="clock-card" aria-live="polite"></section>
      <section class="card" id="checklist-card"></section>
      ${quiz ? focusCard(quiz) : ''}
      <section class="card" id="experiment-card" hidden></section>
      <section class="card" id="season-card"></section>
      <section class="card" id="tongue-card"></section>
      <section class="card" id="myth-card" hidden></section>
      <section class="card" id="herb-card" hidden></section>
    </div>
    ${extras.exploreStrip()}`;
  const clockEl = $('#clock-card');
  renderClock(clockEl);
  timers.push(setInterval(() => renderClock(clockEl), 30000));
  renderTongue($('#tongue-card'));
  await Promise.all([
    renderSeason($('#season-card')), renderChecklist($('#checklist-card')),
    extras.renderExperiment($('#experiment-card')), extras.renderMyth($('#myth-card')), extras.renderHerbAlert($('#herb-card')),
  ]);
}

/* ---------- Quiz ---------- */
async function viewQuiz() {
  const questions = await getQuiz();
  const answers = [Array(questions.length).fill(null), Array(questions.length).fill(null)];
  let round = 0; let q = -1; // -1 = intro screen for the round

  const roundIntro = [
    { title: 'Part 1: your nature', text: 'For each trait, pick what has been true for <strong>most of your life</strong>. This is your Prakriti, the constitution you were born with.' },
    { title: 'Part 2: right now', text: 'Same traits again, but answer for <strong>the last 1–3 months</strong>. This is your Vikriti, your current state. It’s what you work on first.' },
  ];

  function draw() {
    if (q < 0) {
      main.innerHTML = `<section class="card quiz-intro">
        <p class="eyebrow">Step ${round + 1} of 2</p>
        <h1>${roundIntro[round].title}</h1>
        <p>${roundIntro[round].text}</p>
        <p class="muted small">${questions.length} questions · about a minute and a half</p>
        <button class="btn primary" id="go">Begin</button>
      </section>`;
      $('#go').addEventListener('click', () => { q = 0; draw(); });
      $('#go').focus();
      return;
    }
    const item = questions[q];
    const chosen = answers[round][q];
    const pct = ((round * questions.length + q) / (questions.length * 2)) * 100;
    main.innerHTML = `<section class="card quiz">
      <div class="progress" aria-hidden="true"><span style="width:${pct}%"></span></div>
      <p class="eyebrow">${round === 0 ? 'Most of your life' : 'Last 1–3 months'} · ${q + 1}/${questions.length}</p>
      <h1>${esc(item.trait)}</h1>
      <div class="options" role="radiogroup" aria-label="${esc(item.trait)}">
        ${['v', 'p', 'k'].map((d) => `<button class="option ${chosen === d ? 'on' : ''}" role="radio" aria-checked="${chosen === d}" data-d="${d}">${esc(item.options[d])}</button>`).join('')}
      </div>
      <div class="quiz-nav">
        <button class="btn ghost" id="back">← Back</button>
      </div>
    </section>`;
    main.querySelectorAll('.option').forEach((b) => b.addEventListener('click', () => {
      answers[round][q] = b.dataset.d;
      if (q < questions.length - 1) { q++; draw(); main.querySelector('.option')?.focus(); return; }
      if (round === 0) { round = 1; q = -1; draw(); return; }
      finish();
    }));
    $('#back').addEventListener('click', () => {
      if (q > 0) q--; else if (round === 1) { round = 0; q = questions.length - 1; } else { location.hash = '#/'; return; }
      draw();
    });
    main.querySelector('.option.on, .option')?.focus();
  }

  function finish() {
    const score = (arr) => arr.reduce((acc, d) => { if (d) acc[d]++; return acc; }, { v: 0, p: 0, k: 0 });
    store.set('quiz', { prakriti: score(answers[0]), vikriti: score(answers[1]), date: dateKey() });
    location.hash = '#/result';
  }
  draw();
}

function bars(score, total) {
  return `<div class="bars">${['v', 'p', 'k'].map((d) => `
    <div class="bar-row">
      <span class="bar-label">${DOSHAS[d].name}</span>
      <span class="bar"><span class="fill ${d}" style="width:${(score[d] / total) * 100}%"></span></span>
      <span class="bar-val">${score[d]}</span>
    </div>`).join('')}</div>`;
}

function viewResult() {
  const quiz = store.get('quiz', null);
  if (!quiz) { location.hash = '#/quiz'; return; }
  const total = quiz.prakriti.v + quiz.prakriti.p + quiz.prakriti.k || 1;
  const pTop = rankDoshas(quiz.prakriti)[0];
  const vTop = rankDoshas(quiz.vikriti)[0];
  main.innerHTML = `
    <header class="page-head">
      <p class="eyebrow">Your result</p>
      <h1>You are <span class="${pTop}-text">${esc(typeName(quiz.prakriti))}</span> by nature.</h1>
      <p class="lead">${pTop === vTop
    ? `Right now ${DOSHAS[vTop].name} is also running highest. Bring it back toward balance and don’t let it build further.`
    : `Right now <strong>${DOSHAS[vTop].name}</strong> is running highest, so that’s what to work on first.`}</p>
    </header>
    <div class="grid two">
      <section class="card"><h2>Nature (Prakriti)</h2><p class="muted small">Most of your life</p>${bars(quiz.prakriti, total)}</section>
      <section class="card"><h2>Right now (Vikriti)</h2><p class="muted small">Last 1–3 months</p>${bars(quiz.vikriti, total)}</section>
    </div>
    ${focusCard(quiz)}
    <section class="card note">
      <p><span class="badge grey">${RATING_LABEL.grey}</span> Constitution typing is a lens for self-reflection, not a diagnosis. Studies find practitioners agree fairly well on Vata and Pitta and less on Kapha.</p>
    </section>
    <div class="actions">
      <a class="btn primary" href="#/">Go to Today</a>
      <a class="btn ghost" href="#/learn/01-foundations">Learn about the doshas</a>
      <a class="btn ghost" href="#/quiz">Retake the quiz</a>
    </div>`;
}

/* ---------- Learn ---------- */
function viewLearn() {
  const progress = store.get('learned', {});
  main.innerHTML = `
    <header class="page-head"><p class="eyebrow">Learn</p><h1>The guide, one card at a time</h1>
      <p class="lead">Nine short chapters. Each card takes a few minutes and ends with something to try.</p></header>
    <div class="chapters">${CHAPTERS.map((c, i) => {
    const p = progress[c.id];
    const pct = p ? Math.round(((p.max + 1) / p.total) * 100) : 0;
    return `<a class="chapter" href="#/learn/${c.id}">
        <span class="chapter-icon" aria-hidden="true">${c.icon}</span>
        <span class="chapter-num">${i === 0 ? 'Intro' : `Chapter ${i}`}</span>
        <span class="chapter-title">${esc(c.title)}</span>
        <span class="muted small">${esc(c.blurb)}</span>
        <span class="progress thin" aria-label="${pct}% read"><span style="width:${pct}%"></span></span>
      </a>`;
  }).join('')}</div>`;
}

function rewriteLinks(root) {
  root.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href');
    const m = href.match(/^([\w-]+)\.md(#.*)?$/);
    // Research write-ups that have a page on the site go there; other repo files are served raw from the repo root.
    const SITE_PAGES = { 'research/youtube-titles.md': '#/research/youtube', 'research/llm-benchmark.md': '#/research/ai', 'research/notes/dossiers.md': '#/research/questions', 'research/notes/classical.md': '#/research/sources' };
    if (m) a.setAttribute('href', `#/learn/${m[1]}`);
    else if (SITE_PAGES[href]) a.setAttribute('href', SITE_PAGES[href]);
    else if (/^[\w-]+\/[\w./-]+\.md(#.*)?$/.test(href)) a.setAttribute('href', `../${href}`);
    else if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
  });
}

function wrapTables(root) {
  root.querySelectorAll('table').forEach((t) => {
    const w = document.createElement('div');
    w.className = 'table-wrap';
    w.tabIndex = 0;
    t.replaceWith(w);
    w.appendChild(t);
  });
}

function addGlossary(root) {
  const terms = Object.keys(GLOSSARY).sort((a, b) => b.length - a.length);
  for (const term of terms) {
    const re = new RegExp(`(?<!\\p{L})${term}(?!\\p{L})`, 'u');
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement.closest('a, code, .term, h1, h2, h3, th') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    let node;
    while ((node = walker.nextNode())) {
      const m = node.data.match(re);
      if (!m) continue;
      const after = node.splitText(m.index);
      after.splitText(term.length);
      const span = document.createElement('span');
      span.className = 'term';
      span.tabIndex = 0;
      span.dataset.def = GLOSSARY[term];
      span.setAttribute('aria-label', `${term}: ${GLOSSARY[term]}`);
      span.textContent = term;
      after.replaceWith(span);
      break;
    }
  }
}

// Classical-source tracing (research/notes/classical.md): rules whose guide location matches this card's section.
const PROV_LABEL = { classical: ['Classical', 'green'], 'classical-adapted': ['Adapted', 'yellow'], 'modern-ayurveda': ['Modern', 'grey'], 'not-found': ['Not found', 'red'] };
let classicalRows;
let reviewMod;
async function sourcesFor(chapterId, cardTitle) {
  const sec = (cardTitle.match(/^(\d+\.\d+)/) || [])[1];
  if (!sec) return [];
  classicalRows ||= fetch('data/classical.json').then((r) => (r.ok ? r.json() : []), () => []);
  const ch = chapterId.slice(0, 2);
  return (await classicalRows).filter((r) => [...r.guide_chapter.matchAll(/(\d\d) §(\d+\.\d+)/g)].some(([, c, x]) => c === ch && x === sec));
}
function sourcesPanel(rows, reviews, badge) {
  if (!rows.length) return '';
  const counts = Object.keys(PROV_LABEL).map((k) => [k, rows.filter((r) => r.provenance === k).length]).filter(([, n]) => n);
  return `<details class="sources-panel"><summary><strong>Where this comes from</strong> · ${counts.map(([k, n]) => `${n} ${PROV_LABEL[k][0].toLowerCase()}`).join(', ')}</summary>
    <ul class="plain">${rows.map((r) => { const [l, t] = PROV_LABEL[r.provenance] || PROV_LABEL['not-found'];
    const rv = r.provenance === 'not-found' && badge ? ` ${badge(reviews, [`rule:${r.id}`, 'section:rules'])}` : '';
    return `<li class="small"><span class="badge ${t}">${l}</span>${rv} <strong>${esc(r.guide_rule)}</strong><br><span class="muted">${esc(r.source_text)}${r.locus ? `, ${esc(r.locus)}` : ''}. ${esc(r.notes || '')}</span></li>`; }).join('')}</ul>
    <a class="link small" href="#/research/sources">How every rule was traced →</a></details>`;
}

function evidenceFor(title) {
  return CARD_EVIDENCE.find((e) => e.re.test(title));
}

async function viewChapter(id, cardIdx) {
  const meta = CHAPTERS.find((c) => c.id === id);
  if (!meta) { location.hash = '#/learn'; return; }
  const md = await loadChapter(id);
  const { title, cards } = toCards(md);
  const i = Math.max(0, Math.min(cards.length - 1, Number(cardIdx) || 0));
  const card = cards[i];

  const progress = store.get('learned', {});
  const prev = progress[id] || { max: -1, total: cards.length };
  progress[id] = { max: Math.max(prev.max, i), total: cards.length };
  store.set('learned', progress);

  const words = card.md.split(/\s+/).length;
  const mins = Math.max(1, Math.round(words / 200));
  const ev = evidenceFor(card.title);
  const chIdx = CHAPTERS.indexOf(meta);
  const nextCh = CHAPTERS[chIdx + 1];
  const nextHref = i < cards.length - 1 ? `#/learn/${id}/${i + 1}` : nextCh ? `#/learn/${nextCh.id}` : '#/evidence';
  const nextLabel = i < cards.length - 1 ? 'Next card →' : nextCh ? `Next: ${nextCh.title} →` : 'See the evidence →';

  main.innerHTML = `
    <nav class="crumbs" aria-label="Breadcrumb"><a href="#/learn">Learn</a> <span aria-hidden="true">/</span> ${esc(meta.title)}</nav>
    <div class="lesson-layout">
      <aside class="toc" aria-label="Cards in this chapter">
        <p class="eyebrow">${esc(title)}</p>
        <ol>${cards.map((c, j) => `<li><a href="#/learn/${id}/${j}" ${j === i ? 'aria-current="page"' : ''} class="${j <= progress[id].max ? 'seen' : ''}">${esc(c.title.replace(/^\d+\.\d+\s*/, ''))}</a></li>`).join('')}</ol>
      </aside>
      <article class="card lesson">
        <div class="dots" aria-hidden="true">${cards.map((_, j) => `<span class="${j === i ? 'on' : j <= progress[id].max ? 'seen' : ''}"></span>`).join('')}</div>
        <p class="eyebrow">${esc(meta.title)} · card ${i + 1} of ${cards.length} · ${mins} min read</p>
        <h1>${esc(card.title)}</h1>
        ${ev ? `<p class="evidence-line"><span class="badge ${ev.rating}">${RATING_LABEL[ev.rating]}</span> <span class="muted small">${esc(ev.note)}</span></p>` : ''}
        <div class="prose">${window.marked.parse(card.md)}</div>
        <div class="lesson-nav">
          ${i > 0 ? `<a class="btn ghost" href="#/learn/${id}/${i - 1}">← Previous</a>` : '<span></span>'}
          <a class="btn primary" href="${nextHref}">${esc(nextLabel)}</a>
        </div>
      </article>
    </div>`;
  const prose = $('.prose');
  sourcesFor(id, card.title).then(async (rows) => {
    if (!rows.length || $('.prose') !== prose) return;
    reviewMod ||= import('./review.js');
    const { loadReviews, badge } = await reviewMod;
    prose.insertAdjacentHTML('afterend', sourcesPanel(rows, await loadReviews(), badge));
  });
  rewriteLinks(prose);
  wrapTables(prose);
  addGlossary(prose);
  window.scrollTo(0, 0);
}

/* ---------- Evidence ---------- */
// Evidence rows that have a full dossier under Research → Contested questions.
const DOSSIER_FOR = [[/dairy|milk/i, 'dairy'], [/water after meals/i, 'water'], [/morning|walking after meals/i, 'walk_timing'], [/16:8/i, 'fasting_16_8'], [/earlier dinner|eating earlier/i, 'early_dinner']];
const dossierLink = (practice) => { const hit = DOSSIER_FOR.find(([re]) => re.test(practice)); return hit ? `<a class="link small" href="#/research/questions/${hit[1]}">Read the evidence dossier →</a>` : ''; };

async function viewEvidence(filter = 'all') {
  const items = await getEvidence();
  const counts = items.reduce((acc, x) => { acc[x.primary] = (acc[x.primary] || 0) + 1; return acc; }, {});
  const shown = filter === 'all' ? items : items.filter((x) => x.ratings.includes(filter));
  main.innerHTML = `
    <header class="page-head"><p class="eyebrow">Evidence</p><h1>What science says</h1>
      <p class="lead">Ayurveda’s lifestyle advice mostly matches modern evidence. Its herbs and mineral remedies need more care. Every practice gets an honest label.</p></header>
    <div class="filters" role="group" aria-label="Filter by evidence">
      <button class="chip ${filter === 'all' ? 'on' : ''}" data-f="all" aria-pressed="${filter === 'all'}">All · ${items.length}</button>
      ${['green', 'yellow', 'red', 'grey'].map((r) => `<button class="chip ${filter === r ? 'on' : ''}" data-f="${r}" aria-pressed="${filter === r}"><span class="dot ev-${r}"></span>${RATING_LABEL[r]}${counts[r] ? ` · ${counts[r]}` : ''}</button>`).join('')}
    </div>
    <div class="evidence-list">${shown.map((x) => `
      <article class="ev-card ev-${x.primary}">
        <div class="ev-head"><h2>${inline(x.practice)}</h2>
          <span class="ev-badges">${x.ratings.map((r) => `<span class="badge ${r}">${RATING_LABEL[r]}</span>`).join('')}</span></div>
        <p>${inline(x.what)}</p>
        ${dossierLink(x.practice)}
      </article>`).join('')}</div>
    <section class="card callout-card">
      <h2>Before taking any herb</h2>
      <ul class="plain">
        <li>About 1 in 5 Ayurvedic products tested in US studies contained lead, mercury or arsenic. Metal-based <em>rasa śāstra</em> remedies were worst.</li>
        <li>Turmeric supplements (not turmeric in cooking), ashwagandha and giloy have rare reports of liver injury.</li>
        <li>Several herbs interact with blood thinners, thyroid, diabetes and blood-pressure medicines. Tell your doctor.</li>
      </ul>
      <a class="link" href="#/learn/07-safety-and-evidence/2">Read the real risks →</a> · <a class="link" href="#/tools/herbs">Check herbs against your medicines →</a>
    </section>`;
  main.querySelectorAll('.chip[data-f]').forEach((b) => b.addEventListener('click', () => {
    viewEvidence(b.dataset.f).then(() => $(`.chip[data-f="${b.dataset.f}"]`)?.focus());
  }));
}

/* ---------- last-checked date (data/SOURCES.json via export_site.py) ---------- */
const PAGE_DATA = [
  [/^tools\/herbs/, 'data/herbs.json', 'Herb data'], [/^tools\/season/, 'data/cities.json', 'Climate data'],
  [/^tools\/meals/, 'data/foods.json', 'Food tables'], [/^tools\/experiments/, 'data/experiments.json', 'Experiment designs'],
  [/^research\/questions/, 'data/dossiers.json', 'Dossiers'], [/^research\/sources/, 'data/classical.json', 'Classical sources'],
  [/^research\/ai/, 'analysis/llm_bench/*', 'Benchmark'], [/^research\/youtube/, 'analysis/out/*', 'YouTube data'],
];
let checkedData;
async function showChecked(path) {
  const el = $('#checked');
  if (!el) return;
  checkedData ||= fetch('data/checked.json').then((r) => (r.ok ? r.json() : null), () => null);
  const c = await checkedData;
  if (!c) { el.textContent = ''; return; }
  const hit = PAGE_DATA.find(([re]) => re.test(path));
  const iso = (hit && c.datasets[hit[1]]) || c.site;
  const nice = new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  el.innerHTML = `${hit ? esc(hit[2]) : 'Data'} last checked against its sources on <time datetime="${iso}">${nice}</time>. <a href="../data/SOURCES.json">Sources and dates</a>`;
}

/* ---------- router ---------- */
const NAV = { '': 'today', quiz: 'quiz', result: 'quiz', learn: 'learn', evidence: 'evidence', tools: 'tools', research: 'research' };

async function route() {
  clearTimers();
  const [, page = '', a, b] = location.hash.split('/');
  document.querySelectorAll('[data-nav]').forEach((n) => {
    if (n.dataset.nav === NAV[page]) n.setAttribute('aria-current', 'page'); else n.removeAttribute('aria-current');
  });
  try {
    if (page === 'quiz') await viewQuiz();
    else if (page === 'result') viewResult();
    else if (page === 'learn' && a) await viewChapter(a, b);
    else if (page === 'learn') viewLearn();
    else if (page === 'evidence') await viewEvidence();
    else if (page === 'research') await (await import('./research.js')).viewResearch(main, a, b);
    else if (page === 'tools') await (await import('./tools.js')).viewTools(main, a, b);
    else await viewToday();
  } catch (err) {
    console.error(err);
    errorView(err);
  }
  main.focus({ preventScroll: true });
  // Name each view in the tab title, so screen-reader users and tab lists can tell pages apart.
  const h1 = main.querySelector('h1');
  document.title = h1 && page ? `${h1.textContent.trim()} · Ayurveda Daily` : 'Ayurveda Daily';
  showChecked([page, a, b].filter(Boolean).join('/'));
}

/* ---------- theme ---------- */
const themeBtn = $('#theme-toggle');
function applyTheme(t) {
  if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
  const dark = t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  themeBtn.textContent = dark ? '☀︎' : '☾';
}
applyTheme(store.get('theme', null));
themeBtn.addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme
    ? document.documentElement.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches;
  const next = dark ? 'light' : 'dark';
  store.set('theme', next);
  applyTheme(next);
});

window.addEventListener('hashchange', route);
document.addEventListener('keydown', (e) => {
  if (!location.hash.startsWith('#/learn/') || e.target.closest('input, select, textarea')) return;
  if (e.key === 'ArrowRight') $('.lesson-nav .btn.primary')?.click();
  if (e.key === 'ArrowLeft') $('.lesson-nav .btn.ghost')?.click();
});
route();
