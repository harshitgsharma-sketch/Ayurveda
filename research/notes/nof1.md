# Part B: N-of-1 experiments ("test it on yourself")

Files:
- `nof1.md` (this file)
- `nof1_experiments.json`: 10 experiments, the measures, and the analysis defaults, ready for the app
- `nof1_sim.py`: power simulation, Python stdlib
- `analysis/nof1/power.py` (2026-12-30): a newer power simulation that reruns the site's own analysis and verdict, and gives per-design rates in `data/nof1_power.json`. It replaces the figures from `nof1_sim.py` on the site.
- [`../protocols/early-light-dinner.md`](../protocols/early-light-dinner.md): protocol for the 11th experiment

## B1. Standards and design vocabulary

- **CENT 2015** (CONSORT extension for N-of-1 trials; Vohra et al., BMJ 2015;350:h1738; explanation and elaboration in Shamseer et al., BMJ 2015;350:h1793). Verified via PubMed and BMJ listings.
  - It extends 14 of the 25 CONSORT items.
  - It adds a per-person diagram of the periods.
  - Items the app should capture in an exportable report:
    - the reason for an N-of-1 design
    - the condition and its diagnosis
    - the intervention for each period
    - the number and length of periods
    - washout or run-in periods
    - the randomisation method and sequence
    - blinding (usually none here)
    - the outcome definitions and when they were collected
    - the statistical method, including how carryover and autocorrelation were handled
    - per-period results
    - all harms
- **Multiple crossover with randomised order.** Periods alternate between A (control) and B (practice), and the order is randomised. There are three usual schemes:
  - **Paired-block:** each pair is randomly AB or BA. This gives 2^k sequences.
  - **Balanced:** n/2 A blocks and n/2 B blocks in random order. This gives C(n, n/2) sequences, e.g. 70 for 8 blocks.
  - **Day-level:** each day is a period. This only works when the effect is acute and has no carryover.
  - A fixed ABAB order is open to bias from time trends and gives too few sequences for a randomisation test.
- **Run-in:** 3–7 days of baseline logging before randomisation. It teaches the user the logging habit and the practice, and it estimates the noise (SD and autocorrelation). Learning a skill such as breathing technique belongs in the run-in.
- **Washout and carryover:**
  - When an effect lingers (e.g. a laxative for 1–2 days, circadian shifts for 3+ days), use an **analytic washout**: keep logging every day, but drop the first w days of each block from the analysis. This is better than a no-treatment gap because the person keeps the routine.
  - AHRQ's *Design and Implementation of N-of-1 Trials: A User's Guide* (Kravitz, Duan et al., 2014) says suitable treatments have a fairly rapid onset and washout.
- **Minimum duration:** it is set by the noise, not by a rule. See the power results in B3. As a practical floor:
  - **≥14 days** for acute day-level practices
  - **4–8 weeks** for block designs
  - require **≥70% of days logged** in each condition

## B2. Daily self-report measures (keep it to 2 or 3 taps per day)

| Measure | Item | Scale | Notes |
|---|---|---|---|
| Sleep quality | "How would you rate the quality of your sleep last night?" | 0–10 | Snyder et al. 2018, *J Clin Sleep Med* 14(11):1849: a single-item scale with ICC 0.62–0.74 that correlates strongly with the PSQI. It used 7-day recall; we use last night. |
| Consensus Sleep Diary (core) | Bedtime, lights-out, sleep latency, number of awakenings, wake after sleep onset, final wake, out of bed, quality 1–5 | mixed | Carney et al. 2012, *Sleep* 35(2):287–302. The authors call it a "living document". Use it for experiments 1, 5 and 10. Derive TST and sleep efficiency. |
| Bristol Stool Form | Type 1–7 for the first stool, plus the count per day | ordinal | Lewis & Heaton 1997 (not re-verified online). Analyse distance from type 4 (\|type − 4\|) as well as the raw type. |
| Energy | "Energy right now" | 1–10 | Ask at a fixed clock time. |
| Bloating | "Worst bloating today" | 0–10 | Evening recall. |
| Calm/tension | 0–10, before and after the session | | Add resting HR if available. |
| Morning hunger, satiety | 0–10 | | |
| Breath | Self or partner organoleptic score 0–5 | | Partner rating reduces bias. |
| Glucose (optional) | Peak or 2-h incremental | mg/dL | Only if the user already owns a CGM or meter. |

**Covariates** (one tap each): unusual day (travel, illness, alcohol, period/menses), caffeine after 14:00, and an adherence check ("Did you do today's assigned condition?").

## B3. In-browser analysis (all closed-form or enumerable; no libraries)

1. **Clean the data.** Drop washout days and non-adherent days. Compute **block means**. Day-level designs use day values.
2. **Effect:** d = mean(B) − mean(A), with a bootstrap or t-based 95% interval over block means.
3. **Randomisation (permutation) test.**
   - Enumerate every sequence the design *could* have produced: 2^k for pairs, C(n, n/2) for balanced designs, C(14, 7) = 3432 for a 14-day 7/7 design.
   - p = the share of sequences with |d| ≥ |observed d|.
   - The test is valid even with autocorrelation, as long as the analysis follows the actual randomisation scheme.
   - **The smallest achievable p is 2/#sequences (two-sided).** That is 0.25 for 3 pairs, 0.125 for 4 pairs, 0.10 for 6 balanced blocks and 0.029 for 8 balanced blocks. The app must show this up front.
4. **Bayesian normal model (recommended headline).**
   - Use the block-mean difference, likelihood N(d, s²/k) with s from the block SDs.
   - Use a sceptical prior N(0, MCID²), where MCID is the minimal clinically important difference.
   - The posterior is closed-form normal: precision-weighted mean and variance.
   - Report the posterior mean, a 95% credible interval, **P(benefit > 0)** and **P(benefit > MCID)**.
   - Plain-language output: "There's an 80% chance the walk helps your 3 pm energy, and a 35% chance it helps by at least 1 point."
5. **Autocorrelation caveat.**
   - Compute lag-1 autocorrelation r₁ of the residuals within each condition.
   - Daily self-ratings typically show r₁ ≈ 0.3–0.5, which overstates the precision of day-level t-tests.
   - If r₁ > 0.3, inflate the SE by √((1+r₁)/(1−r₁)) and say so.
   - Prefer block means. Also check for a linear time trend: a balanced random order protects against it, but plot it anyway.
6. **Expectancy caveat.** Almost every one of these experiments is unblinded. Say: "this tells you whether it works *for you, including belief*". That is fine for lifestyle choices.

**Power reality check** (`nof1_sim.py`; daily SD 1.5 on a 0–10 scale, r₁ = 0.4, effect 1.0, α = 0.05 two-sided):

| Design | Power |
|---|---|
| 8 blocks × 4 days, 1 washout day (32 days) | 0.15 |
| 12 blocks × 4 days (48 days) | 0.29 |
| 14 single days | 0.26 |
| 14 single days, effect 1.5 | 0.47 |
| 6 × 7-day blocks | 0 (p < 0.05 is impossible with 20 sequences) |

**Implications:**
- Don't sell a significance test. Lead with the Bayesian probability and the effect estimate.
- Offer "extend another 2 weeks" when the interval is wide.
- Use day-level randomisation wherever there is no carryover. It is the most efficient design.

## B4. The 10 experiments (full detail in JSON)

| # | Experiment | Primary outcome | Evidence (grade) | Realistic effect | Design | Key exclusions |
|---|---|---|---|---|---|---|
| 1 | Early dinner (by 19:00) vs late (after 21:00) | sleep quality; morning hunger | Gu 2020 JCEM crossover, n=20: late dinner raised glucose about 18% and left sleep architecture unchanged (some for metabolism, weak for sleep) | sleep +0–1; hunger +1–2 | 8 × 4-day balanced blocks, 1 washout day (32 d) | insulin or sulfonylurea use, eating disorder, pregnancy, shift work |
| 2 | Walk 10–15 min after meals vs sit | 15:00 energy (± CGM) | Buffey 2022 Sports Med: walking SMD −0.72 for glucose vs sitting (good for glucose, weak for energy) | energy +0.5–1; peak −10–20 mg/dL | 14 days, day-level 7/7 | exercise chest pain, fall risk |
| 3 | CCF tea vs warm water | bloating | no direct trials (weak) | −0.5 to −1.5 | 8 × 4-day blocks (32 d) | pregnancy, Apiaceae allergy |
| 4 | Tongue scraping vs brushing only | breath score | Cochrane 2006 (n=40) showed a small short-term VSC drop; withdrawn and replaced by the 2019 review, which rates the evidence very uncertain (weak) | −0.5 to −1 of 5, short-lived | 14 days, day-level | bleeding; a persistent lesion means see a dentist |
| 5 | Evening abhyanga vs none | sleep quality (CSD) | Basler 2011 uncontrolled pilot, n=20; a non-peer-reviewed RCT poster (weak to some) | +0.5–1 | 6–8 × 5-day blocks, 1 washout day | broken skin, fever, slip risk, sesame allergy |
| 6 | Slow breathing 10 min vs reading | calm, pre/post change | Fincham 2023: stress g = −0.35 (some) | acute +1–2 | 3-day run-in, then 14 days day-level | no breath holds with CVD, pregnancy, epilepsy or panic; stop if dizzy |
| 7 | No screens at dinner vs usual | snacking, fullness | Robinson 2013 AJCN: later intake SMD 0.76; 2026 update 0.42 (some) | −1–2 snack days per week | 14 days, day-level | eating disorder |
| 8 | Warm vs cold water with meals | bloating | minimal (weak) | 0 to −1; a null result is likely | 10 × 3-day balanced blocks (30 d) | scalding: keep drinks below about 60 °C |
| 9 | Triphala 1–2 g at night vs none | Bristol type and stool count | small open-label or active-comparator trials (weak) | +0.5–1 type; +1–3 BMs per week | 6–8 × 7-day blocks, 2 washout days | pregnancy, children, IBD, red-flag symptoms, anticoagulants or diabetes drugs; max 4–8 weeks |
| 10 | Fixed wake time vs variable | 10:00 energy | Windred 2024 *Sleep*: regularity predicts mortality (observational); part of CBT-I (some, indirect) | +0.5–1 after adaptation | 4 × 14-day blocks, 3 washout days; estimation only | bipolar disorder, shift work, drowsy driving |

**General safety gate before any experiment:**
- Red-flag screen from guide Ch. 7: blood in stool, unexplained weight loss, chest pain, severe or worsening symptoms.
- Pregnancy and medication questions.
- "Stop and see a doctor" if symptoms get worse over 3 consecutive days.
- N-of-1 tests *lifestyle preferences*. It is not a way to self-treat disease, and it is not a substitute for diagnosis.
