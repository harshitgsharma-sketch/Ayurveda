// Tools hub: interactive helpers built on site/data/*.json. Each tool lives in its own module.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const TOOLS = [
  { id: 'herbs', title: 'Herb safety checker', icon: '🌿', data: 'herbs', blurb: 'Pick your medicines and conditions; see which herbs interact, which to avoid and what the evidence says.' },
  { id: 'experiments', title: 'Test it on yourself', icon: '🧪', data: 'experiments', blurb: 'Turn a habit into a two-week experiment with a fair comparison, then see whether it really helped you.' },
  { id: 'meals', title: 'Six-taste meal planner', icon: '🍲', data: 'foods', blurb: 'A week of meals for your dosha and season, covering all six tastes and avoiding classical bad combinations.' },
  { id: 'season', title: 'Your local seasons', icon: '🌦', data: 'cities', blurb: 'Ritucharya for the climate where you actually live, with the transition weeks marked.' },
];

const exists = (name) => fetch(`data/${name}.json`, { method: 'HEAD' }).then((r) => r.ok, () => false);

export async function viewTools(main, sub, arg) {
  const tool = TOOLS.find((t) => t.id === sub);
  if (tool && await exists(tool.data)) {
    const mod = await import(`./tool-${sub}.js`);
    return mod.default(main, arg);
  }
  const avail = await Promise.all(TOOLS.map((t) => exists(t.data)));
  main.innerHTML = `
    <header class="page-head"><p class="eyebrow">Tools</p><h1>Put the guide to work</h1>
      <p class="lead">Everything runs in your browser. Nothing you enter leaves this device.</p></header>
    <div class="chapters">${TOOLS.map((t, i) => `
      <a class="chapter ${avail[i] ? '' : 'soon'}" href="${avail[i] ? `#/tools/${t.id}` : '#/tools'}" ${avail[i] ? '' : 'aria-disabled="true"'}>
        <span class="chapter-icon" aria-hidden="true">${t.icon}</span>
        <span class="chapter-title">${esc(t.title)}</span>
        <span class="muted small">${esc(t.blurb)}</span>
        ${avail[i] ? '' : '<span class="pill">Coming soon</span>'}
      </a>`).join('')}</div>`;
}
