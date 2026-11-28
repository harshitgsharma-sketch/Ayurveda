// Loads the guide's markdown chapters and parses the structured parts out of them.
import { GUIDE_BASE } from './data.js';

const cache = new Map();

export async function loadChapter(id) {
  if (!cache.has(id)) {
    cache.set(id, fetch(`${GUIDE_BASE}${id}.md`).then((r) => {
      if (!r.ok) throw new Error(`Could not load ${id}.md (${r.status})`);
      return r.text();
    }));
  }
  return cache.get(id);
}

function cells(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
}

const isSeparator = (row) => row.every((c) => /^:?-{2,}:?$/.test(c));

// Returns the first markdown table that follows a heading matching `headingRe`.
export function tableAfter(md, headingRe) {
  const lines = md.split('\n');
  let i = lines.findIndex((l) => /^#{1,6}\s/.test(l) && headingRe.test(l));
  if (i < 0) return null;
  while (i < lines.length && !lines[i].trim().startsWith('|')) i++;
  const block = [];
  while (i < lines.length && lines[i].trim().startsWith('|')) block.push(cells(lines[i++]));
  if (block.length < 2) return null;
  return { header: block[0], rows: block.slice(1).filter((r) => !isSeparator(r)) };
}

// Every table row between two headings.
function rowsBetween(md, fromRe, toRe) {
  const lines = md.split('\n');
  const from = lines.findIndex((l) => /^#{1,6}\s/.test(l) && fromRe.test(l));
  if (from < 0) return [];
  let to = lines.findIndex((l, idx) => idx > from && /^#{1,6}\s/.test(l) && toRe.test(l));
  if (to < 0) to = lines.length;
  return lines.slice(from, to).filter((l) => l.trim().startsWith('|')).map(cells).filter((r) => !isSeparator(r));
}

export async function getQuiz() {
  const md = await loadChapter('01-foundations');
  const t = tableAfter(md, /Quick self-assessment/i);
  return t.rows.map(([trait, v, p, k]) => ({ trait, options: { v, p, k } }));
}

export async function getHabits() {
  const md = await loadChapter('08-roadmap');
  return rowsBetween(md, /8\.1/, /8\.2/)
    .filter((r) => /^\d+$/.test(r[0]))
    .map(([week, add, min]) => ({ week: Number(week), add, min }));
}

export async function getSeasonTable() {
  const md = await loadChapter('04-seasons');
  const t = tableAfter(md, /4\.5/);
  const out = {};
  t.header.slice(1).forEach((col, ci) => {
    out[col] = Object.fromEntries(t.rows.map((r) => [r[0], r[ci + 1]]));
  });
  return out;
}

const EMOJI = { '🟢': 'green', '🟡': 'yellow', '🔴': 'red', '⚪': 'grey' };

export async function getEvidence() {
  const md = await loadChapter('07-safety-and-evidence');
  const t = tableAfter(md, /7\.1/);
  return t.rows.map(([practice, rating, what]) => {
    const ratings = [...rating.matchAll(/🟢|🟡|🔴|⚪/gu)].map((m) => EMOJI[m[0]]);
    return { practice, ratings, primary: ratings[0] || 'grey', what };
  });
}

// Splits a chapter into lesson cards at each `## ` heading.
export function toCards(md) {
  const clean = md
    .split('\n')
    .filter((l) => !/^\*\*Next:\*\*/.test(l.trim()) && !/^\*Back to the/.test(l.trim()))
    .join('\n');
  const parts = clean.split(/^## /m);
  const intro = parts.shift();
  const titleMatch = intro.match(/^# (.+)$/m);
  const cards = [];
  const introBody = intro.replace(/^# .+$/m, '').replace(/^---\s*$/gm, '').trim();
  if (introBody) cards.push({ title: 'Overview', md: introBody });
  for (const p of parts) {
    const nl = p.indexOf('\n');
    const title = p.slice(0, nl).trim();
    const body = p.slice(nl + 1).replace(/^---\s*$/gm, '').trim();
    cards.push({ title, md: body });
  }
  return { title: titleMatch ? titleMatch[1] : '', cards };
}
