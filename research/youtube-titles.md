# What 8,677 YouTube titles say: cure language and claim genealogy

Ideas #2 (claim genealogy) and #3 (cure-language index). Studied 2026-12-12 over the inventories in `data/youtube/` (11 channels). Code: [`analysis/`](../analysis/). Everything here re-runs from the repo with two commands:

```bash
python3 -I analysis/title_rhetoric.py
```

```bash
python3 -I analysis/claim_genealogy.py
```

## Method

- **Lexicon** ([`analysis/lexicon.py`](../analysis/lexicon.py)): regular expressions in English, Hindi (Devanagari and Hinglish) and Telugu for five kinds of title promise, 27 conditions and about 70 remedies. Conditions are tagged when India's *Drugs and Magic Remedies (Objectionable Advertisements) Act, 1954* bans advertising a cure for them (see finding 4).
- **Cure promise** means the title says the disease will be gone. That covers "from the root" (*jad se*), "permanently", "eliminated", "reversed", "vanishes" (*gayab*, *māyam*), "infallible remedy" (*rāmbāṇ*), the verb forms of *ṭhīk karẽ* ("cure it"), and testimonials such as "how X cured his cancer". "Remedy for", "treatment of" (*ilāj*, *upāy*) and "relief" don't count: an honest video can be called that.
- **Validation** (`analysis/validation/cure_labels.csv`): two random samples labelled by hand before looking at the classifier's output.

| Sample | Titles | Cure promises | Precision | Recall |
|---|---|---|---|---|
| Tuning (stratified, 15 per channel) | 165 | 23 | 1.00 | 0.52 → 0.87 after fixes |
| **Held out** (random, not used for tuning) | 150 | 18 | **1.00** | **0.72** (1.00 after the last fixes, which is optimistic) |

The classifier never flagged an honest title, so **every share below is a lower bound**. Dividing by 0.72 gives an upper estimate.

- **View comparisons** are made inside strata of channel × format (Short or long) × upload year, on log₁₀ views. A channel's size, its Short/long mix and video age can't produce the effect alone. *p*-values come from shuffling the cure label inside strata (2,000 permutations).
- **Caveats.** The inventories come from each channel's own search for ~65 health words, so disease videos are over-represented. Upload years are approximate ("3 years ago"). Titles aren't transcripts: a cure title can sit on a careful video, and the reverse.

## Findings

### 1. Cure promises: about 9–12% of titles, and a modest view premium

- **8.7% of all titles** make a cure promise (recall-adjusted: about 12%). They take **9.2% of views**.
- Deadlines ("in 7 days", "overnight"): 2.4%. "Without medicine": 0.5%. "Cures every disease": 0.5%. Clickbait ("secret", "truth", "99% don't know"): 3.2%.
- **H1, cure titles get more views: supported, but small.** Within the same channel, format and year, cure-titled videos get **1.15× the views** (*p* = 0.02). Deadline, panacea and clickbait titles show no significant premium.
- **The premium differs by channel.** Vidya Sagar 2.07×, Nityanandam 1.74×, Swami Ramdev 1.25×, Sanyasi 1.24×. On **Satvic Movement, cure titles get 0.57×** the views of its other titles, and on Dr. Robin Sharma 0.87×. Cure language pays for remedy-seller channels and not for lifestyle channels.

### 2. The existing comparison overstated cure language

[`knowledge/comparison.md`](../knowledge/comparison.md) says cure titles take "10–38% of long-form views" and that AfE titles "35% of videos 'from the root'". Recomputing on the same base (long-form only), the strict validated definition gives **3–27%**. AfE comes out at **12% of titles and 12% of views**.

The old numbers match a **broad** heuristic almost exactly (AfE 34%, Nityanandam 36%, Vidya Sagar 38%): any title with *remedy, treatment, ilāj, upāy, nuskhe, ṭhīk, jaḍ*. That heuristic counts "home remedy for gas" as a cure promise. **Proposed fix:** report both figures in `comparison.md` (remedy-framed vs cure-promising) and change the "Cure language sells" bullet to match finding 1.

| Channel (long-form) | Cure titles | Cure share of views | Remedy-framed share of views (old heuristic) |
|---|---|---|---|
| Vidya Sagar | 15% | 27% | 38% |
| Satvic Movement | 21% | 23% | 20% |
| Sanyasi Ayurveda | 18% | 21% | 31% |
| Swami Ramdev | 14% | 16% | 31% |
| Ayurveda for Everyone | 12% | 12% | 34% |
| Nityanandam | 11% | 11% | 36% |
| Goyal Sahab | 6% | 9% | 52% |
| Dr. Murali Manohar | 11% | 8% | 25% |
| Rajiv Dixit | 6% | 5% | 29% |
| Dr. Robin Sharma | 6% | 3% | 53% |
| MishraVeda | 4% | 3% | 17% |

### 3. Cure language peaked in 2019–21 and is falling

| Year | 2017 | 2018 | 2019 | 2020 | 2021 | 2022 | 2023 | 2024 | 2025 | 2026 |
|---|---|---|---|---|---|---|---|---|---|---|
| Long-form titles | 147 | 375 | 492 | 521 | 372 | 358 | 479 | 477 | 547 | 692 |
| Cure-promise share | 7% | 6% | **18%** | 9% | **20%** | 14% | 9% | 9% | 11% | **6%** |

- **H2, cure language is rising: rejected.** It rises and then falls. The shape holds on long-form alone, so the growth of Shorts (6% cure, vs 11% for long videos) doesn't explain it.
- Inside channels the fall is steep for Sanyasi (Spearman ρ = −0.94), Vidya Sagar (−0.93), Dr. Robin Sharma (−0.88) and Satvic (−0.59). Rajiv Dixit (+0.67) and Dr. Murali (+0.44) move the other way.
- The decline lines up in time with YouTube's medical-misinformation policies, the 2023 ASCI guidelines for health influencers and the 2024 Supreme Court action against Patanjali's cure advertising. This is a timing match, not a causal test.

**Swami Ramdev's channel after the Patanjali case.** In August 2022 the Indian Medical Association took Patanjali's cure adverts to the Supreme Court; the Court warned the company in November 2023 and summoned Ramdev in April 2024. His channel's cure-title share went from **22% (2022) to 8% (2023)** and has stayed at 8–11%. Other channels fell from 11% to 7% over the same years, so Ramdev's drop is roughly three times larger: a rough difference-in-differences of about −10 points. Upload years are only approximate (±1 year), so this is suggestive, not a test of the ruling.

**Script doesn't predict cure language.** Devanagari titles carry it 8.9% of the time, Telugu 11.3%, Latin-only 7.4%. Within channels the direction flips from channel to channel (Vidya Sagar Devanagari 17% vs Latin 5%; Sanyasi 12% vs 18%), so there's no consistent language effect.

### 4. Cure promises lean toward minor complaints, not the diseases the law protects

The Schedule of the 1954 Act lists diseases a drug may not be advertised as curing: diabetes, heart disease, high or low BP, cancer and tumours, kidney and gall stones, rheumatism, obesity, eye disorders, paralysis, epilepsy, impotence and menstrual disorders. Liver disease, piles, ordinary skin problems, hair, cough, cold and asthma, and thyroid disease (only goitre is listed) are not on it. (Schedule as reproduced on Wikipedia; the India Code PDF couldn't be read, so check it before any legal use.)

- 76% of cure-titled videos name a condition. **30% name a Schedule disease** (229 videos, **161 million views**).
- **H, cure language clusters on Schedule diseases: rejected; the reverse holds.** Within channels, titles about Schedule diseases are *less* likely to promise a cure than titles about other conditions. The Mantel–Haenszel odds ratio is **0.78** (*p* = 0.007, permutation within channel). The gap is widest for Rajiv Dixit (3% vs 12%), Dr. Robin Sharma (5% vs 10%) and Dr. Murali (10% vs 14%). Satvic, Sanyasi, Swami Ramdev and Vidya Sagar don't distinguish.
- Two readings fit and titles can't separate them: legal caution, or that cure promises naturally gather on mild, self-limiting complaints.
- **Constipation (26%), piles (24%) and thyroid disease (22%)** have the highest cure-title shares; immunity (2%) and sexual health (5%) the lowest. **Cancer titles still promise a cure 17% of the time** (13 videos), and diabetes titles 15% (38 videos), despite both being on the Schedule.
- The Act covers *advertisements for drugs*. An unsponsored home-remedy video is arguably outside it. A video selling the creator's own product (Sanyasi's phone line, AfE's Calcium Plus, Dr. Robin Sharma's sponsored juices) is closer to it.

### 5. Claim genealogy: a few widely shared kitchen claims, then channel-specific repertoires

A claim here is a remedy and a condition named in the same title (e.g. fenugreek + diabetes). There are 371 such pairs in 708 videos.

- **H, claims recycle across many channels: mostly rejected.** 263 of 371 pairs (71%) appear on only one channel. Only 32 appear on 3 or more channels, and 6 on 5 or more. Channels share little: the highest overlap between any two channels is Dr. Murali vs Dr. Robin Sharma at Jaccard 0.16.
- **Attention is concentrated** (Gini 0.76). The top 10 pairs hold 5% of the videos but **40% of the views**; the top 20 hold 52%.
- **The cross-channel canon is mild** (≥5 channels): milk → bones, arjuna → heart, neem → skin, honey → cough, ajwain → acidity, ghee → mind. Its titles rarely promise a cure (0–33%).
- **High-risk claims sit among the most-viewed pairs**:
  - arjuna → heart is led by Rajiv Dixit's "heart attacks come from acid in the blood" (`H1YYuVRMnzs`, graded red in `claims.csv`).
  - bryophyllum → kidney stones, 5.7M views (`-L2BBbf9V2c`).
  - eating *chūnā* (edible lime), 2.3M views (`JOCCqetHRLs`, graded red).
- **Panacea foods:** milk is pitched for 16 different conditions, curd 15, and ghee, ashwagandha and jaggery 13 each.
- **Who says it first: not identifiable.** A channel's "earliness" rank just tracks when it started uploading (Nityanandam 2017 is first; Goyal 2025 is last). Year-level dates can't separate copying from timing. Exact upload dates, available from each video page, would allow a real lead–lag test. That's listed as future work.

## What this means for the guide

1. Change `comparison.md` to give both figures (cure-promising vs remedy-framed) and the modest premium.
2. Add to 07 §7.4: in India it is an offence to advertise a remedy as curing diabetes, heart disease, BP, cancer, stones, arthritis, obesity or eye disease. A video selling a product with that promise is breaking the law, which is itself a warning sign.
3. Grade the high-reach pairs on the site: show, for each of the top remedy → condition pairs, the evidence grade from the herb database (idea #4).
