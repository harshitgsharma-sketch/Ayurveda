// Contested questions: one evidence dossier per question the channels disagree on.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TONE = { supported: 'green', 'partly supported': 'yellow', unsupported: 'red', harmful: 'red' };
const tone = (g) => TONE[g] || (/harm|unsupported/i.test(g) ? 'red' : /partly|mixed/i.test(g) ? 'yellow' : /support/i.test(g) ? 'green' : 'grey');
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'source'; } };
const link = (u) => (/^https:\/\//.test(u || '') ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(host(u))}</a>` : '');
const short = (q) => q.split(/[?.]/)[0] + (q.includes('?') ? '?' : '');

function list(main, d) {
  main.innerHTML = `
    <nav class="crumbs" aria-label="Breadcrumb"><a href="#/research">Research</a> <span aria-hidden="true">/</span> Contested questions</nav>
    <header class="page-head"><p class="eyebrow">${d.length} evidence dossiers</p><h1>Where the channels disagree</h1>
      <p class="lead">For each question: what each camp claims, what the classical texts actually say, what trials show, and what would change the verdict.</p></header>
    <div class="ev-list">${d.map((x) => `
      <a class="card ev-card ev-${tone(x.verdict_grade)} linkcard" href="#/research/questions/${x.id}">
        <div class="ev-head"><h2>${esc(short(x.question))}</h2><span class="pill ev-${tone(x.verdict_grade)}">${esc(x.verdict_grade)}</span></div>
        <p>${esc(x.practical.split(/(?<=\.)\s/)[0])}</p>
      </a>`).join('')}</div>
    <section class="card note"><p class="small">The questions were chosen <em>because</em> the channels disagree on them, so they say nothing about how often the channels are right in general. In 8 of the 9 questions where the classics take a position, the classical view sat closer to modern evidence than the YouTube version did. Full notes: <code>research/notes/dossiers.md</code>.</p></section>`;
}

function one(main, d, x) {
  main.innerHTML = `
    <nav class="crumbs" aria-label="Breadcrumb"><a href="#/research">Research</a> <span aria-hidden="true">/</span> <a href="#/research/questions">Contested questions</a></nav>
    <header class="page-head"><p class="eyebrow">Evidence dossier</p><h1>${esc(short(x.question))}</h1><p class="muted">${esc(x.question)}</p></header>
    <section class="card verdict ev-${tone(x.verdict_grade)}"><h2>Verdict: ${esc(x.verdict_grade)}</h2><p>${esc(x.verdict)}</p>
      <h3>What to do</h3><p>${esc(x.practical)}</p></section>
    <section class="card"><h2>The camps</h2>
      <ul class="plain">${x.camps.map((c) => `<li><strong>${esc(c.position)}</strong><br><span class="muted small">${esc((c.who || []).join(', '))}${(c.video_ids || []).length ? ' · ' + c.video_ids.map((v) => `<a href="https://www.youtube.com/watch?v=${esc(v)}" target="_blank" rel="noopener">video</a>`).join(', ') : ''}</span></li>`).join('')}</ul></section>
    <section class="card"><h2>What the classics say</h2><p>${esc(x.classical.view)}</p>
      <ul class="small muted">${(x.classical.loci || []).map((l) => `<li>${esc(l)}</li>`).join('')}</ul></section>
    <section class="card"><h2>What the studies show</h2>
      <div class="table-wrap"><table class="data"><thead><tr><th>Finding</th><th>Effect</th><th>Quality</th><th>Source</th></tr></thead><tbody>
      ${x.evidence.map((e) => `<tr><td class="small">${esc(e.finding)}</td><td class="small">${esc(e.effect)}</td><td class="small">${esc(e.quality)}</td><td class="small">${link(e.source_url)}</td></tr>`).join('')}
      </tbody></table></div></section>
    <section class="card note"><h2>What would change this verdict</h2><p class="small">${esc(x.change_mind)}</p></section>`;
}

export default function view(main, d) {
  const id = location.hash.split('/')[3];
  const x = d.find((y) => y.id === id);
  return x ? one(main, d, x) : list(main, d);
}
