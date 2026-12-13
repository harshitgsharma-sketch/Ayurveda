// Beyond Hindi YouTube: the scouted list of regional-language and English channels to study next.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LANG = { ml: 'Malayalam', ta: 'Tamil', kn: 'Kannada', mr: 'Marathi', bn: 'Bengali', gu: 'Gujarati', en: 'English', hi: 'Hindi', te: 'Telugu' };

export default function view(main, rows) {
  const groups = [...new Set(rows.map((r) => r.group))].sort();
  main.innerHTML = `
    <nav class="crumbs" aria-label="Breadcrumb"><a href="#/research">Research</a> <span aria-hidden="true">/</span> Beyond Hindi YouTube</nav>
    <header class="page-head"><p class="eyebrow">Scouting list · not yet studied</p><h1>Who to study next</h1>
      <p class="lead">The YouTube study covers 11 big Hindi and Telugu channels. These ${rows.length} channels in other languages, and the English “Western Ayurveda” and supplement channels, are the candidates for the next round. Each will be studied with the same method before any findings appear here.</p></header>
    ${groups.map((g) => `<section class="card"><h2>${esc(g.replace(/^\d+\s*/, ''))}</h2>
      <div class="table-wrap"><table class="data"><thead><tr><th>Channel</th><th>Language</th><th class="num">Subscribers</th><th>Focus</th><th>Sells products?</th></tr></thead><tbody>
      ${rows.filter((r) => r.group === g).map((r) => `<tr><td><a href="https://www.youtube.com/${esc(r.handle)}" target="_blank" rel="noopener">${esc(r.name)}</a></td><td>${esc(LANG[r.lang] || r.lang)}</td><td class="num">${esc(r.subs)}</td><td class="small">${esc(r.focus)}</td><td class="small">${esc(r.sells)}</td></tr>`).join('')}
      </tbody></table></div></section>`).join('')}
    <section class="card note"><p class="small">The question for the next round: do regional and English-language channels use less cure language than the Hindi ones, and do the supplement channels make different claims? Subscriber counts were noted in December 2026 and will change.</p></section>`;
}
