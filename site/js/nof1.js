// N-of-1 (single-person) experiment engine: schedule, logging helpers and analysis.
//
// Design: k pairs of blocks. Each pair has one "habit" block (A) and one "usual" block (B) of L days,
// in random order (AB or BA). Analysis works on block means, which blunts day-to-day autocorrelation:
//  - effect = mean over pairs of (mean A - mean B), oriented so that positive = better
//  - exact randomisation test: every one of the 2^k possible pair orders is equally likely under
//    "no effect", so flipping the sign of each pair difference enumerates the null distribution
//  - a simple Bayesian estimate: normal model on the pair differences with a sceptical prior
//    centred on 0 (sd = prior_sd in outcome units), giving P(habit helps) and a 90% interval.

export function makeSchedule({ pairs = 4, blockDays = 3, washoutDays = 0, start = new Date(), seed = Date.now() }) {
  let s = seed % 2147483647 || 1;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const blocks = [];
  for (let p = 0; p < pairs; p++) {
    const order = rnd() < 0.5 ? ['A', 'B'] : ['B', 'A'];
    order.forEach((arm) => blocks.push({ pair: p, arm }));
  }
  const days = [];
  const d0 = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const len = blockDays + washoutDays;
  blocks.forEach((b, bi) => {
    for (let i = 0; i < len; i++) {
      const d = new Date(d0);
      d.setDate(d0.getDate() + bi * len + i);
      // The first `washoutDays` of each block let the previous arm wear off; they are logged but not analysed.
      days.push({ date: iso(d), pair: b.pair, arm: b.arm, block: bi, washout: i < washoutDays });
    }
  });
  return days;
}

export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length - 1)); };

// Standard normal CDF (Abramowitz-Stegun 7.1.26 via erf).
export function phi(z) {
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2);
  return z >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}

/**
 * days: schedule entries with an optional numeric `value`.
 * higherIsBetter: orientation of the outcome. priorSd: sceptical prior on the effect, in outcome units.
 * Returns null until every pair has at least one logged day in each arm.
 */
export function analyse(days, { higherIsBetter = true, priorSd = 1, mcid = priorSd } = {}) {
  const logged = days.filter((d) => !d.washout && typeof d.value === 'number' && !Number.isNaN(d.value));
  const pairs = [...new Set(days.map((d) => d.pair))];
  const diffs = [];
  for (const p of pairs) {
    const a = logged.filter((d) => d.pair === p && d.arm === 'A').map((d) => d.value);
    const b = logged.filter((d) => d.pair === p && d.arm === 'B').map((d) => d.value);
    if (a.length && b.length) diffs.push((higherIsBetter ? 1 : -1) * (mean(a) - mean(b)));
  }
  const all = logged.map((d) => d.value);
  const out = {
    loggedDays: logged.length, totalDays: days.length, completePairs: diffs.length, totalPairs: pairs.length,
    meanA: mean(logged.filter((d) => d.arm === 'A').map((d) => d.value)) || null,
    meanB: mean(logged.filter((d) => d.arm === 'B').map((d) => d.value)) || null,
  };
  if (diffs.length < 2) return { ...out, ready: false };

  const effect = mean(diffs);
  // Exact sign-flip randomisation test (one-sided: is the habit better?) and two-sided p.
  const k = diffs.length;
  let ge = 0; let absGe = 0;
  for (let mask = 0; mask < 2 ** k; mask++) {
    const m = mean(diffs.map((x, i) => ((mask >> i) & 1 ? -x : x)));
    if (m >= effect - 1e-12) ge++;
    if (Math.abs(m) >= Math.abs(effect) - 1e-12) absGe++;
  }
  const pOne = ge / 2 ** k; const pTwo = absGe / 2 ** k;

  // Lag-1 autocorrelation of day values around their arm means; if high, consecutive days aren't
  // independent and the uncertainty is inflated by sqrt((1+r)/(1-r)).
  const ordered = logged.slice().sort((a, b) => (a.date < b.date ? -1 : 1));
  const armMean = { A: out.meanA, B: out.meanB };
  const res = ordered.map((d) => d.value - armMean[d.arm]);
  let r1 = 0;
  if (res.length > 4) {
    const v = res.reduce((x, y) => x + y * y, 0);
    r1 = v ? res.slice(1).reduce((x, y, i) => x + y * res[i], 0) / v : 0;
  }
  const inflate = r1 > 0.3 ? Math.sqrt((1 + r1) / (1 - Math.min(r1, 0.9))) : 1;

  // Normal-normal Bayesian update on the pair differences.
  const se2 = (Math.max(sd(diffs) ** 2, (0.25 * (sd(all) || 1)) ** 2) / k) * inflate ** 2; // variance floor so 2 pairs can't look certain
  const prec = 1 / priorSd ** 2 + 1 / se2;
  const postMean = (effect / se2) / prec;
  const postSd = Math.sqrt(1 / prec);
  const dayToDay = sd(all) || 1;
  return {
    ...out,
    ready: true,
    effect,
    effectSize: effect / dayToDay, // in units of your usual day-to-day variation
    pOne,
    pTwo,
    minP: 1 / 2 ** k, // the smallest p this many pairs can ever give
    postMean,
    ci90: [postMean - 1.645 * postSd, postMean + 1.645 * postSd],
    pHelps: 1 - phi(-postMean / postSd),
    pMeaningful: 1 - phi((mcid - postMean) / postSd), // P(effect bigger than the smallest change that matters)
    autocorr: r1,
    autocorrWarning: r1 > 0.3,
    diffs,
  };
}

// Percent for display, never 0% or 100%: a handful of blocks can't justify certainty.
export const pctCap = (p) => Math.min(99, Math.max(1, Math.round(p * 100)));

// Plain-language verdict for the result screen.
export function verdict(r, unit = 'points') {
  if (!r.ready) return { tone: 'grey', text: 'Not enough data yet. Log at least one day in each arm of two pairs.' };
  const size = Math.abs(r.effectSize);
  const dir = r.effect > 0 ? 'better' : 'worse';
  const mag = size < 0.2 ? 'no noticeable' : size < 0.5 ? 'a small' : size < 0.8 ? 'a moderate' : 'a large';
  if (r.pHelps >= 0.9 && r.effect > 0) return { tone: 'green', text: `Likely helps you: ${mag} improvement (about ${r.effect.toFixed(1)} ${unit} ${dir} on habit days). ${pctCap(r.pHelps)}% chance it helps.` };
  if (r.pHelps <= 0.1) return { tone: 'red', text: `Likely not helping, possibly making things worse (${r.effect.toFixed(1)} ${unit}). Only ${pctCap(r.pHelps)}% chance it helps.` };
  return { tone: 'yellow', text: `Unclear so far: ${mag} difference (${r.effect.toFixed(1)} ${unit}), ${pctCap(r.pHelps)}% chance it helps. Another round of pairs would sharpen this.` };
}
