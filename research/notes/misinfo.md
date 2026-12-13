# Part A: Health misinformation on YouTube (Ayurveda / Indian / alternative medicine)

Researched 2026-12-12. Only sources opened (or whose abstract/record was read through search) are cited; where a figure came from a search snippet rather than the opened page, it is marked *(snippet)*. Our corpus: `data/youtube/*/videos_inventory.csv`, 8,703 rows across 11 channels, columns `video_id, approx_date, age, views, length, length_s, is_short, title, queries`.

## 1. What the literature says

### 1.1 There is no peer-reviewed content analysis of Ayurveda YouTube videos

Three searches (general, PubMed/Cureus/JAIM-targeted "extended", COVID-Hindi) found **no study that samples Ayurveda videos as such**. Ayurveda shows up only as a sub-category inside disease-topic studies (e.g. asthma, where "alternative treatments" incl. Ayurveda and yoga were the most common content, 38% of 200 videos *(snippet; Popular on YouTube, asthma, PMID 26534743)*). This is a genuine gap and the strongest framing for our inventory: an 8,700-video, 11-channel Ayurveda corpus would be the first of its kind.

Nearest neighbours (opened):

| Study | Sample | Finding relevant to us |
|---|---|---|
| Li, Bailey, Huynh, Chan 2020, *BMJ Global Health* 5:e002604 — [PMC7228483](https://pmc.ncbi.nlm.nih.gov/articles/PMC7228483) | 69 most-viewed English COVID videos (Mar 2020) | 19/69 (27.5%) non-factual; 62.0M of 257.8M views (24.1%). Misleading came from entertainment/network/internet news and consumers. English only: Hindi/Ayurveda excluded by design |
| Ataç et al. 2020, *Cureus* 12:e10795 — [PMC7641462](https://pmc.ncbi.nlm.nih.gov/articles/PMC7641462/) | 168 Turkish+English COVID videos | 23 misleading (13.7%). Misleading vs useful: mean views 642k vs 404k (p=0.22), VPI 859 vs 357 (p=0.19) — **higher but not significant**. Folk remedies (saltwater gargle, sheep's-head soup) promoted, some by doctors |
| Mylavarapu et al. 2023, *Cureus* 15:e43704 — [PMC10505448](https://pmc.ncbi.nlm.nih.gov/articles/PMC10505448) | 62 English diabetes videos | VPI differs by uploader (p=0.038): "other" (non-institutional) median 185 vs hospitals 12.6; quality (GQS) did not differ significantly. No misleading/alt-med coding |
| Kang, Lee, Choi, Ju 2026, *npj Digital Medicine*, doi:10.1038/s41746-026-03046-x — via [News-Medical summary](https://www.news-medical.net/news/20260727/YouTubee28099s-health-content-rewards-attention-grabbing-videos-over-reliable-medical-information.aspx) | 3,958 Korean medical videos (cancer, diabetes, weight, depression, dementia) | Best methodological template. Clickbait Severity Score (count of tactics; exaggeration 26.5%, formatting 25.0%) correlates positively with log daily views/likes/comments; independent YouTubers (38% of sample) lowest quality, most clickbait, ~675k mean views vs ~78k for public institutions (~9x). Quality composite (JAMA+DISCERN+GQS z-scores) negatively associated with daily views in OLS. Coefficients not in the summary — read the paper before citing magnitudes |
| Arabic diabetes videos *(snippet; endocrine-abstracts / katalog record, not opened)* | 128 videos | 36% misleading; 74.5% of misleading promoted alternative medicine, 23 herbal; misleading got more views. Treat as unverified |

### 1.2 Engagement vs accuracy: mixed, leaning "no reward for accuracy"

- **Osman, Mohamed, Elhassan, Shoufan 2022, *BMC Med Educ*** — [PMC9117585](https://pmc.ncbi.nlm.nih.gov/articles/PMC9117585/): 202 studies, ~22,300 videos. Of studies testing quality vs popularity: **23 no correlation, 13 negative (worse videos viewed more), 7 positive**. No pooled effect size exists. Mean GQS across 25 papers 2.68/5.
- **Suarez-Lledo & Alvarez-Galvez 2021, *JMIR* 23:e17187** — [PMC7857950](https://pmc.ncbi.nlm.nih.gov/articles/PMC7857950/): 69 studies; per-study YouTube misinformation prevalence for noncommunicable diseases 22–77%; misleading diabetes videos "more popular" than evidence-based ones (Leong 2018). No pooling.
- Ataç 2020 above: misleading ~1.6x views, n.s. — typical of small samples (n≈20 misleading) being underpowered.
- **Takeaway for effect sizes:** the literature reports direction, rarely magnitude. Our inventory (n≈8,700, within-channel) can estimate a proper within-channel log-views ratio for cure-titled vs other titles, which nobody has published for Ayurveda.

### 1.3 Detection methods (titles, captions, clickbait)

- **Caption-based misinformation classifiers:** Jagtap et al. 2021, [arXiv:2107.00941](https://arxiv.org/abs/2107.00941) — labels misinformation / debunking / neutral; caption features give F1 0.85–0.90 (3-class), 0.92–0.95 (binary). Key point: **metadata (views, likes, comments) did not separate classes** — another reason not to use views as a quality proxy.
- **Clickbait scoring:** Kang et al. 2026's tactic-count severity score (exaggeration, teasing/curiosity gap, formatting tricks such as caps/emoji) is transparent and reproducible on titles; that is closer to our heuristic than black-box classifiers. Clickbait title-classifier literature (Gothankar et al. 2021 [arXiv:2107.12791](https://arxiv.org/pdf/2107.12791); BollyBAIT/MVD datasets) is English-only and not health-specific *(search results; not opened in depth)*.
- **Audit of search/recommendation:** Hussein, Juneja, Mitra 2020, *PACM HCI (CSCW1)*, doi:10.1145/3392854 — 2,943 manually coded videos across misinformation topics, testing whether personalization (age, gender, geography, watch history) amplifies misinformation *(record seen in search; full findings not opened)*. Method relevant if we later audit "ayurveda + disease" search results.
- **Lexical title trends:** Thakur et al. 2025, [arXiv:2509.01954](https://arxiv.org/abs/2509.01954) — ~10k COVID videos, title keyword frequency and engagement; "shorts" titles dominate views. Reminder: we must control for `is_short`.
- **Recommended method for us:** a bilingual (English + Devanagari + Hinglish) lexicon of cure/promise markers in layers: (a) cure/reversal (*cure, khatam, jad se, root, permanent, guaranteed, 100%, ilaaj*), (b) time promise (*in 7 days, 3 din me*), (c) panacea/superlative (*sabse, miracle, every disease*), (d) Schedule-disease mention (Section 2 below), (e) anti-medicine (*no medicine, dawa band, doctors won't tell you*). Validate on a hand-coded sample of 300–500 titles with two coders (Cohen's kappa), then report precision/recall of the lexicon; an LLM classifier can be the second pass.

### 1.4 How claims recycle across creators

No peer-reviewed study of claim recycling across Indian health YouTubers was found. Anecdotal evidence: Rajiv Dixit (d. 2010) clips keep resurfacing on other accounts — e.g. a 2025 Instagram reel attributing "lime cures breast lumps" to him, fact-checked by [Daily Jagran](https://www.thedailyjagran.com/india/fact-check-lime-cannot-cure-breast-lumps-know-what-experts-are-saying-10242615) *(search snippet)*. Anthropological framing: Tomar 2020, [*Ayurveda in the (Mis)Information Age*](https://culanth.org/fieldsights/ayurveda-in-the-misinformation-age) (Society for Cultural Anthropology) — AYUSH immunity advisories, WhatsApp forwards and YouTube practitioner-educators co-produce "misinformation governmentality"; fact-checking struggles to arbitrate Ayurveda claims. Our `claims.csv` plus title n-grams across channels is a direct way to measure recycling (H6–H7 below).

## 2. Indian regulation

### 2.1 Drugs and Magic Remedies (Objectionable Advertisements) Act, 1954 (Act 21 of 1954; amended 1963, Act 42 of 1963)

Section 3 prohibits advertising a drug for (a) procuring miscarriage / preventing conception, (b) maintaining or improving sexual capacity, (c) correcting menstrual disorders, (d) diagnosis, cure, mitigation, treatment or prevention of any disease in the Schedule ([TN State Licensing Authority (Indian Medicine) text](https://tnslaim.tn.gov.in/dmr_rules.html)). Section 4 bans false/misleading drug ads; Section 5 bans "magic remedy" ads for these purposes. Penalty (current): up to 6 months first offence, 1 year on repeat ([SCC Online](https://www.scconline.com/blog/post/2020/02/07/new-draft-on-drugs-and-magic-remedies-objectionable-advertisements-amendment-bill-2020-released-comments-sought/)). The Centre can add diseases to the Schedule. The 1963 amendment followed a Supreme Court ruling (Hamdard Dawakhana, 1960) that struck parts of s.3(d) and s.8 as too broad.

**The Schedule (54 items), as reproduced by [Wikipedia](https://en.wikipedia.org/wiki/Drugs_and_Magic_Remedies_(Objectionable_Advertisements)_Act,_1954)** — the official [India Code PDF](https://www.indiacode.nic.in/indiacode/bitstream/123456789/1412/1/A1954-21.pdf) could not be fetched (returned HTML), so verify against it before quoting legally:

1 Appendicitis · 2 Arteriosclerosis · 3 Blindness · 4 Blood poisoning · 5 Bright's disease · 6 Cancer · 7 Cataract · 8 Deafness · 9 Diabetes · 10 Diseases and disorders of brain · 11 Diseases and disorders of the optical system · 12 Diseases and disorders of the uterus · 13 Disorders of menstrual flow · 14 Disorders of the nervous system · 15 Disorders of the prostatic gland · 16 Dropsy · 17 Epilepsy · 18 Female diseases (in general) · 19 Fevers (in general) · 20 Fits · 21 Form and structure of the female bust · 22 Gall stones, kidney stones and bladder stones · 23 Gangrene · 24 Glaucoma · 25 Goitre · 26 Heart diseases · 27 High or low blood pressure · 28 Hydrocele · 29 Hysteria · 30 Infantile paralysis · 31 Insanity · 32 Leprosy · 33 Leucoderma · 34 Lockjaw · 35 Locomotor ataxia · 36 Lupus · 37 Nervous debility · 38 Obesity · 39 Paralysis · 40 Plague · 41 Pleurisy · 42 Pneumonia · 43 Rheumatism · 44 Ruptures · 45 Sexual impotence · 46 Smallpox · 47 Stature of persons · 48 Sterility in women · 49 Trachoma · 50 Tuberculosis · 51 Tumours · 52 Typhoid fever · 53 Ulcers of the gastro-intestinal tract · 54 Venereal diseases (syphilis, gonorrhoea, soft chancre, venereal granuloma, lymphogranuloma).

Notes for coding titles: diabetes (9), heart disease (26), BP (27), obesity (38), kidney/gall stones (22), cancer/tumours (6/51), paralysis (39), goitre (25, i.e. thyroid enlargement — "thyroid" itself is not listed), sexual impotence (45), height/stature (47), leucoderma (33), rheumatism (43, arthritis-adjacent), eyesight/optical (11), brain/nervous (10/14). Many of our channels' top topics are Schedule diseases.

**Draft DMR (Amendment) Bill, 2020** (released 3 Feb 2020, not enacted as of sources read): Schedule 54 → 78 conditions (adds e.g. AIDS, fairness, hair loss/greying, premature ageing, height); "advertisement" expressly includes internet/websites; penalties up to 2 years + Rs 10 lakh (first), 5 years + Rs 50 lakh (repeat) ([SCC Online](https://www.scconline.com/blog/post/2020/02/07/new-draft-on-drugs-and-magic-remedies-objectionable-advertisements-amendment-bill-2020-released-comments-sought/)).

**Legal caveat for the write-up:** the Act targets *advertisements of drugs*. A creator's non-sponsored "nuskha" video is arguably outside it; a video promoting the creator's own product (Sanyasi Ayurveda, Ayurveda for Everyone, Robin Sharma's sponsored juice) is much closer. Code titles as "Schedule disease + cure language" and separately "sells/promotes a product" — the intersection is the legally exposed set.

### 2.2 ASCI influencer guidelines (health & finance additions, Aug 2023; revised Apr 2025)

- Aug 2023 addendum: health/nutrition influencers making health or nutrition claims must hold relevant qualifications (medical degree, nursing, nutrition, dietetics, physiotherapy, psychology as appropriate) and **disclose them prominently**: superimposed upfront or as the opening remark in video; before main content in text; at the start of audio ([Social Samosa, 17 Aug 2023](https://www.socialsamosa.com/2023/08/ascis-guidelines-health-financial-influencers/)). The Department of Consumer Affairs extended its own influencer endorsement guidelines for health/wellness on 11 Aug 2023 (same source). The ASCI PDF ([link](https://www.ascionline.in/wp-content/uploads/2023/08/GUIDELINES-FOR-INFLUENCER-ADVERTISING-IN-DIGITAL-MEDIA.pdf)) was fetched but not machine-readable.
- 28 Apr 2025 revision: qualification disclosure required only where *technical* advice is given; generic promotion exempt *(search summary of Business Standard / Storyboard18; not opened)*.
- Applies to **advertising** (paid/material connection), not organic advice. Testable: do product-promotion videos carry a credential statement in the first seconds? (Needs transcripts.)

### 2.3 Patanjali case: *Indian Medical Association v. Union of India* (W.P.(C) 645/2022), Supreme Court

- Nov 2023: Patanjali undertakes / is told to stop misleading ads disparaging modern medicine and claiming cures. Ads continue → contempt.
- Apr 2024: Ramdev and Balkrishna appear in person; apologies rejected as "perfunctory"; told to publish public apology ([ThePrint](https://theprint.in/judiciary/humbug-sc-slams-patanjali-over-perfunctory-apology-for-misleading-ads/2024299), *search snippet*).
- **7 May 2024 directions** ([LiveLaw](https://www.livelaw.in/top-stories/supreme-court-influencer-ads-misleading-guideliens-self-declaration-257318)): advertisers must file a **self-declaration** before an ad runs (Broadcast Seva Portal for TV; a print portal within 4 weeks); **advertisers and endorsers (influencers, celebrities) share responsibility** and must exercise due diligence; ministries to create a real consumer-complaint mechanism; CCPA powers to be used "vigorously". MIB implemented self-declarations from 18 June 2024, later limited to food and health ads *(search summary)*.
- Rule 170 of the Drugs and Cosmetics Rules, 1945 (state licensing authority pre-approval of AYUSH drug ads): AYUSH's July 2024 notification omitting it was stayed by the Court; later developments are reported only by one law-firm commentary (Mondaq → Legal500 redirect, not opened). Treat Rule 170's current status as **unverified**.
- 13 Aug 2024: contempt closed on undertakings ([judgment PDF](https://api.sci.gov.in/supremecourt/2024/35078/35078_2024_9_1501_54748_Judgement_13-Aug-2024.pdf), fetched but image-only; closure reported by Business Standard/Scroll, *snippets*). The wider PIL on misleading health ads continued.

Relevance: Swami Ramdev's channel is in our corpus; the case gives a natural **before/after** (Nov 2023 / May 2024) for title language on his and other channels (H8).

## 3. Testable hypotheses for the 8,700-title inventory

Unit = video; outcome = log(views+1), adjusted for video age (log days since `approx_date`), `is_short`, `length_s` bucket and **channel fixed effects** (between-channel differences in audience size dwarf everything else). Report ratios of geometric means with bootstrap CIs; pre-register the lexicon.

| # | Hypothesis | Test |
|---|---|---|
| H1 | Cure-language titles get more views than non-cure titles **within the same channel** | FE regression, coefficient on `cure_flag`; expect ratio >1 (cf. Kang 2026). Report per channel too (11 estimates; forest plot) |
| H2 | The view premium scales with clickbait severity (number of tactics: cure + time promise + superlative + caps/emoji + "doctors won't tell") | dose-response on 0..k score |
| H3 | Titles naming a DMR Schedule disease (diabetes, BP, heart, obesity, stones, cancer, paralysis, impotence, height) are more likely to carry cure language than non-Schedule topics (acidity, hair, skin, sleep) | logistic, OR with CI |
| H4 | Schedule-disease cure titles are more frequent on channels that sell products than on non-selling channels | channel-level comparison (few clusters, so descriptive + permutation test) |
| H5 | Cure-language share is higher in Shorts than in long-form | `is_short` × cure, within channel |
| H6 | The same claims recycle: a small set of remedy-disease pairs (e.g. methi/diabetes, arjuna/heart, triphala/constipation, lauki juice/heart) appear on ≥5 of 11 channels | extract (ingredient, condition) pairs from titles; count channel coverage; compare with `claims.csv` |
| H7 | Recycled claims spread from older/larger channels to newer ones (first appearance earlier on Rajiv Dixit/Ramdev) | earliest `approx_date` per pair per channel; test ordering vs a permutation null (coarse: dates are "x months ago") |
| H8 | After the Supreme Court's Patanjali orders (Nov 2023 / May 2024) cure-language share in **new uploads** fell, at least on Ramdev's channel | interrupted time series on monthly share; compare with other channels as controls (difference-in-differences) |
| H9 | Cure-language share has fallen over time generally (Satvic's 2018–22 → 2025–26 shift generalises) | trend in monthly share, channel FE |
| H10 | Disease titles with an explicit test/medication mention (HbA1c, "with medicine", "doctor se poochein") get fewer views than cure titles on the same disease | within-disease, within-channel comparison (expected sign negative, mirroring Kang's quality penalty) |
| H11 | Hindi/Devanagari titles use cure language more than English titles from the same channel | language flag × cure |
| H12 | Views are uninformative of guide-agreement: among videos whose claims we graded (`claims.csv`), views do not differ by `guide_view`/`risk` | small n; Mann-Whitney, report as exploratory (Osman 2022: views ≠ quality) |

Caveats: inventory comes from channel search queries (topic-biased sampling; disease queries oversample disease titles); `approx_date` is relative and coarse; views are cumulative (age correction essential); titles ≠ content (Jagtap 2021) — validate on the transcripts already read.

## Sources opened
- https://pmc.ncbi.nlm.nih.gov/articles/PMC9117585/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC7857950/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC7228483
- https://pmc.ncbi.nlm.nih.gov/articles/PMC7641462/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC10505448
- https://www.news-medical.net/news/20260727/YouTubee28099s-health-content-rewards-attention-grabbing-videos-over-reliable-medical-information.aspx
- https://arxiv.org/abs/2107.00941
- https://arxiv.org/abs/2509.01954
- https://culanth.org/fieldsights/ayurveda-in-the-misinformation-age
- https://en.wikipedia.org/wiki/Drugs_and_Magic_Remedies_(Objectionable_Advertisements)_Act,_1954
- https://tnslaim.tn.gov.in/dmr_rules.html
- https://www.scconline.com/blog/post/2020/02/07/new-draft-on-drugs-and-magic-remedies-objectionable-advertisements-amendment-bill-2020-released-comments-sought/
- https://www.socialsamosa.com/2023/08/ascis-guidelines-health-financial-influencers/
- https://www.livelaw.in/top-stories/supreme-court-influencer-ads-misleading-guideliens-self-declaration-257318
- Fetched but unreadable (binary/HTML): India Code DMR PDF, ASCI 2023 PDF, SC judgment 13 Aug 2024 PDF, MCRHRDI DMR PDF
