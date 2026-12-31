# Ayurvedic herb safety & interaction checker: research notes

Compiled 2026-12-12/13. The data is in `herbs.json` in this folder: 39 entries, 17 drug classes and 19 conditions. The 17 classes include two I added, anticonvulsants and "any oral drug taken at the same time". The 19 conditions include 8 I added.

Grading: green means meta-analysis support or NCCIH/ODS endorsement. Yellow means mixed or low-certainty evidence. Red means no good human evidence, or evidence of harm. For severity, major and moderate are based on human data or a narrow-margin drug. Minor means theoretical, in vitro or animal data only.

## How these were checked

- **LiverTox scores (re-checked 2026-12-30 against LiverTox itself).**
  - The NCBI web pages sit behind a browser check, so the first pass (December 2026) used a mirror for ashwagandha and Tinospora and search snippets or secondary tables for the rest, marked "verify".
  - On 2026-12-30 every herb was checked against the LiverTox book in NCBI's open-access Literature Archive (`livertox_NBK547852.tar.gz`, 1,394 monographs, last modified 2026-12-01), which NCBI offers for download. `analysis/herbs/livertox_check.py` reads each monograph's title, its "updated" date and the likelihood score verbatim, and searches every monograph for each herb's Latin and common names, so "not listed" now means checked. Results: `analysis/herbs/livertox_check.json`.
  - No "verify" marks remain. Changes are in the table below.
- **PubMed IDs.** All were checked against NCBI E-utilities.
- **MSKCC links.** Confirmed live for ashwagandha, turmeric, triphala, ginger, licorice, guggul, neem, fenugreek, nigella-sativa, bitter-melon, cinnamon and garlic. Other MSKCC slugs could not be checked because the site rate-limited me, so I did not cite them.
- **Drugs.com links.** Not verified, because the site returns 403 to bots.
- **Rasa/guna/virya/vipaka.** Written from the API and Bhavaprakasha Nighantu (BPN) as commonly cited, not checked page by page. Shilajit, senna, bryophyllum, safed musli, punarnava and kalonji are marked uncertain. Check every entry against the API volume before publishing.

### LiverTox ratings: before and after the 2026-12-30 check

| Herb | Before | After (LiverTox, monograph date) | What changed |
|---|---|---|---|
| Turmeric | A (verify) | A (Turmeric, 16 Jun 2025) | Confirmed; "verify" cleared |
| Brahmi | not listed (Bacopa) | Bacopa E; gotu kola (Centella) C (both 24 Apr 2024) | Both plants called "brahmi" have monographs; gotu kola is a probable rare cause |
| Ginger | not listed (verify) | E (10 Feb 2024) | Monograph exists: unlikely cause |
| Licorice | not listed | E (20 Mar 2023) | Monograph exists: unlikely cause (its blood-pressure and potassium warnings stay) |
| Guggulu | not listed (verify) | not listed (confirmed) | Only mention is "salai guggul" as another name for Boswellia (E), a different plant |
| Neem | not listed (verify) | C, neem oil (Margosa Oil, 5 Feb 2020) | **Stronger**: probable rare cause; deaths in young children who swallowed the oil |
| Kalonji | not established (verify) | E (Black Cumin Seed, 27 Apr 2023) | Unlikely cause |
| Gymnema | D (verify) | D (28 Oct 2024) | Confirmed |
| Gokshura | not established (verify) | E* (Tribulus, 8 Aug 2022) | Unproven but possible at high doses or with liver disease |
| Moringa | not listed | D (15 Jul 2024) | **Stronger**: possible rare cause (one published case) |
| Kaunch (mucuna) | not listed | not listed (levodopa: E, 25 Oct 2021) | No Mucuna monograph; its active drug is rated E |
| Bhasmas | n/a | n/a (arsenic: A at high doses, 25 Jul 2017) | No Ayurveda monograph; arsenic monograph cites Ayurvedic medicines |

Unchanged and confirmed with dates: ashwagandha B (3 Dec 2024), guduchi A (27 Jun 2025), fenugreek E (29 Jan 2018), bitter melon E (20 Mar 2023), cinnamon D (1 Jul 2026), aloe B (24 May 2022), senna D (1 Apr 2020), sarpagandha "not listed" (reserpine E, 21 May 2018). The other 19 herbs have no monograph and are not named in any.

### Heavy metals in metal-based (rasa śāstra) products

Nine published studies are now in `herbs.json` (`heavy_metal_studies`) and shown on the herb checker. The core numbers:

- **Saper 2008 (JAMA), 193 products bought online:** 20.7% held lead, mercury or arsenic; rasa śāstra products 40.6% against 17.1% for herbal-only ones. Every metal-containing product exceeded a daily-intake standard.
- **Mikulski 2017, 252 samples from a US poisoning cluster:** lead in 65%, mercury in 38%, arsenic in 32%.
- **Mehta 2017, Ludhiana:** 73 of 75 lead-poisoned patients with unexplained abdominal pain had taken Ayurvedic medicines; five medicines held 14–34,950 ppm lead.
- **CDC 2012:** six pregnant women in New York with blood lead 16–64 µg/dL; medicines up to 2.4% lead.
- Also Saper 2004, Breeher 2015, Hore 2022, Duggal 2023 (ras-family medicines up to about 4–10% Hg, Pb or As) and Bolan 2016 (added mineral lead is more bioavailable).

### Ayush pharmacovigilance

India's pharmacovigilance programme for Ayurveda, Siddha, Unani and Homoeopathy drugs publishes only totals, through Lok Sabha replies:

- 38,539 misleading advertisements reported by August 2024 (PIB 2043756).
- The Ayush Suraksha portal logged 10,269 misleading advertisements and 216 suspected adverse drug reactions from 30 May 2025 to March 2026 (PIB 2243077).

Report-level adverse-reaction data are not public, so they cannot be analysed here. A 2015 hospital study (52 confirmed reactions, 1.14% of patients, 44% after Panchakarma) and a 2026 study of 2,005 misleading diabetes adverts are included as published sources.

## Hypothesis verdicts

**H1. Clinically important interactions cluster in anticoagulants, diabetes drugs, thyroid hormone and antihypertensives. PARTLY SUPPORTED.**
- Diabetes drugs (7 moderate-or-major entries) and anticoagulants (5) do lead the count.
- The **major** interactions are elsewhere. Of the 9 rated major, none involve anticoagulants or diabetes drugs:
  - potassium loss with digoxin and diuretics (licorice)
  - levodopa (mucuna, sarpagandha)
  - MAOIs and antidepressants (sarpagandha, mucuna)
  - phenytoin (shankhpushpi syrup, a clinically observed loss of seizure control)
  - CYP3A4/P-gp induction (garlic cut saquinavir exposure by 51%)
- Digoxin has 6 moderate-or-major entries (licorice, senna, aloe, castor, sarpagandha, bryophyllum).
- Thyroid has only 2 moderate entries (ashwagandha, guggulu).
- Revised H1: the frequent interactions are glucose and bleeding, which are common but usually mild. The dangerous ones are potassium and digoxin, levodopa, CYP inducers and inhibitors (piperine, garlic, guggul) and narrow-margin drugs (phenytoin, tacrolimus).

**H2. Culinary doses of turmeric, ginger, garlic and cinnamon carry negligible interaction risk. SUPPORTED, with three caveats.**
- Every interaction found involved supplements.
- In healthy volunteers, ginger at 3.6 g/day did not change INR.
- Caveat 1: transplant patients on tacrolimus. There are two case reports involving turmeric, one of them turmeric with curry and ginger. Advice: keep intake stable.
- Caveat 2: cassia cinnamon. About 1 tsp a day can exceed the coumarin TDI (0.1 mg/kg), and most "dalchini" sold in India is cassia.
- Caveat 3: "golden milk" made with turmeric+piperine capsules is not culinary.

**H3. Giloy liver injury (India 2021–22) is a real signal, not just misidentification. SUPPORTED.**
- LiverTox now rates Tinospora **A** (well established, more than 50 cases).
- In the Mumbai series, the plant samples were confirmed as *T. cordifolia* by microscopy, HPTLC and DNA barcoding (Nagral 2023, PMID 36950495). The two commercial products could not be tested.
- The multicentre series (Kulkarni 2022) reported 4 deaths and 2 transplants.
- Misidentification as *T. crispa* remains a separate, real problem. The AYUSH rebuttal (Panneer Selvam 2023) argued misidentification but tested nothing.

**H4. Mucuna + levodopa is major. SUPPORTED.**
- Mucuna seed *is* levodopa (3–7%), and the amount per product varies widely.
- Taking it with levodopa adds an unknown extra dose. That risks dyskinesia, psychosis and dopamine dysregulation, and stopping abruptly risks a crisis.
- By the levodopa label, it is also major with non-selective MAOIs.
- The RCTs (Katzenschlager 2004, Cilia 2017) show it works as a levodopa source, which is exactly why combining it with levodopa is risky.

**H5. Licorice above about 100 mg glycyrrhizin a day causes pseudo-hyperaldosteronism. SUPPORTED, but the threshold is not a hard line.**
- EU SCF (2003) and JECFA (2005) judged 100 mg/day unlikely to harm *most* adults, and both say sensitive people react below it.
- Most cases involve more than 400 mg/day. Risk is higher with hypertension, diuretics or steroids, oral contraceptives, heart or kidney disease, and in older people.
- Root content is 2–9% glycyrrhizin, so 1–5 g of mulethi powder can supply 20–450 mg.

**H6. Ashwagandha has documented thyrotoxicosis and liver injury cases. SUPPORTED.**
- Liver: LiverTox upgraded it from C to **B** in Dec 2024. Injury is cholestatic, starts 2–12 weeks in, more than 20 cases are published, and fatal cases occurred mainly with pre-existing liver disease.
- Thyroid: there are case reports of thyrotoxicosis and painless thyroiditis (2005, 2022, 2024), and an RCT that raised T3/T4.
- Denmark banned it in supplements (DTU 2020 assessment).

## Surprises worth putting in the guide

1. **Shankhpushpi and phenytoin.** A 1992 clinical observation (PMID 1548901) found loss of seizure control. It is the best-documented herb–antiepileptic interaction here, and shankhpushpi syrups are sold for children.
2. **Black pepper and piperine work as a real "drug booster".** Human PK studies show raised phenytoin, propranolol and theophylline levels. India even sells a rifampicin+piperine combination. The "yogavāhī" idea is pharmacologically true, and that is the risk.
3. **Guggulipid lowered propranolol and diltiazem levels** in humans. In the JAMA 2003 RCT it also *failed* to lower LDL.
4. **Garlic supplements are a CYP3A4/P-gp inducer**, with a 51% drop in saquinavir. This is not just a bleeding herb.
5. **Bitter lauki is not karela.** Bitter bottle-gourd juice (cucurbitacin) has killed people in India, while karela's own risks are hypoglycaemia and G6PD haemolysis from the seeds.
6. **Turmeric's LiverTox score has risen to A**, with HLA-B*35:01. Health Canada warned in 2025.
7. **Bryophyllum contains bufadienolides**, which act like cardiac glycosides. There are no human trials for stones. The YouTube "dissolves gall stones" claim is unsupported.
8. **Moringa root and bark are abortifacient**, though the leaves are good food.
9. **Most "brahmi" uncertainty is about identity**: Bacopa versus Centella (gotu kola has LiverTox cases). Shankhpushpi has the same problem across three genera.

## Gaps and uncertainty

- These are not established: moringa–levothyroxine, shatavari–estrogen, punarnava/gokshura–lithium, and most CYP flags. All are theoretical.
- The LiverTox letters for turmeric, aloe, senna, cinnamon, gymnema and fenugreek need a manual check on the live pages.
- No Indian pharmacovigilance (AYUSH PV programme) data was used.
