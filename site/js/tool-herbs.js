// Herb safety checker: pick medicines and conditions, see which herbs clash, and read each herb's monograph.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'ayur:herbs:profile';
const SEV = { major: 3, moderate: 2, minor: 1 };
const SEV_LABEL = { major: 'Avoid', moderate: 'Use with care', minor: 'Tell your doctor' };
const SEV_TONE = { major: 'red', moderate: 'yellow', minor: 'grey' };
const GRADE = { green: 'Good evidence', yellow: 'Some evidence', red: 'No good evidence' };

const links = (src) => String(src || '').split(/\s*;\s*/).filter((u) => /^https:\/\//.test(u))
  .map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(new URL(u).hostname.replace(/^www\./, ''))}</a>`).join(' · ');

const loadProfile = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { drugs: [], conds: [] }; } catch { return { drugs: [], conds: [] }; } };
const saveProfile = (p) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* private mode */ } };

let DATA;
const data = async () => (DATA ||= await fetch('data/herbs.json').then((r) => r.json()));

// For one herb and a profile: the worst clash and every matching reason.
function check(herb, prof, d) {
  const hits = [];
  herb.interactions.filter((i) => prof.drugs.includes(i.class)).forEach((i) => {
    hits.push({ sev: i.severity, kind: 'drug', label: d.drug_classes.find((c) => c.id === i.class)?.label, text: i.mechanism, culinary: i.culinary_ok, source: i.source });
  });
  herb.avoid.filter((a) => prof.conds.includes(a)).forEach((a) => {
    hits.push({ sev: 'major', kind: 'cond', label: d.conditions.find((c) => c.id === a)?.label, text: 'Don’t take it as a medicine or supplement (powders, capsules, kadhas). Ordinary cooking amounts are a separate question.' });
  });
  hits.sort((a, b) => SEV[b.sev] - SEV[a.sev]);
  return { herb, hits, worst: hits[0]?.sev };
}

function chips(list, selected, name) {
  return list.map((c) => `<label class="chip"><input type="checkbox" name="${name}" value="${esc(c.id)}" ${selected.includes(c.id) ? 'checked' : ''}><span>${esc(c.label)}</span></label>`).join('');
}

// Metal-based (rasa shastra) products: published lab studies and India's pharmacovigilance totals.
function metalsCard(d) {
  const st = d.heavy_metal_studies || [];
  if (!st.length) return '';
  return `<section class="card callout-card"><h2>Metal-based medicines (rasa śāstra, bhasmas)</h2>
    <p class="small">Some Ayurvedic medicines contain mercury, lead or arsenic on purpose. Lab studies keep finding toxic levels, and poisonings keep being reported. Don’t take a bhasma or “ras” product without a blood test plan and a doctor who knows you take it, and never in pregnancy or for children.</p>
    <details><summary class="small"><strong>${st.length} published studies</strong></summary>
      <ul class="plain">${st.map((x) => `<li class="small"><strong>${esc(x.setting)}.</strong> ${esc(x.finding)} <span class="muted">${esc(x.citation)} · ${links(x.source)}</span></li>`).join('')}</ul></details>
    ${(d.pharmacovigilance || []).length ? `<details><summary class="small"><strong>India’s Ayush pharmacovigilance reports</strong></summary>
      <ul class="plain">${d.pharmacovigilance.map((x) => `<li class="small">${esc(x.date)}: ${esc(x.finding)} <span class="muted">${links(x.source)}</span></li>`).join('')}</ul>
      <p class="muted small">${esc(d.pharmacovigilance_note || '')}</p></details>` : ''}
  </section>`;
}

function checker(main, d) {
  const prof = loadProfile();
  const results = d.herbs.map((h) => check(h, prof, d));
  const none = !prof.drugs.length && !prof.conds.length;
  const groups = ['major', 'moderate', 'minor'].map((s) => ({ s, items: results.filter((r) => r.worst === s) }));
  const clear = results.filter((r) => !r.worst);
  main.innerHTML = `
    <nav class="crumbs" aria-label="Breadcrumb"><a href="#/tools">Tools</a> <span aria-hidden="true">/</span> Herb safety checker</nav>
    <header class="page-head"><p class="eyebrow">${d.herbs.length} herbs and products · ${d.drug_classes.length} kinds of medicine</p><h1>Is this herb safe with my medicines?</h1>
      <p class="lead">Tick what you take and what applies to you. Your choices stay on this device.</p></header>
    <section class="card">
      <h2>Medicines you take</h2>
      <p class="muted small">Each group lists common Indian brand names. Hover or tap a group to see them.</p>
      <div class="chips">${d.drug_classes.map((c) => `<label class="chip" title="${esc(c.examples.join(', '))}"><input type="checkbox" name="drug" value="${esc(c.id)}" ${prof.drugs.includes(c.id) ? 'checked' : ''}><span>${esc(c.label)}</span></label>`).join('')}</div>
      <h2>About you</h2>
      <div class="chips">${chips(d.conditions, prof.conds, 'cond')}</div>
      ${none ? '' : '<div class="actions"><button class="btn ghost" id="clear">Clear my choices</button></div>'}
    </section>
    ${none ? `<section class="card note"><p>Choose at least one medicine or condition to check the herbs against it. Or browse the herbs below.</p></section>` : `
    ${groups.filter((g) => g.items.length).map((g) => `
      <section class="card verdict ev-${SEV_TONE[g.s]}">
        <h2>${SEV_LABEL[g.s]} <span class="muted small">(${g.items.length})</span></h2>
        <ul class="hits">${g.items.map((r) => `<li><a href="#/tools/herbs/${r.herb.id}"><strong>${esc(r.herb.short)}</strong></a>
          <ul>${r.hits.map((x) => `<li class="small"><span class="pill">${esc(x.label)}</span> ${esc(x.text)}${x.culinary && !/^n\/a/i.test(x.culinary) ? ` <em class="muted">In cooking: ${esc(x.culinary)}</em>` : ''}</li>`).join('')}</ul></li>`).join('')}</ul>
      </section>`).join('')}
    <section class="card"><h2>No interaction found <span class="muted small">(${clear.length})</span></h2>
      <p class="muted small">No interaction is recorded for what you ticked. That isn’t proof of safety: most herbs have never been tested with most medicines.</p>
      <p class="small">${clear.map((r) => `<a href="#/tools/herbs/${r.herb.id}">${esc(r.herb.short)}</a>`).join(' · ')}</p></section>`}
    ${none ? `<section class="card"><h2>All herbs</h2><p class="small">${d.herbs.map((h) => `<a href="#/tools/herbs/${h.id}">${esc(h.short)}</a>`).join(' · ')}</p></section>` : ''}
    ${metalsCard(d)}
    <p class="muted small">Built from LiverTox, NIH ODS, MSKCC About Herbs and PubMed (December 2026). Liver ratings last checked against LiverTox itself on ${esc(d.meta.livertox_checked || 'an earlier date')}. It covers interactions that have been reported, not every one that could happen. Never stop or change a prescribed medicine because of this page; show it to your doctor or pharmacist instead.</p>`;
  main.querySelectorAll('input[type=checkbox]').forEach((cb) => cb.addEventListener('change', () => {
    const p = { drugs: [...main.querySelectorAll('input[name=drug]:checked')].map((x) => x.value), conds: [...main.querySelectorAll('input[name=cond]:checked')].map((x) => x.value) };
    saveProfile(p);
    const y = window.scrollY; checker(main, d); window.scrollTo(0, y);
    main.querySelector(`input[name=${cb.name}][value="${cb.value}"]`)?.focus();
  }));
  main.querySelector('#clear')?.addEventListener('click', () => { saveProfile({ drugs: [], conds: [] }); checker(main, d); });
}

function monograph(main, d, h) {
  const prof = loadProfile();
  const mine = check(h, prof, d);
  const ph = h.pharmacology || {};
  const lt = h.livertox || {};
  main.innerHTML = `
    <nav class="crumbs" aria-label="Breadcrumb"><a href="#/tools">Tools</a> <span aria-hidden="true">/</span> <a href="#/tools/herbs">Herb safety checker</a> <span aria-hidden="true">/</span> ${esc(h.short)}</nav>
    <header class="page-head"><p class="eyebrow">${esc(h.names.sanskrit)} · ${esc(h.names.hindi)}</p><h1>${esc(h.names.english)}</h1>
      <p class="muted"><em>${esc(h.names.latin)}</em></p></header>
    ${mine.hits.length ? `<section class="card verdict ev-${SEV_TONE[mine.worst]}"><h2>For you: ${SEV_LABEL[mine.worst].toLowerCase()}</h2>
      <ul>${mine.hits.map((x) => `<li class="small"><span class="pill">${esc(x.label)}</span> ${esc(x.text)}</li>`).join('')}</ul></section>` : ''}
    <section class="card"><h2>What the evidence says</h2>
      ${h.evidence.map((e) => `<div class="ev-row"><span class="pill ev-${e.grade}">${GRADE[e.grade] || esc(e.grade)}</span> <strong>${esc(e.indication)}</strong>
        <p class="small">${esc(e.summary)}</p><p class="muted small">${links(e.source)}</p></div>`).join('')}
    </section>
    <div class="grid two">
      <section class="card"><h2>Safety</h2>
        ${h.avoid.length ? `<p class="small"><strong>Avoid if:</strong> ${h.avoid.map((a) => esc(d.conditions.find((c) => c.id === a)?.label || a)).join('; ')}</p>` : ''}
        <p class="small">${esc(h.cautions)}</p>
        ${lt.category ? `<p class="small"><strong>Liver-injury rating (LiverTox): ${esc(lt.category)}</strong>. ${esc(lt.notes || '')}</p>` : ''}
        ${lt.checked ? `<p class="muted small">Checked against LiverTox on ${esc(lt.checked.date)}${lt.checked.monographs?.length ? ` (${esc(lt.checked.monographs.join('; '))})` : ' (no monograph)'}. ${links(lt.source)}</p>` : ''}
        ${h.heavy_metals ? `<p class="small"><strong>Heavy metals (${esc(h.heavy_metals.risk)} risk):</strong> ${esc(h.heavy_metals.summary)} ${h.heavy_metals.studies.map((x) => links(x.source)).join(' · ')}</p>` : ''}
        ${h.quality_note ? `<p class="small"><strong>Buying:</strong> ${esc(h.quality_note)}</p>` : ''}
        ${h.dose_note ? `<p class="small muted"><strong>Amounts used in studies:</strong> ${esc(h.dose_note)}</p>` : ''}
      </section>
      <section class="card"><h2>In Ayurveda</h2>
        <p class="small">${esc(h.uses_traditional)}</p>
        <dl class="kvs small">${['rasa', 'guna', 'virya', 'vipaka', 'dosha'].filter((k) => ph[k]).map((k) => `<div class="kv"><dt>${k === 'dosha' ? 'Doshas' : k}</dt><dd>${esc(ph[k])}</dd></div>`).join('')}</dl>
        ${ph.source ? `<p class="muted small">From ${esc(ph.source)}.</p>` : ''}
      </section>
    </div>
    ${h.interactions.length ? `<section class="card"><h2>Medicine interactions</h2>
      <div class="table-wrap"><table class="data"><thead><tr><th>Medicine</th><th>How serious</th><th>What happens</th></tr></thead><tbody>
      ${h.interactions.slice().sort((a, b) => SEV[b.severity] - SEV[a.severity]).map((i) => `<tr><td>${esc(d.drug_classes.find((c) => c.id === i.class)?.label)}</td><td><span class="pill ev-${SEV_TONE[i.severity]}">${SEV_LABEL[i.severity]}</span></td><td class="small">${esc(i.mechanism)}${i.culinary_ok && !/^n\/a/i.test(i.culinary_ok) ? `<br><em class="muted">In cooking: ${esc(i.culinary_ok)}</em>` : ''}</td></tr>`).join('')}
      </tbody></table></div></section>` : ''}
    <p class="muted small">Educational, not medical advice. Ayurvedic properties are as commonly cited from the Ayurvedic Pharmacopoeia of India and the Bhavaprakasha Nighantu; check them against the source before relying on them.</p>`;
}

export default async function view(main, id) {
  const d = await data();
  const h = d.herbs.find((x) => x.id === id);
  if (h) monograph(main, d, h); else checker(main, d);
  const { mark } = await import('./review.js');
  mark(main, h ? [`herb:${h.id}`, 'section:herbs'] : ['section:herbs'], h ? 'This monograph.' : 'The herb monographs.');
}
