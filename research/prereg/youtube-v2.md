# Pre-registration: regional and English YouTube study (cure language and claim genealogy, v2)

Written and committed on 2026-12-30, **before any v2 title was collected**. Frozen in the same commit:
- the channel list and its substitution rule;
- the search queries (`data/youtube_v2/<handle>/queries.txt`);
- the regional lexicon (`analysis/lexicon_regional.py`).

v1 is `research/youtube-titles.md`: 11 Hindi, Hinglish and Telugu channels and 8,677 titles. Its data stay in `data/youtube/` and its numbers are not changed by this study.

## Channels (16), chosen for coverage across languages

The top two ranked channels per language in `data/channels_scout.json`, plus four English channels:

| Language | Channels |
|---|---|
| Malayalam | @DrXavier, @villagetipsofficial |
| Tamil | @ethnichealthcaredr.b.yogav9240, @UnaveaMarunthu |
| Kannada | @drvinayakhebbar, @AyurvedTipsKannada |
| Marathi | @arhamayurvedmarathi, @jivansanjivanihealth |
| Bengali | @DrTapasDebAYURVEDA, @KnowledgeforGoodHealth |
| Gujarati | @Manhar.D.PatelOfficial, @healthtipsgujarati88 |
| English (Western and Indian) | @TheChopraWell, @JohnDouillardsLifeSpa, @banyanbotanicals, @EasyAyurvedaEnglish |

**Substitution rule:** a channel whose inventory returns fewer than 100 long-form or Short videos is replaced by the next alternate for that language in the scout file, if there is one. Any substitution is reported.

## Data

- **Titles.** Inventory with the skill's `inventory.py`, which reads each channel's own public search page; no API and no yt-dlp. Queries are the 64 English queries from v1 plus about 35 native-script health words per language. Output goes to `data/youtube_v2/<handle>/videos_inventory.csv`, with the access date in `data/SOURCES.json`.
- **Transcripts.** For the channel notes, read about 2 videos per channel through the page's own transcript panel, prioritising the most-viewed title that promises a cure. Report how many were readable.

## Classifier and its check

- The cure, deadline, no-medicine and panacea tiers are `lexicon.py` plus `lexicon_regional.py`, frozen now.
- **Validation:** after the inventories are in, draw a random 30 titles per language (seed 2027; English channels pooled as one language) and hand-label `cure_promise` without looking at the classifier output. Report precision and recall per language.
- If precision in a language is below 0.8, that language's cure shares are reported as unreliable and left out of H1–H3. The lexicon will not be tuned on the validation labels.

## Hypotheses

Primary unit: the channel (v1's 11 channels against the 16 new ones). Measure: the share of a channel's titles that promise a cure.

- **H1 (regional vs Hindi).** The 12 regional-language channels differ from v1's 11 channels in cure-title share. Two-sided exact Mann–Whitney (permutation) test.
- **H2 (English lower).** The 4 English channels have a lower cure-title share than the 12 regional channels. One-sided permutation test on the mean.
- **H3 (cure premium replicates).** Within the 16 new channels, cure titles get more views than other titles of the same channel, format and year. This is v1's stratified log-views comparison with 2,000 within-stratum permutations, one-sided.
- **Correction:** Holm across H1–H3 at α = 0.05.

## Claim genealogy across languages (descriptive, thresholds fixed now)

- **Extract pairs.** Use v1's method to extract remedy → condition pairs from the new titles, using the merged lexicon.
- **G1.** Of v1's top 10 pairs by views, how many appear in at least one new-language channel? "The top claims travel across languages" if at least 5 of 10 do.
- **G2.** Which pairs appear in 3 or more of the 7 language groups (Hindi/Telugu v1 counts as one group)? These are listed as "pan-Indian claims".
- **G3.** The share of new pairs that are new to v1, meaning a remedy and condition that never appear together in v1.

## What would change the site

- If H1 holds in either direction, the YouTube research page gains a regional comparison.
- Pan-Indian claims (G2) go into the claims ledger, graded against the guide.
- Nothing in the guide chapters changes automatically.

## Limits stated in advance

- The regional lexicon is the author's, not a native speaker's.
- Search-page inventories over-represent disease titles, as in v1.
- 12 and 16 channels make channel-level tests weak.
- Titles are not transcripts.
