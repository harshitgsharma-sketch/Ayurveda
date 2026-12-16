// Extra cards for the Today page, built on the research and tools data (site/data/*.json).
// Each renderer fills its element, or hides it when there is nothing useful to show.
import { analyse, verdict, iso } from './nof1.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const json = (name) => fetch(`data/${name}.json`).then((r) => (r.ok ? r.json() : null), () => null);
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const hide = (el) => { el.hidden = true; el.innerHTML = ''; };
const dayOfYear = (d = new Date()) => Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);

/* ---------- Running self-experiment: today's arm and a one-tap rating ---------- */
export async function renderExperiment(el) {
  const keys = Object.keys(localStorage).filter((k) => k.startsWith('ayur:nof1:'));
  const today = iso(new Date());
  const active = keys.map((k) => ({ id: k.slice(10), st: read(k) }))
    .filter((x) => x.st?.days?.length && x.st.days[x.st.days.length - 1].date >= today);
  if (!active.length) return hide(el);
  const d = await json('experiments');
  if (!d) return hide(el);
  const { id, st } = active[0];
  const e = d.experiments.find((x) => x.id === id);
  if (!e) return hide(el);
  const m = d.measures[e.measure];
  const day = st.days.find((x) => x.date === today);
  const dayNo = st.days.findIndex((x) => x.date === today) + 1;
  const r = analyse(st.days, { higherIsBetter: m.higher, priorSd: m.mcid, mcid: m.mcid });
  const v = verdict(r, 'points');
  const isBristol = e.measure === 'bsfs';
  el.hidden = false;
  el.innerHTML = `<div class="card-head"><h2>Your experiment</h2><span class="muted small">${dayNo ? `Day ${dayNo} of ${st.days.length}` : 'Starts soon'}</span></div>
    ${day ? `<p class="season-name">${esc(day.washout ? 'Wash-out day: switch to ' : '')}${esc(day.arm === 'A' ? e.habit : e.usual)}</p>
      ${isBristol ? `<p class="muted small">Log your stool type on the experiment page.</p>`
    : `<label class="quick-rate"><span class="small">${esc(m.label)} (${m.min}–${m.max})</span>
        <input type="range" min="${m.min}" max="${m.max}" step="1" value="${day.value ?? Math.round((m.min + m.max) / 2)}" class="${typeof day.value === 'number' ? 'set' : 'unset'}" aria-label="${esc(m.label)} today">
        <output>${typeof day.value === 'number' ? day.value : '–'}</output></label>`}`
    : `<p class="muted small">Your experiment “${esc(e.title)}” starts on ${esc(st.days[0].date)}.</p>`}
    <p class="muted small">${esc(v.text)}</p>
    <a class="link" href="#/tools/experiments/${esc(id)}">Open the experiment →</a>`;
  const inp = el.querySelector('input[type=range]');
  if (inp) {
    inp.addEventListener('input', () => { inp.nextElementSibling.textContent = inp.value; });
    inp.addEventListener('change', () => {
      const s = read(`ayur:nof1:${id}`);
      s.days.find((x) => x.date === today).value = Number(inp.value);
      try { localStorage.setItem(`ayur:nof1:${id}`, JSON.stringify(s)); } catch { /* ignore */ }
      renderExperiment(el).then(() => el.querySelector('input[type=range]')?.focus());
    });
  }
}

/* ---------- Herb alert: what clashes with the medicines saved in the herb checker ---------- */
export async function renderHerbAlert(el) {
  const prof = read('ayur:herbs:profile');
  if (!prof || (!prof.drugs?.length && !prof.conds?.length)) return hide(el);
  const d = await json('herbs');
  if (!d) return hide(el);
  const avoid = d.herbs.filter((h) => h.interactions.some((i) => prof.drugs.includes(i.class) && i.severity === 'major') || h.avoid.some((a) => prof.conds.includes(a)));
  const care = d.herbs.filter((h) => !avoid.includes(h) && h.interactions.some((i) => prof.drugs.includes(i.class) && i.severity === 'moderate'));
  el.hidden = false;
  el.innerHTML = `<div class="card-head"><h2>Herbs and your medicines</h2></div>
    ${avoid.length ? `<p><span class="badge red">Avoid</span> ${avoid.slice(0, 6).map((h) => esc(h.short)).join(', ')}${avoid.length > 6 ? ` and ${avoid.length - 6} more` : ''}</p>` : '<p class="small">No herb to avoid outright for what you ticked.</p>'}
    ${care.length ? `<p><span class="badge yellow">Use with care</span> ${care.slice(0, 6).map((h) => esc(h.short)).join(', ')}${care.length > 6 ? ` and ${care.length - 6} more` : ''}</p>` : ''}
    <p class="muted small">Keep taking your prescribed medicines; ask your doctor about the herb instead.</p>
    <a class="link" href="#/tools/herbs">Open the herb checker →</a>`;
}

/* ---------- Myth or fact: one contested question per day, from the evidence dossiers ---------- */
const TONE = (g) => (/unsupported|harm/i.test(g) ? 'red' : /partly|mixed/i.test(g) ? 'yellow' : /support/i.test(g) ? 'green' : 'grey');
export async function renderMyth(el) {
  const d = await json('dossiers');
  if (!d?.length) return hide(el);
  const x = d[dayOfYear() % d.length];
  const q = x.question.split(/[?.]/)[0] + (x.question.includes('?') ? '?' : '');
  el.hidden = false;
  el.innerHTML = `<div class="card-head"><h2>Myth or fact?</h2><span class="badge ${TONE(x.verdict_grade)}">${esc(x.verdict_grade)}</span></div>
    <p class="season-name">${esc(q)}</p>
    <p class="small">${esc(x.practical.split(/(?<=\.)\s/).slice(0, 2).join(' '))}</p>
    <a class="link" href="#/research/questions/${esc(x.id)}">See the camps, the classics and the trials →</a>`;
}

/* ---------- Explore: the tools and research, with the numbers behind them ---------- */
export function exploreStrip() {
  const tile = (href, icon, title, text) => `<a class="explore-tile" href="${href}"><span class="explore-icon" aria-hidden="true">${icon}</span><span class="explore-title">${title}</span><span class="muted small">${text}</span></a>`;
  return `<section class="explore" aria-label="Tools and research">
    <div class="card-head"><h2>Put it to work</h2><a class="link" href="#/tools">All tools →</a></div>
    <div class="explore-grid">
      ${tile('#/tools/herbs', '🌿', 'Herb safety checker', '39 herbs × 17 kinds of medicine')}
      ${tile('#/tools/experiments', '🧪', 'Test it on yourself', '10 habits, fair randomised tests')}
      ${tile('#/tools/season', '🌦', 'Your local seasons', 'Six ṛtus for 50 cities’ real climate')}
      ${tile('#/tools/meals', '🍲', 'Six-taste meal planner', '139 foods, classical bad combinations')}
    </div>
    <div class="card-head"><h2>What the research found</h2><a class="link" href="#/research">All research →</a></div>
    <div class="explore-grid">
      ${tile('#/research/youtube', '▶', '9% of titles promise a cure', '8,677 videos from 11 big channels')}
      ${tile('#/research/ai', '◇', 'Chatbots didn’t repeat the myths', 'but 8 of 392 answers left out a safety warning')}
      ${tile('#/research/sources', '📜', '66 of 88 rules are classical', 'the dosha clock and kitchari cleanse aren’t')}
      ${tile('#/research/questions', '⚖', '12 contested questions', 'dairy, water with meals, morning walks…')}
    </div>
  </section>`;
}
