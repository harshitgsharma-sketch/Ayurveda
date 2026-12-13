// Where the rules come from: each guide rule traced to a classical text, or flagged as modern.
import { hbars, bindTips } from './charts.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PROV = {
  classical: { label: 'Classical', tone: 'green', text: 'Stated in Charaka, Sushruta or Vagbhata.' },
  'classical-adapted': { label: 'Adapted', tone: 'yellow', text: 'Rooted in a classical rule, but changed or simplified.' },
  'modern-ayurveda': { label: 'Modern', tone: 'grey', text: 'From modern Ayurveda books, not the classics.' },
  'not-found': { label: 'Not found', tone: 'red', text: 'No classical source found, or the classics say otherwise.' },
};
const CH = { '01': 'Foundations', '02': 'Daily routine', '03': 'Food & digestion', '04': 'Seasons', '05': 'Mind & conduct', '06': 'Long-term' };

export default function view(main, rows) {
  const guide = rows.filter((r) => /^\d\d/.test(r.guide_chapter));
  let filter = 'all';
  const counts = Object.keys(PROV).map((k) => ({ label: PROV[k].label, value: guide.filter((r) => r.provenance === k).length }));
  const draw = () => {
    const shown = guide.filter((r) => filter === 'all' || r.provenance === filter);
    main.querySelector('#rules').innerHTML = shown.map((r) => {
      const P = PROV[r.provenance] || PROV['not-found'];
      return `<article class="rule">
        <header><span class="pill ev-${P.tone}">${P.label}</span> <span class="muted small">Ch. ${esc(r.guide_chapter)} · ${esc(CH[r.guide_chapter.slice(0, 2)] || '')}</span></header>
        <p><strong>${esc(r.guide_rule)}</strong></p>
        <p class="small">${esc(r.gist)}</p>
        <p class="muted small">${esc(r.source_text)}${r.locus ? `, ${esc(r.locus)}` : ''}${/^https:\/\//.test(r.url || '') ? ` · <a href="${esc(r.url)}" target="_blank" rel="noopener">read</a>` : ''} · confidence ${esc(r.confidence)}</p>
        ${r.sanskrit ? `<p class="sanskrit small">${esc(r.sanskrit)}</p>` : ''}
        ${r.notes ? `<details class="small"><summary>Notes</summary><p>${esc(r.notes)}</p></details>` : ''}
      </article>`;
    }).join('');
    main.querySelectorAll('.seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === filter)));
  };
  main.innerHTML = `
    <nav class="crumbs" aria-label="Breadcrumb"><a href="#/research">Research</a> <span aria-hidden="true">/</span> Where the rules come from</nav>
    <header class="page-head"><p class="eyebrow">${guide.length} rules traced</p><h1>Is it really in the classics?</h1>
      <p class="lead">Every rule in chapters 1–6, checked against Charaka Saṃhitā, Suśruta Saṃhitā and Aṣṭāṅga Hṛdaya. Most of the guide is classical; a few well-known rules are modern additions.</p></header>
    <section class="card"><h2>Where the guide’s rules come from</h2>
      ${hbars({ data: counts, caption: 'Rules by source', fmt: (v) => `${v} rules`, max: guide.length })}
    </section>
    <section class="card"><h2>Things the guide gets wrong about its sources</h2>
      <ul class="small">
        <li>The <strong>dosha clock</strong> (6–10 am Kapha and so on) isn’t classical. Aṣṭāṅga Hṛdaya Sū 1.8 divides the day into beginning, middle and end with no clock hours. The fixed 4-hour blocks first appear in 1990s books and a 1993 patent.</li>
        <li><strong>“Water after meals is poison”</strong> has no classical basis. Suśruta makes an after-meal drink standard.</li>
        <li>The <strong>home kitchari cleanse</strong> is a modern Western practice. Classical kṛsarā is a heavy, Kapha-raising dish.</li>
        <li>§2.3 credits the oil-massage benefits to Charaka; they are in Aṣṭāṅga Hṛdaya Sū 2.8. §5.7 says Ācāra Rasāyana works “even without herbs”, but Charaka says it makes herbal rasāyana work fully.</li>
        <li>Charaka says to <strong>avoid exercise in summer and the rains</strong>; the guide says light or moderate.</li>
        <li>Trāṭaka, CCF tea, golden milk and the Ojas–Tejas–Prāṇa triad aren’t from the Ayurvedic classics.</li>
        <li>The classics <em>forbid</em> sun gazing (Aṣṭāṅga Hṛdaya Sū 2.39), which some channels promote.</li>
      </ul></section>
    <section class="card">
      <div class="seg" role="group" aria-label="Filter rules">${[['all', 'All'], ...Object.entries(PROV).map(([k, v]) => [k, v.label])].map(([k, l]) => `<button class="chip" data-f="${k}">${l}</button>`).join('')}</div>
      <div id="rules" class="rules"></div>
    </section>
    <p class="muted small">Sources opened: carakasamhitaonline.com, Vidyanath’s Aṣṭāṅga Hṛdaya and Bhishagratna’s Suśruta translations (archive.org). Aṣṭāṅga Hṛdaya verse numbers are approximate and most Sanskrit wasn’t checked word by word. Full notes: <code>research/notes/classical.md</code>.</p>`;
  main.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => { filter = b.dataset.f; draw(); }));
  draw();
  bindTips(main);
}
