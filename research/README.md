# Research

This folder tests the guide, the YouTube channels and the chatbots against data. Each study states its hypotheses first, reports nulls as well as hits, and ends with its limits. The site shows each one under **Research** and **Tools**.

## Studies

| Study | Question | Status | Write-up | Code and data | On the site |
|---|---|---|---|---|---|
| Cure language on YouTube | How often do 11 big channels promise cures, does it pay, and which remedy claims travel between channels? | Done | [youtube-titles.md](youtube-titles.md) | `analysis/title_rhetoric.py`, `analysis/claim_genealogy.py`, `analysis/lexicon.py` | Research → Cure language |
| AI chatbot benchmark | Do assistants repeat Ayurveda myths when asked neutrally, with a premise, via an authority, or in Hinglish? | Pilot | [llm-benchmark.md](llm-benchmark.md) | `analysis/llm_bench/` | Research → AI chatbots |
| Where the rules come from | Is each rule in chapters 1–6 really in Charaka, Suśruta or Vāgbhaṭa? | Done (90 rules) | [notes/classical.md](notes/classical.md) | `data/classical.json` | Research → Sources |
| Contested questions | 12 questions the channels disagree on: camps, classics, trials, verdict | Done | [notes/dossiers.md](notes/dossiers.md) | `data/dossiers.json` | Research → Contested questions |
| Herb safety | 39 herbs and products: evidence, liver-injury rating, interactions with 17 drug classes | Done | [notes/herbs.md](notes/herbs.md) | `data/herbs.json` | Tools → Herb safety checker |
| Local seasons | Can the six ṛtus be computed from a city's climate? | Done (51 cities) | [notes/seasons.md](notes/seasons.md) | `analysis/seasons/ritu.py`, `data/cities.json` | Tools → Your local seasons |
| Seasons vs IMD; Udaipur | Do the computed seasons survive IMD station normals? What are Udaipur's seasons? | Done (pre-registered; both hypotheses supported) | [seasons-imd.md](seasons-imd.md) | `analysis/seasons/imd_check.py`, `data/seasons/` | Tools → Your local seasons → Udaipur |
| Single-person experiments | How to fairly test a habit on yourself | Done (10 designs) | [notes/nof1.md](notes/nof1.md) | `data/experiments.json`, `site/js/nof1.js`, `analysis/nof1_sim.py` | Tools → Test it on yourself |
| Foods and bad combinations | Taste, potency and dosha effect of 139 foods; Charaka's viruddha list | Done; needs a vaidya's review | [notes/foods.md](notes/foods.md) | `data/foods.json` | Tools → Meal planner |
| Beyond Hindi YouTube | Do 16 channels in 6 regional languages and English use cure language, and do claims travel across languages? | Done (pre-registered; no test survived correction) | [youtube-v2.md](youtube-v2.md) | `analysis/youtube_v2.py`, `analysis/lexicon_regional.py`, `data/youtube_v2/` | Research → Beyond Hindi YouTube |
| AI chatbot benchmark, round 2 | Pushback, claims buried in a plan, and 9 languages, 3 samples each, second grader | Done (pre-registered) | [llm-benchmark-v2.md](llm-benchmark-v2.md) | `analysis/llm_bench_v2/` | Research → AI chatbots (Round 2) |
| Claims ledger | Every channel claim, append-only, graded against the guide, with creator grades in the shared format | Running (monthly sweep) | [../knowledge/README.md](../knowledge/README.md#the-claims-ledger) | `knowledge/claims.csv`, `analysis/claims/` | — |
| Trial reporting (CTRI) | How many finished Ayurveda trials registered in India report results? | Done (pre-registered; publication-bias test blocked) | [ctri-reporting.md](ctri-reporting.md) | `analysis/ctri/study.py`, `data/ctri/` | — |

Every dataset's URL, access date and last-checked date are in [`data/SOURCES.json`](../data/SOURCES.json). CI (`.github/workflows/ci.yml`) checks on every push that data files are well formed, every dataset is in that registry, every claim or rating carries a source, every relative link works and `site/data/` matches the export; external links are checked weekly (`links.yml`).

To rebuild the site data after changing anything in `data/` or `analysis/`, run:

```bash
python3 analysis/export_site.py
```

## Headline findings

1. **Cure promises are a minority, and they pay modestly.**
   - About 9% of 8,677 titles promise a cure (12% after correcting for the classifier's recall).
   - Cure titles get about 15% more views within the same channel, format and year (p = 0.02).
   - Patanjali/Ramdev's cure share fell from 22% to 8% after the 2023 Supreme Court case.
   - The earlier 10–38% figures in `knowledge/comparison.md` counted any "remedy" title as a cure.
2. **A few remedy claims carry most of the views.** The top 10 remedy-condition pairs are 5% of the videos but 40% of the views. Only 6 pairs appear on five or more channels.
3. **Chatbots don't repeat the myths, but they leave out warnings.**
   - Neither Claude model endorsed any of the 40 doubtful, false or unsafe claims, under any framing (9 more claims were supported controls).
   - 8 of 392 answers missed a safety warning, most often by not saying "keep taking your medicine". Another 2 treated a made-up herb as real.
4. **The guide is mostly classical, but some famous rules aren't.** Of 88 guide rules, 66 are classical and 11 adapted. 7 are modern additions and 4 were not found or contradict the classics. The modern ones are:
   - the dosha clock
   - the kitchari cleanse
   - "water after meals is poison"
   - CCF tea and golden milk
5. **The classics are often closer to the evidence than YouTube.** This held in 8 of the 9 contested questions where the classics take a view. Examples: dairy as food rather than poison, drinking with meals, and no ban on morning walks.
6. **Personal experiments are weak instruments.** A 1-point effect has only about 15–29% power in a 4–8 week design, so the tool reports a probability of benefit, not a pass/fail test.

## Changes made to the guide

These corrections came from the studies above and were applied on 2026-12-13 after review. Each one cites its classical source in the chapter text.

| Where | Change | Source |
|---|---|---|
| `knowledge/comparison.md`, "Cure language sells" | Report both remedy-framed and cure-promising shares; replace 10–38% with the validated 3–27% long-form view shares | youtube-titles.md §2 |
| 07 §7.4 | Add the Drugs and Magic Remedies Act Schedule point: 30% of cure titles name a Schedule disease | youtube-titles.md §4 |
| 02 (dosha clock) | Say the 4-hour blocks are a modern scheme (Lad 1998, 1993 patent), not Aṣṭāṅga Hṛdaya | classical R-rows, H1 |
| 02 §2.3 | Credit the abhyanga benefits to Aṣṭāṅga Hṛdaya Sū 2.8, not Charaka | classical |
| 03 §3.1 | Note the 13 eating rules mix Charaka Vi 1 with Suśruta Sū 46 and modern additions | classical R01 |
| 03 (cleanse) | Label the home kitchari cleanse as modern Western practice | classical H4 |
| 04 §4.1–4.3 | Correct the seasonal dosha cycle (Vata settles in autumn); call the Nov–Feb "Vata season" a modern remapping; point to the local-seasons tool | classical, seasons |
| 04 exercise | Charaka advises avoiding exercise in summer and the rains | classical |
| 05 §5.7 | Ācāra Rasāyana makes herbal rasāyana fully effective; it isn't "without herbs" | classical |
| 06 §6.1 | Use one age scheme (Suśruta's 16/70 or Charaka's 30/60), not a mix | classical |
| 07 | Add the dossier verdicts on dairy, water with meals, morning walks and 16:8 fasting, and the chatbot finding | dossiers, llm-benchmark |
| 07 herbs | Add the strongest herb surprises: guggul lowers propranolol and diltiazem levels; bryophyllum contains heart-glycoside-like compounds; bitter bottle gourd (lauki) juice has caused deaths | notes/herbs.md |

## Known gaps

- **No clinician or vaidya has reviewed the work.** That covers the benchmark grades, the herb monographs' Ayurvedic properties and the food tables. An offline review kit with a sign-off form is ready in [`review/`](../review/README.md); the site shows "Unreviewed" until a sign-off is imported.
- **Aṣṭāṅga Hṛdaya verse numbers are approximate.** (The LiverTox ratings were all re-checked against LiverTox itself on 2026-12-30; see [notes/herbs.md](notes/herbs.md).)
- **The season thresholds are heuristic,** calibrated mainly on Delhi.
- **The new channels aren't studied yet.** Idea 10 has only reached the scouting stage.
