// Small dependency-free SVG charts. One series per chart, thin marks, recessive axes,
// a hover/focus tooltip on every mark, and a table view for screen readers and print.

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pct = (x, d = 0) => `${(x * 100).toFixed(d)}%`;
export const big = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n));

let tip;
function tooltip() {
  if (!tip) {
    tip = document.createElement('div');
    tip.className = 'chart-tip';
    tip.setAttribute('role', 'status');
    document.body.appendChild(tip);
  }
  return tip;
}
// Wires hover and keyboard focus on [data-tip] marks inside `root`.
export function bindTips(root) {
  const t = tooltip();
  const show = (el, x, y) => {
    t.innerHTML = el.dataset.tip;
    t.style.display = 'block';
    const r = t.getBoundingClientRect();
    t.style.left = `${Math.min(window.innerWidth - r.width - 8, Math.max(8, x - r.width / 2))}px`;
    t.style.top = `${Math.max(8, y - r.height - 12)}px`;
  };
  const hide = () => { t.style.display = 'none'; };
  root.querySelectorAll('[data-tip]').forEach((el) => {
    el.addEventListener('pointermove', (e) => show(el, e.clientX, e.clientY));
    el.addEventListener('pointerleave', hide);
    el.addEventListener('focus', () => { const b = el.getBoundingClientRect(); show(el, b.left + b.width / 2, b.top); });
    el.addEventListener('blur', hide);
  });
}

function table(caption, head, rows) {
  return `<details class="chart-table"><summary>Show as a table</summary><div class="table-wrap"><table>
    <caption class="sr-only">${esc(caption)}</caption>
    <thead><tr>${head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`)).join('')}</tr>`).join('')}</tbody>
  </table></div></details>`;
}

// Vertical columns over an ordered category (e.g. years). data: [{label, value, tip, note}]
export function columns({ data, caption, fmt = pct, max, height = 180, cls = 'mark' }) {
  const w = 640; const h = height; const padL = 36; const padB = 24; const padT = 14;
  const raw = Math.max(...data.map((d) => d.value)) * 1.08;
  const step = 10 ** Math.floor(Math.log10(raw)) * (raw / 10 ** Math.floor(Math.log10(raw)) > 5 ? 2 : 1);
  const top = max ?? Math.ceil(raw / (step / 2)) * (step / 2);
  const bw = (w - padL) / data.length;
  const y = (v) => h - padB - (v / top) * (h - padB - padT);
  const tickStep = top / (step / 2) <= 5 ? step / 2 : step;
  const tickVals = [];
  for (let v = 0; v <= top + 1e-9; v += tickStep) tickVals.push(v);
  const grid = tickVals.map((v) => `<line x1="${padL}" x2="${w}" y1="${y(v)}" y2="${y(v)}" class="grid"/>
    <text x="${padL - 6}" y="${y(v)}" class="axis" text-anchor="end" dominant-baseline="central">${fmt(v)}</text>`).join('');
  const bars = data.map((d, i) => {
    const x = padL + i * bw + bw * 0.18; const bwid = bw * 0.64; const yy = y(d.value);
    const hh = Math.max(1, h - padB - yy); const r = Math.min(4, bwid / 2, hh);
    return `<g class="hit" tabindex="0" data-tip="${esc(d.tip || `${d.label}: ${fmt(d.value)}`)}">
      <rect x="${padL + i * bw}" y="${padT}" width="${bw}" height="${h - padB - padT}" class="hitbox"/>
      <path d="M${x} ${h - padB} V${yy + r} Q${x} ${yy} ${x + r} ${yy} H${x + bwid - r} Q${x + bwid} ${yy} ${x + bwid} ${yy + r} V${h - padB} Z" class="${cls}"/>
      <text x="${x + bwid / 2}" y="${h - padB + 14}" class="axis" text-anchor="middle">${esc(d.label)}</text></g>`;
  }).join('');
  return `<figure class="chart"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(caption)}">${grid}${bars}</svg>
    ${table(caption, ['', 'Value'], data.map((d) => [d.label, fmt(d.value)]))}</figure>`;
}

// Horizontal bars, sorted by the caller. data: [{label, value, tip}]
export function hbars({ data, caption, fmt = pct, max, cls = 'mark' }) {
  const top = max ?? Math.max(...data.map((d) => d.value));
  return `<figure class="chart"><div class="hbars" role="img" aria-label="${esc(caption)}">${data.map((d) => `
    <div class="hbar hit" tabindex="0" data-tip="${esc(d.tip || `${d.label}: ${fmt(d.value)}`)}">
      <span class="hbar-label">${esc(d.label)}</span>
      <span class="hbar-track"><span class="hbar-fill ${cls}" style="width:${Math.max(0.5, (d.value / top) * 100)}%"></span></span>
      <span class="hbar-val">${fmt(d.value)}</span>
    </div>`).join('')}</div>
    ${table(caption, ['', 'Value'], data.map((d) => [d.label, fmt(d.value)]))}</figure>`;
}

// Ratio dot plot on a log scale around 1x (diverging: above = warm, below = cool). data: [{label, value, tip}]
export function ratioDots({ data, caption, min = 0.4, max = 2.5 }) {
  const lg = (v) => Math.log(v);
  const pos = (v) => ((lg(Math.min(max, Math.max(min, v))) - lg(min)) / (lg(max) - lg(min))) * 100;
  const ticks = [0.5, 1, 2];
  return `<figure class="chart"><div class="ratio" role="img" aria-label="${esc(caption)}">
    <div class="ratio-axis"><span></span><span class="ratio-scale">${ticks.map((t) => `<i style="left:${pos(t)}%">${t}×</i>`).join('')}</span></div>
    ${data.map((d) => `<div class="ratio-row hit" tabindex="0" data-tip="${esc(d.tip || `${d.label}: ${d.value.toFixed(2)}×`)}">
      <span class="hbar-label">${esc(d.label)}</span>
      <span class="ratio-track"><span class="ratio-one" style="left:${pos(1)}%"></span>
        <span class="ratio-stem ${d.value >= 1 ? 'up' : 'down'}" style="left:${Math.min(pos(1), pos(d.value))}%;width:${Math.abs(pos(d.value) - pos(1))}%"></span>
        <span class="ratio-dot ${d.value >= 1 ? 'up' : 'down'}" style="left:${pos(d.value)}%"></span></span>
      <span class="hbar-val">${d.value.toFixed(2)}×</span></div>`).join('')}
  </div>${table(caption, ['', 'Ratio'], data.map((d) => [d.label, `${d.value.toFixed(2)}×`]))}</figure>`;
}
