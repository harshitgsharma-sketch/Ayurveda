# Protocol: early, light dinner → sleep (a test on yourself)

This is the written protocol behind the **"Early, light dinner → sleep"** experiment in *Tools → Test it on yourself*. It is a template for one person testing one habit on themselves, not a study of many people, and not medical advice. If you have a sleep problem, reflux, diabetes or any condition in the list below, talk to your doctor first.

## The question

Does finishing a **small, plain dinner at least 3 hours before bed** improve how well *I* sleep, compared with my usual dinner?

The guide recommends both parts:
- **Timing.** [Chapter 3](../../03-food-and-digestion.md), rule 12: "finish dinner 2–3 h before sleep".
- **Size.** Move toward "a bigger lunch and a smaller dinner" ([Chapter 3](../../03-food-and-digestion.md), "Shift calories earlier"; [Chapter 8](../../08-roadmap.md), Phase 1 habit 5: "Light, early dinner").

The existing **Early dinner** experiment tests timing alone. This one tests the combination, because that is what the guide actually advises.

## What the evidence says now

- **Timing.** In a randomised crossover of 20 healthy adults, dinner at 22:00 instead of 18:00 raised blood sugar after the meal and lowered fat burning overnight, but did **not** change measured sleep (Gu et al. 2020, *J Clin Endocrinol Metab*, PMID 32525525).
- **Reflux.** People with reflux disease report a shorter gap between dinner and bed than matched controls (Fujiwara et al. 2005, *Am J Gastroenterol*, PMID 16393212). That is a case-control study, so it shows an association, not that late dinners cause reflux. Night-time reflux is a known cause of broken sleep.
- **Overall.** There is no trial of "early *and* light dinner" on subjective sleep. **Grade: weak.** A null result is quite likely, and it is still a useful answer for you.

## Who should not run it

- Diabetes treated with insulin or sulfonylureas (risk of low blood sugar overnight). Only do this with your doctor.
- An eating disorder now or in the past.
- Pregnancy or breastfeeding.
- Under 18.
- Underweight (BMI below 18.5) or unintended weight loss.
- Shift work: you can run it, but define "before bed" from your own sleep time.
- **Waking at night with heartburn, choking or chest pain:** see a doctor first. Don't self-test.

## Design

| | |
|---|---|
| **Arms** | **Habit:** a small, plain dinner (about half your usual portion; no fried food, second helpings, dessert or alcohol), finished ≥ 3 h before you go to bed. **Usual:** your usual dinner at your usual time. |
| **Structure** | 5 pairs of 4-day blocks. In each pair, one habit block and one usual block, in an order the app picks at random (40 days). |
| **Wash-out** | The first day of every block is a switch-over day and is not analysed, because one night's dinner can affect the next day. |
| **Outcome** | Sleep quality last night, 0 (terrible) to 10 (excellent), rated **on waking, before checking your phone**. |
| **Smallest change that matters** | 1 point. |
| **Keep the same in both arms** | Bedtime, wake time, caffeine (none after 2 pm is a good rule, but keep it the same either way), alcohol, exercise. Only dinner changes. |
| **Expected side effect** | More hunger before breakfast. That is expected, not a reason to stop. |

## Analysis (what the app does)

The analysis is the app's standard one (`site/js/nof1.js`):

1. For each pair, compute the mean of the habit days minus the mean of the usual days, leaving out wash-out days.
2. Run an exact randomisation test: flip the sign of every pair difference to get all $2^5 = 32$ equally likely orders.
3. Make a cautious Bayesian estimate. The prior is centred on no effect with SD 1 point. The uncertainty is widened if your ratings run in streaks.
4. Give the verdict:
   - **Likely helps** if the chance it helps is at least 90%;
   - **Likely not helping** if it is 10% or less;
   - otherwise **Unclear**.

**How well this design can tell.** This was simulated with the same analysis (`analysis/nof1/power.py`, 2,000 runs; day-to-day noise of 1.5 points, with some carry-over of mood from day to day):

- if dinner truly improves sleep by 1 point, the verdict is "Likely helps" about **4 times in 10**;
- if it makes no difference, the verdict wrongly says "Likely helps" about **1 time in 10**;
- two extra pairs, which the app offers when the experiment ends, raise the first to about **5 in 10**.

So an "Unclear" result is common and honest. Five pairs were chosen over the four used for "Early dinner" because a smaller expected effect needs more pairs.

## Your data stays yours

- Ratings are stored only in your browser.
- *Download my data* gives you a `.json` file you can load back on another device, and a `.csv` for a spreadsheet.
- **Never commit these files to this repository.** The repository's `.gitignore` ignores `ayur-experiment-*` and `personal/`. CI's `personal` check fails if an exported experiment file is committed under any name.

## Limits

- **No blinding.** You know which dinner you ate, so expectation can colour your rating.
- **Your result applies only to you,** in this season and on this routine.
- **One number a day.** A single sleep rating misses details such as waking at night. If you also track sleep with a device, note it alongside, but the app analyses only the rating.
