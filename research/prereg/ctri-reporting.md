# Pre-registration: do finished Ayurveda trials in India report their results?

Written and committed on 2026-12-30, **before any registry record or publication was looked up**. The registry is the Clinical Trials Registry – India (CTRI, ctri.nic.in), run by ICMR-NIMS.

## Questions

1. **Q1 (reporting).** What share of completed Ayurveda trials registered in CTRI have results in the public domain at least two years after completion?
2. **Q2 (publication bias).** Among completed trials whose result can be determined, are trials with a positive result more likely to be published than trials with a null or negative result?

## Access rules (decided before looking)

- Use only what CTRI and the publication databases offer to the public, within their terms. Read the CTRI website's terms or disclaimer first and record what they say about reuse and automated access.
- **No CAPTCHA will be solved or bypassed, by a person on our behalf or by a tool.** No hidden or internal endpoints will be called, and no bulk downloading will be done against terms.
- Order of sources for the trial list:
  1. CTRI's own public search or listing, if it can be used without a CAPTCHA and within its terms.
  2. The WHO International Clinical Trials Registry Platform (ICTRP), which imports CTRI records, if its public search or export can be used without a CAPTCHA and within its terms.
  3. If both are blocked, the study **stops at the protocol**. The report says plainly what blocked it. The owner gets a to-do to request a CTRI or ICTRP data export by email (we contact no one) or to run the search by hand.
- Publications are searched in Europe PMC (its public REST API, whose terms allow programmatic use) and PubMed (NCBI E-utilities). Both are searched by CTRI number, then by title words and the principal investigator.

## Sample

- **Eligible:** interventional trials registered in CTRI whose intervention is an Ayurvedic medicine, formulation or procedure (panchakarma, yoga as part of an Ayurveda protocol counts; yoga alone, Unani, Siddha and homeopathy do not). Recruitment status is "Completed" (or "Closed to recruitment" with a completion date passed), with a completion date on or before 2023-12-31, so every trial has had at least two years to publish.
- If more than 200 trials are eligible, take a simple random sample of 200 (seed 2027). Otherwise take all of them.
- Exclusions: trials withdrawn, terminated before enrolling, or duplicates of another registration.

## Outcomes

- **Published:** a peer-reviewed article, or a results summary posted in CTRI, that reports the trial's primary outcome. The match must use the CTRI number, or the title, intervention and investigator together. Theses, conference abstracts and preprints are counted separately as "grey" and are **not** counted as published for Q1.
- **Result direction** (for Q2): read from the CTRI results summary or the paper's abstract, coded blind to publication venue by two graders (a person or a model, reported as such):
  - **positive:** the primary outcome favoured the Ayurveda arm with p < 0.05, or a single-arm trial reports a "significant improvement";
  - **null or negative:** otherwise;
  - **unknown:** no result available anywhere.
- **Time to publication**: from completion date to first publication.

## Analysis

- **Q1:** the share published, with a Wilson 95% interval. Also the share with any public result (published plus CTRI results summary plus grey), and the median time to publication.
- **Q2:** only trials whose direction is known *without* the publication can enter, which in practice means a CTRI results summary or a thesis. Compare the publication rate of positive vs null/negative trials with Fisher's exact test, one-sided (positive more likely published), α = 0.05. **Q2 is tested only if at least 10 trials in each direction have a known result.** Otherwise it is reported as not testable. Then only the descriptive share of published trials that are positive is given, which cannot show bias on its own.
- Secondary, descriptive: single-arm vs controlled; sponsor (AYUSH institute, university, industry); whether the published primary outcome matches the registered one.

## Decisions fixed now

- Grey literature does not count as published.
- A trial found published only in a journal on a predatory-journal list is still counted as published, and the venue is reported.
- No result here changes a guide verdict or herb rating. It may add a line to 07 about how to read Ayurveda trial evidence, proposed in the PR for the owner to decide.
