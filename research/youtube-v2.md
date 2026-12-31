# Beyond Hindi: cure language and travelling claims in 6 regional languages and English

Pre-registered in [`prereg/youtube-v2.md`](prereg/youtube-v2.md), committed before any inventory was run. Data collected 2026-12-30. v1, the 11 Hindi and Telugu channels in [`youtube-titles.md`](youtube-titles.md), is unchanged. Status: **descriptive pilot. No pre-registered test survived correction.**

## Data

- **16 channels**: two per language for Malayalam, Tamil, Kannada, Marathi, Bengali and Gujarati, plus four English channels (two Western, two Indian). Titles come from each channel's public search page, using v1's 64 English queries plus about 35 native-script health words per language (`data/youtube_v2/`).
- **Substitution rule applied twice.** @AyurvedTipsKannada returned 24 videos and @DrTapasDebAYURVEDA 58, both under the 100-video floor. They were replaced by the scout file's alternates, @DrGowriammaAstrologyAyurveda (328) and @dr.alokedebnath7938 (296).
- **10,737 titles** in all. Script: `analysis/youtube_v2.py`; outputs in `analysis/out_v2/`.

## Classifier check (done before the tests)

A random 30 titles per language (seed 2027; English pooled) were labelled `cure_promise` by a Claude model that saw only the titles and v1's definition, not the classifier (`analysis/validation/cure_labels_v2.csv`). These labels are not a native speaker's.

| Language | Labelled cure titles | Flagged by classifier | Precision | Recall |
|---|---|---|---|---|
| Malayalam | 0 | 0 | – | – |
| Tamil | 6 | 4 | 1.00 | 0.67 |
| Kannada | 2 | 1 | 1.00 | 0.50 |
| Marathi | 4 | 2 | 1.00 | 0.50 |
| Bengali | 5 | 2 | 1.00 | 0.40 |
| **Gujarati** | 9 | 2 | **0.50** | 0.11 |
| English | 0 | 0 | – | – |

- **Gujarati is excluded from H1–H3**, as pre-registered, because precision was below 0.8. The false positive was "કાયમ માટે ફેલ" ("fail permanently"), and the classifier missed the commonest Gujarati cure verb, મટાડે ("cures"). The lexicon was not tuned on these labels.
- **Recall is low everywhere (0.4–0.7)**, so every regional share below is a lower bound, more so than v1's (0.72). Malayalam and English had no cure titles in their samples, so recall there is unknown.

## Cure-title share by channel

| Language | Channel | Titles | Cure share (lower bound) |
|---|---|---|---|
| Marathi | @jivansanjivanihealth | 554 | **33.0%** |
| Tamil | @UnaveaMarunthu | 539 | 16.3% |
| Tamil | @ethnichealthcaredr.b.yogav9240 | 978 | 8.0% |
| Gujarati* | @healthtipsgujarati88 | 1,148 | 7.5% |
| Gujarati* | @Manhar.D.PatelOfficial | 863 | 5.8% |
| Bengali | @dr.alokedebnath7938 | 296 | 4.4% |
| Kannada | @drvinayakhebbar | 353 | 3.4% |
| English | @TheChopraWell | 542 | 2.2% |
| Malayalam | @DrXavier | 1,378 | 1.5% |
| Bengali | @KnowledgeforGoodHealth | 404 | 1.5% |
| Marathi | @arhamayurvedmarathi | 972 | 1.4% |
| English | @EasyAyurvedaEnglish | 915 | 1.1% |
| Malayalam | @villagetipsofficial | 165 | 0.6% |
| English | @JohnDouillardsLifeSpa | 954 | 0.4% |
| Kannada | @DrGowriammaAstrologyAyurveda | 328 | 0.3% |
| English | @banyanbotanicals | 348 | 0.0% |

\* Gujarati shares are unreliable (precision 0.5, recall 0.11).

For comparison, v1's 11 Hindi and Telugu channels averaged 9.1% (median 10.7%) with the same merged lexicon, which gives the same per-channel shares as v1's published lexicon.

## Hypotheses (Holm across H1–H3)

| | Test | Result | p | p (Holm) | Verdict |
|---|---|---|---|---|---|
| **H1** regional vs v1 | Two-sided permutation Mann–Whitney on channel shares, 10 regional channels vs 11 v1 | mean 7.0% vs 9.1%; median 2.5% vs 10.7% | 0.071 | 0.12 | **Not supported** |
| **H2** English lower | One-sided exact permutation on the mean, 4 English vs 10 regional | 0.9% vs 7.0% | 0.052 | 0.12 | **Not supported** |
| **H3** cure titles get more views | Within channel × format × year, 52 strata, 2,000 permutations, one-sided | 1.14× the views (log10 +0.058) | 0.040 | 0.12 | **Not supported** after correction |

**How to read this.** The point estimates point the way v1 would predict. English channels use almost no cure language, and cure titles get about 1.14× the views, almost exactly v1's premium (1.15×, which was significant there). Regional channels look lower than Hindi ones, but recall in the regional lexicon is lower too, so H1's direction can't be separated from the classifier's blind spots. With 10–14 channels per test, only large differences could have passed. **None did after correction. Report these as "no large difference detected".**

Marathi's @jivansanjivanihealth is the outlier: a third of its titles promise a cure, the most of any channel in v1 or v2 (183 titles, median 190,000 views each).

## Claim genealogy across languages

Pairs are remedy → condition named in the same title, as in v1.

- **G1, top claims travel: yes, just.** 5 of v1's top 10 pairs by views appear in at least one new language. They are coconut → hair, aloe → skin, milk → bones, ghee → bones and arjuna → heart (Malayalam, Marathi and English). Castor → joints, curd → bones, arjuna → acidity and bryophyllum → kidney and stones did not appear. The pre-registered threshold was 5, so this passes at the bar.
- **G2, pan-Indian claims.** 61 pairs appear in 3 or more of the 7 language groups (v1 counted as one), and 20 in 4 or more. Six appear in 5 groups: amla → hair, aloe → hair, fenugreek → diabetes, turmeric → respiratory, ashwagandha → mental health and milk → acidity. Most are mild, food-level claims. Fenugreek → diabetes is the one with a medicine interaction (07 lists fenugreek with diabetes drugs as a low-sugar risk). These go to the claims ledger in the next PR, graded against the guide.
- **G3, new claims.** 146 of 282 pairs in the new titles (52%) never appear together in v1. The most-viewed are lemon → weight (9.3M views, Malayalam and Marathi), guava → weight and castor → skin.

## What 32 transcripts added

Two videos per channel were tried: the most-viewed cure title and the most-viewed long video. **19 of 32 were readable.** Malayalam, Tamil and Gujarati auto-captions often come out as English "foreign" tokens or another language entirely (Portuguese, Korean), so those channels are judged mostly on titles. Notes are in `knowledge/channels/<handle>.md` and `data/youtube_v2/<handle>/videos_read.csv`. The safety points:

- **Stopping diabetes medicine.** A testimonial on @EasyAyurvedaEnglish has an Ayurveda physician saying that after a diabetes-reversal course she is now confident she can "stop their allopathy medicines". That is 07's first red flag, and it is promoted to other practitioners.
- **Routine purgation.** @arhamayurvedmarathi (3.2M views) recommends regular castor oil for the whole family, as households did "every 8–15 days". Castor oil is unsafe in pregnancy and can dehydrate children and the elderly. @UnaveaMarunthu's "sukabedhi" gut-cleaning purge has 4.3M views.
- **Symptoms that need a test.** "All urinary diseases cured" by two foods (@healthtipsgujarati88) skips the fact that frequent urination can mean diabetes or prostate disease. A "tooth worm" remedy to try before an extraction (@jivansanjivanihealth) can delay dental care, and "goodbye forever to cataract" (@Manhar.D.PatelOfficial) promises to cure what needs surgery.
- **Anti-medicine framing.** In a school talk, @KnowledgeforGoodHealth calls antacids a "business" that only releases gas, says jeera water heals the gastric glands "from the root", and cites invented figures ("90% of illness", "136 diseases").
- **Closest to the guide.** @drvinayakhebbar (Kannada) teaches tongue scraping, oil pulling, regular sleep and not suppressing urges. @JohnDouillardsLifeSpa's seasonal digestion matches the ritu chapter, and @banyanbotanicals' abhyanga matches the daily routine, though both sell the products.

## Limits

- The regional lexicon is the author's, not a native speaker's. Its recall is poor and Gujarati failed outright. The validation labels came from a model, not a person.
- Search-page inventories over-represent health titles, as in v1. They are not full channel histories.
- 16 channels, two per language, can't stand for a language's YouTube.
- Titles are not transcripts. 13 of 32 videos had no usable captions.
