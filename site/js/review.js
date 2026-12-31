// "Reviewed" / "Unreviewed" badges from data/reviews.json (imported from the offline review kit in review/).
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ROLE = { vaidya: 'a vaidya', clinician: 'a clinician', other: 'a reviewer' };
let cache;
export const loadReviews = () => (cache ||= fetch('data/reviews.json').then((r) => (r.ok ? r.json() : { reviews: [] }), () => ({ reviews: [] })));

// The latest decision per reviewer on any of the ids (an item id first, then its section id).
export function status(data, ids) {
  const hits = (data.reviews || []).filter((r) => ids.includes(r.item));
  const latest = {};
  hits.forEach((r) => { if (!latest[r.reviewer] || r.date >= latest[r.reviewer].date) latest[r.reviewer] = r; });
  const ok = Object.values(latest).filter((r) => r.decision === 'agree' || r.decision === 'agree-with-changes');
  const against = Object.values(latest).filter((r) => r.decision === 'disagree');
  return { ok, against };
}

export function badge(data, ids) {
  const { ok, against } = status(data, ids);
  if (against.length) return `<span class="badge red review-badge" title="${esc(against.map((r) => r.comment).filter(Boolean).join(' · '))}">Disputed by ${esc(ROLE[against[0].reviewer_role])}</span>`;
  if (ok.length) {
    const who = [...new Set(ok.map((r) => r.name || ROLE[r.reviewer_role]))].join(' and ');
    const date = ok.map((r) => r.date).sort().pop();
    return `<span class="badge green review-badge">Reviewed by ${esc(who)} · ${esc(date)}</span>`;
  }
  return '<span class="badge grey review-badge" title="No vaidya or clinician has checked this yet. A review kit is ready (review/kit.html).">Unreviewed</span>';
}

// Add a review line under a page's heading: the badge plus what it covers.
export async function mark(root, ids, what) {
  const data = await loadReviews();
  const head = root.querySelector('.page-head');
  if (!head || head.querySelector('.review-line')) return;
  head.insertAdjacentHTML('beforeend', `<p class="review-line small">${badge(data, ids)} <span class="muted">${esc(what)} ${status(data, ids).ok.length ? '' : 'Not yet checked by a vaidya or a clinician.'}</span></p>`);
}
