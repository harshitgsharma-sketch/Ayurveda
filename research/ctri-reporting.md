# Do finished Ayurveda trials in India report their results?

Pre-registered in [`prereg/ctri-reporting.md`](prereg/ctri-reporting.md) (commit a8f3666), before any record was looked up. Data collected on 2026-12-30. Code: `analysis/ctri/study.py`. Data: `data/ctri/`.

**Short answer:** in a random sample of 193 Ayurveda trials registered in India's trial registry (CTRI) between 2008 and 2021, only **16 (8%; 95% interval 5–13%)** have a results paper we could find. The question of whether positive trials are more likely to be published **could not be tested**, because CTRI's results fields can't be reached without solving a CAPTCHA.

## Access: what was blocked and what was used

- **CTRI blocked.** Both of CTRI's public search pages (`advancesearchmain.php` and `pubview.php`) require a "Security Code" image CAPTCHA for every search. The pre-registration rules out solving or bypassing CAPTCHAs, so CTRI itself was not searched. Its disclaimer page says nothing about reuse.
- **WHO ICTRP used instead.** The WHO International Clinical Trials Registry Platform imports every CTRI record. Its search portal has no CAPTCHA, and its terms allow non-commercial reuse with credit to WHO ICTRP. One search was run in its normal interface: "Ayurveda OR Ayurvedic" in the intervention field, all recruitment statuses. That returned 534 records for 532 trials, 493 of them CTRI. The listing was read page by page (6 pages of 100), without the bulk crawling service. *Credit: WHO ICTRP, data as of 2026-12-30.*
- **Publications.** Searched in the Europe PMC REST API and NCBI PubMed E-utilities, both of which allow programmatic use. All responses are cached in `data/ctri/raw/`.

## Deviations from the pre-registration (all forced by access)

1. **Completion date unavailable.** ICTRP's listing has no completion date. The pre-registered rule was "completed on or before 2023-12-31". The proxy used is: **registered on or before 2021-12-31 and not marked "Recruiting"**. That gives 353 eligible trials, from which 200 were sampled (seed 2027). Some trials marked "not recruiting" may have stopped early or never started. Their reports would be missing for other reasons, so the published share can only be an *underestimate* of what finished trials publish if many of these never ran.
2. **CTRI's "type of study = Ayurveda" field unavailable.** The frame is ICTRP's keyword match, which picks up some non-Ayurveda trials. Seven sampled trials were excluded on screening by title: water purification, a taste test, yoga alone (2), and cosmetic skin-safety tests (3). That leaves **193 included**.
3. **No investigator names.** The second search route used title words only, not title words plus the principal investigator.

## Q1: how many were published?

| | Trials |
|---|---|
| Sampled | 200 |
| Excluded on screening | 7 |
| **Included** | **193** |
| Results paper found | **16 (8.3%, Wilson 95% CI 5.2–13.0%)** |
| Preprint only (not counted, as pre-registered) | 1 (Chyawanprash for health workers, 2021) |
| Results posted in CTRI | not checkable (CAPTCHA) |

- **How they were found.** All 16 came up by searching the CTRI number. The title-word search found no further trial reports among its top hits, only reviews, case reports and conference abstracts. Two trials had a protocol paper as well as a results paper: the RESTORE stroke trial, and a COVID-19 polyherbal trial.
- **Time to publication.** Median **3 years** from registration (range 0–7). RESTORE, the stroke trial, took 7 years, and so did a dental trial.
- **Where they were published.** 6 of the 16 papers are in the *Journal of Ayurveda and Integrative Medicine*, 2 in *Ayu*, and the rest in general medical, dental or neurology journals.
- **COVID-19 trials.** 2020 brought a wave of AYUSH COVID-19 trials: 34 of the 193 are COVID-19 prevention or treatment trials. 5 of those 34 published results (15%), and several others appear only in reviews that list registered trials.

**How to read 8%.** This is "a paper found by registration number or title", so a paper that never cites its CTRI number and has an unusual title would be missed. The share is therefore a floor, not an exact figure. Even a generous allowance doesn't change the picture: **most registered Ayurveda trials have no findable result.**

## Q2: are positive trials more likely to be published?

**Not testable.** To test it you need the results of trials that were *not* published, which in practice means CTRI's results summaries. Those sit behind the CAPTCHA, and ICTRP's listing showed no results flag for any of the 532 trials. As pre-registered, only the descriptive picture is reported:

| Published trials (n=16) | Rater 1 | Rater 2 (blind) |
|---|---|---|
| Positive on the primary outcome | 9 | 7 (+2 "unclear") |
| Null, or only "comparable" to an active drug | 7 | 7 |
| Conclusion favourable to the Ayurveda arm | 14 | 14 |

- **Raters.** Rater 1 was the analysing model and rater 2 a separate Claude model given only the abstracts. Neither is a person. They agreed on 14 of 16 directions. The two disagreements (a prediabetes trial and a COVID-19 pilot) were "positive" against "unclear", because those abstracts give no between-group p-value.
- **Favourable conclusions despite a null result.** **5 of the 7 null trials still concluded favourably**, with phrases like "safe and effective", "equally effective" or "can be considered an alternative". For two of them (a cough syrup and a dental analgesic), being comparable to an active drug may have been the design aim. Without the registered hypotheses that can't be checked.
- **What the 16 can't show.** The split doesn't by itself show publication bias. It shows that published Ayurveda trials are not uniformly positive, and that a null trial can still be written up as good news.

## What this means for readers of the guide

When an Ayurvedic product cites "a clinical trial", there is a good chance that several similar trials were run and never reported. The few that were reported are mostly small, run by the product's maker or an AYUSH institute, and often concluded favourably even when the main comparison was null. This supports how Chapter 7 already grades evidence: trial reports with a single small study stay *yellow* at best. **No herb rating or verdict changes in this PR.** A short "reading Ayurveda trial claims" note is proposed below for the owner to decide on.

## Limits

- The sample is a keyword frame from ICTRP, not CTRI's own Ayurveda category, and completion was inferred from status rather than read.
- Grey literature, theses and the AYUSH Research Portal were not searched.
- The second route only looked at the top 3 title-search hits.
- Both direction graders are models, and so was the screening by title.
- The study should be rerun by someone who can search CTRI directly; see the owner's to-dos.
