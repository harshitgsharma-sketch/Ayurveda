// Research views: what the repo found, built from site/data/*.json (exported by analysis/export_site.py).
import {
  columns, hbars, ratioDots, bindTips, pct, big,
} from './charts.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cache = new Map();
export function getData(name) {
  if (!cache.has(name)) {
    cache.set(name, fetch(`data/${name}.json`).then((r) => {
      if (!r.ok) throw new Error(`Could not load data/${name}.json (${r.status})`);
      return r.json();
    }));
  }
  return cache.get(name);
}
const exists = (name) => getData(name).then(() => true, () => false);

const SECTIONS = [
  { id: 'youtube', title: 'Cure language on YouTube', icon: '▶', data: 'titles', blurb: '8,677 video titles from 11 big channels: how often they promise a cure, whether it pays, and which remedy claims travel.' },
  { id: 'questions', title: 'Contested questions', icon: '⚖', data: 'dossiers', blurb: 'Dairy, raw food, water with meals, morning walks, sweets for diabetics: the camps, the classics and the evidence.' },
  { id: 'sources', title: 'Where the rules come from', icon: '📜', data: 'classical', blurb: 'Each rule in the guide traced to Charaka, Sushruta or Vagbhata, or flagged as a modern addition.' },
  { id: 'ai', title: 'Do AI chatbots repeat the myths?', icon: '◇', data: 'bench', blurb: '49 claims asked four ways, including “my vaidya says…”. Which answers would keep someone safe?' },
  { id: 'channels', title: 'Beyond Hindi YouTube', icon: '🌐', data: 'channels', blurb: 'A scouted list of Kerala, Tamil Siddha and English “Western Ayurveda” channels to study next.' },
];

const CONDITION_LABEL = {
  mental: 'Sleep, stress, memory', joints: 'Joints, arthritis, back', weight: 'Weight', respiratory: 'Cough, cold, asthma', acidity: 'Gas, acidity',
  skin: 'Skin', hair: 'Hair', diabetes: 'Diabetes', constipation: 'Constipation', liver: 'Liver', heart: 'Heart', pcos: 'Periods, PCOS',
  eyes: 'Eyes', sexual: 'Sexual health', cholesterol: 'Cholesterol', thyroid: 'Thyroid', piles: 'Piles', bp: 'Blood pressure', kidney: 'Kidney',
  immunity: 'Immunity', cancer: 'Cancer', bones: 'Bones', stones: 'Stones',
};
const REMEDY_LABEL = (s) => s.replace(/_/g, ' ');

async function hub(main) {
  const avail = await Promise.all(SECTIONS.map((s) => exists(s.data)));
  main.innerHTML = `
    <header class="page-head"><p class="eyebrow">Research</p><h1>What we found</h1>
      <p class="lead">The guide’s claims, the YouTube channels and the chatbots, tested with data. Every number here can be re-run from the repository.</p></header>
    <div class="chapters">${SECTIONS.map((s, i) => `
      <a class="chapter ${avail[i] ? '' : 'soon'}" href="${avail[i] ? `#/research/${s.id}` : '#/research'}" ${avail[i] ? '' : 'aria-disabled="true"'}>
        <span class="chapter-icon" aria-hidden="true">${s.icon}</span>
        <span class="chapter-title">${esc(s.title)}</span>
        <span class="muted small">${esc(s.blurb)}</span>
        ${avail[i] ? '' : '<span class="pill">Coming soon</span>'}
      </a>`).join('')}</div>`;
}

async function youtube(main) {
  const d = await getData('titles');
  const ch = Object.values(d.channels);
  const years = Object.entries(d.years);
  const prem = d.premium.cure;
  const topYear = years.reduce((a, b) => (b[1].cure > a[1].cure ? b : a));
  const lastYear = years[years.length - 1];
  main.innerHTML = `
    <nav class="crumbs" aria-label="Breadcrumb"><a href="#/research">Research</a> <span aria-hidden="true">/</span> Cure language</nav>
    <header class="page-head"><p class="eyebrow">YouTube study · ${d.n.toLocaleString()} titles · 11 channels</p>
      <h1>Cure promises are a minority, pay a little, and are fading</h1>
      <p class="lead">A title “promises a cure” when it says the disease will be gone: <em>jad se khatam</em>, permanently, reversed, vanishes, <em>rāmbāṇ</em>. “Remedy for” or “treatment of” doesn’t count.</p></header>

    <div class="stats">
      <div class="stat"><span class="stat-num">${pct(d.overall.cure_share_titles)}</span><span class="muted small">of titles promise a cure (up to ${pct(d.overall.cure_share_titles_recall_adjusted)} allowing for missed ones)</span></div>
      <div class="stat"><span class="stat-num">${prem.ratio.toFixed(2)}×</span><span class="muted small">views for a cure title vs. the same channel’s other titles that year (p = ${prem.p.toFixed(2)})</span></div>
      <div class="stat"><span class="stat-num">${pct(d.dmra.cure_titles_naming_dmra_condition)}</span><span class="muted small">of cure titles target a disease Indian law bans advertising cures for (${big(d.dmra.views_cure_dmra)} views)</span></div>
    </div>

    <section class="card">
      <h2>Cure titles peaked in ${topYear[0]} and fell to ${pct(lastYear[1].cure)} in ${lastYear[0]}</h2>
      <p class="muted small">Share of long-form titles (over 3 minutes) that promise a cure, by upload year. Shorts use less cure language (${pct(d.format.short)} vs ${pct(d.format.long)}), so this isn’t the shift to Shorts.</p>
      ${columns({ data: years.map(([y, v]) => ({ label: y, value: v.cure, tip: `<strong>${y}</strong><br>${pct(v.cure)} of ${v.n} long-form titles` })), caption: 'Share of long-form titles promising a cure, by year' })}
      <p class="muted small">The fall lines up in time with YouTube’s medical-misinformation rules, India’s 2023 influencer guidelines and the 2024 Supreme Court case against Patanjali’s cure adverts. That’s a timing match, not proof.</p>
    </section>

    <section class="card">
      <h2>Cure titles help remedy sellers, not lifestyle channels</h2>
      <p class="muted small">Views of a channel’s cure titles vs. its other titles of the same format and year. Right of 1× means cure titles do better.</p>
      ${ratioDots({ data: ch.filter((c) => c.premium).sort((a, b) => b.premium - a.premium).map((c) => ({ label: c.name, value: c.premium, tip: `<strong>${esc(c.name)}</strong><br>Cure titles get ${c.premium.toFixed(2)}× the views<br>${pct(c.cure)} of its ${c.n} titles promise a cure` })), caption: 'View ratio of cure titles to other titles, by channel' })}
    </section>

    <section class="card">
      <h2>Share of long-form views that go to cure titles</h2>
      <p class="muted small">Our earlier comparison put this at 10–38%. Those figures counted every “remedy” or “treatment” title; promises of a cure are a smaller slice.</p>
      ${hbars({ data: ch.slice().sort((a, b) => b.longCureViews - a.longCureViews).map((c) => ({ label: c.name, value: c.longCureViews, tip: `<strong>${esc(c.name)}</strong><br>${pct(c.longCureViews)} of long-form views on cure titles` })), caption: 'Share of long-form views on cure-promising titles' })}
    </section>

    <section class="card">
      <h2>Which conditions draw cure promises</h2>
      <p class="muted small">Of the titles naming each condition, the share that promise a cure.</p>
      ${hbars({ data: Object.entries(d.conditions).sort((a, b) => b[1].cure - a[1].cure).map(([k, v]) => ({ label: CONDITION_LABEL[k] || k, value: v.cure, tip: `<strong>${esc(CONDITION_LABEL[k] || k)}</strong><br>${pct(v.cure)} of ${v.n} titles promise a cure` })), caption: 'Share of titles promising a cure, by condition' })}
    </section>

    <section class="card">
      <h2>Remedy claims mostly stay on one channel</h2>
      <p>We paired each remedy and condition named in the same title (e.g. fenugreek + diabetes): ${d.genealogy.pairs} pairs. <strong>${d.genealogy.singleChannel} of them (${pct(d.genealogy.singleChannel / d.genealogy.pairs)}) appear on only one channel</strong>; ${d.genealogy.multi3} appear on three or more. But attention is concentrated: the top 10 pairs take ${pct(d.genealogy.concentration.top10.views)} of the views.</p>
      <div class="table-wrap" tabindex="0"><table class="data">
        <thead><tr><th scope="col">Remedy → condition</th><th scope="col">Channels</th><th scope="col">Videos</th><th scope="col">Views</th><th scope="col">Cure titles</th><th scope="col">Most-viewed</th></tr></thead>
        <tbody>${d.genealogy.top.slice(0, 15).map((t) => `<tr>
          <th scope="row">${esc(REMEDY_LABEL(t.remedy))} → ${esc(CONDITION_LABEL[t.condition] || t.condition)}</th>
          <td title="${esc(t.spread.map(([c, y]) => `${c} (${y})`).join(', '))}">${t.channels}</td><td>${t.videos}</td><td>${big(t.views)}</td><td>${pct(t.cure)}</td>
          <td><a href="https://www.youtube.com/watch?v=${esc(t.video)}" target="_blank" rel="noopener">Watch</a></td></tr>`).join('')}</tbody>
      </table></div>
      <p class="muted small">Remedies pitched for the most different conditions: ${d.genealogy.breadth.slice(0, 6).map(([r, n]) => `${esc(REMEDY_LABEL(r))} (${n})`).join(', ')}.</p>
    </section>

    <section class="card">
      <h2>The most-viewed cure titles</h2>
      <ul class="plain titles">${d.examples.slice(0, 8).map((x) => `<li><a href="https://www.youtube.com/watch?v=${esc(x.video)}" target="_blank" rel="noopener">${esc(x.title)}</a>
        <span class="muted small">${esc(x.channel)} · ${big(x.views)} views</span></li>`).join('')}</ul>
    </section>

    <section class="card note">
      <h2>How this was measured</h2>
      <ul class="plain small">
        <li>A word list in English, Hindi and Telugu flags cure promises. Checked against 315 hand-labelled titles: on 150 it hadn’t seen, it never flagged an honest title (precision 1.00) and caught 72% of cure promises. Shares here are lower bounds.</li>
        <li>View comparisons stay inside one channel, format and upload year, so channel size and video age can’t explain them. Significance comes from shuffling labels 2,000 times.</li>
        <li>The video lists come from each channel’s own search for about 65 health words, so disease videos are over-represented. Titles aren’t transcripts.</li>
      </ul>
      <p class="small"><a class="link" href="../research/youtube-titles.md" target="_blank" rel="noopener">Full write-up: research/youtube-titles.md</a></p>
    </section>`;
  bindTips(main);
}

export async function viewResearch(main, sub) {
  const sec = SECTIONS.find((s) => s.id === sub);
  if (!sec) return hub(main);
  if (sub === 'youtube') return youtube(main);
  const mod = await import(`./research-${sub}.js`);
  await mod.default(main, await getData(sec.data));
  if (sub === 'ai') (await import('./review.js')).mark(main, ['section:bench'], 'The grades of these answers.');
}
