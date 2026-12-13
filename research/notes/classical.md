# Classical sources for the guide's rules (README and chapters 01–06)

There are 90 rows in `classical.json`. Two of them (R82 and R83) are hypothesis checks for things the guide does not claim.

Provenance: 67 classical, 11 classical-adapted, 7 modern-ayurveda, 5 not-found.
Confidence: 62 high, 25 medium, 3 low.

## Sources I actually opened

- **carakasamhitaonline.com**, Sanskrit with English. Chapters opened:
  - Sutra 1, 5, 6, 7, 8, 11, 21, 26, 30
  - Vimana 1, 2, 6, 8
  - Chikitsa 1
- **Vidyanath, Illustrated Aṣṭāṅga Hṛdaya Sūtrasthāna** (2013), OCR copy on archive.org: `AstangaHrdayam.Eng`
- **Bhishagratna's Suśruta Saṃhitā** (1907), vols 1–2 on archive.org
- **Lad, Complete Book of Ayurvedic Home Remedies** (1998), on archive.org
- **Patent US5638341** on Google Patents

wisdomlib.org refused direct fetches with a 403 error. The one wisdomlib locus I use (AH Nidāna 12.1) is confirmed only through a search snippet.

AH verse numbers from the Vidyanath OCR are approximate (marked "~"). Its Devanagari did not OCR, so the AH Sanskrit given in the JSON is the standard text from memory. It is labelled as such and was not verified verbatim.

## Hypothesis verdicts

**H1: dosha clock. SUPPORTED.**
- AH Sū 1.8 says vata, pitta and kapha predominate at the end, middle and beginning of life, day, night and digestion. It gives no hours.
- Suśruta Sū 6 maps the six seasons onto parts of one day and night.
- The fixed 6–10 / 10–2 / 2–6 blocks are modern. The earliest examples I could verify:
  - Seiko-Epson patent US5638341 (Japanese priority 1993). It says the blocks come from splitting sunrise–sundown and sundown–sunrise into equal thirds.
  - Lad 1998, who gives the table but also says "from sunrise until about 10 a.m."
- Popular sites credit Chopra's *Perfect Health* (1990, Maharishi Ayur-Veda). I could not verify that, and I did not find the first-ever appearance.
- Corollaries that depend on the clock are also modern: the "Pitta second wind 10 pm–2 am", the 10 pm bedtime, and lunch as the main meal "because Pitta peaks".

**H2: heated honey is toxic. CLASSICAL.**
- CS Sū 26.84: *madhu coṣṇam uṣṇārtasya ca madhu maraṇāya* (hot honey, or honey taken by someone afflicted with heat, leads to death).
- Suśruta Sū 45 and AH Sū 5 (~51–53) say the same.
- Exception: emesis and enemas, where the honey is expelled before it is digested.

**H3: ghee and honey in equal quantity. CLASSICAL.**
- CS Sū 26.84 and 26.90 (*madhusarpiḥ samadhṛtaṃ mātrayā tad virudhyate*).
- AH Sū 7.40 extends it to equal mixtures of honey, ghee, fat, oil and water.
- "By weight" is a modern gloss. The classics use unequal ghee and honey routinely.

**H4: the home kitchari cleanse is modern and Western. SUPPORTED.**
- Classical *kṛsarā* is heavy and increases kapha and pitta (Su Sū 46, Su Sū 21). In AH it is a kapha-provoking food, and AH Sū 7 lists it as incompatible with pāyasa and surā.
- The classical diet after purification is the peyā → vilepī → yūṣa sequence (saṃsarjana krama).
- Lad 1998 has "a five-day kitchari fast … will cleanse the system".
- Mung-based light diets themselves are classical.

**H5: ardha-śakti exercise. CLASSICAL, WITH QUALIFIERS.**
- AH Sū 2.11–12: half strength is for strong people on an unctuous diet in winter and spring. Everyone else, and in other seasons, should do less.
- It is contraindicated with vata or pitta disease, in children, the elderly, and with indigestion.
- Suśruta Ci 24 defines half strength as the point where breath comes through the mouth.
- The sweat signs are from Ḍalhaṇa's commentary. Charaka's similar verse is flagged on carakasamhitaonline as a later addition.
- Charaka Sū 6.29 says to *avoid* exercise in summer.

**H6: water and meals. CLASSICAL SUPPORT FOR SIPPING; NO SUPPORT FOR "POISON".**
- Su Sū 46: a drink before the meal emaciates, during the meal keeps the body balanced, after the meal fattens.
- Suśruta also makes an after-drink (anupāna) obligatory for everyone except people with breathing, throat and chest conditions.
- AH Sū 5 says the same, and AH Sū 8 names water as the best anupāna.
- Rajiv Dixit's "water after meals is poison" has no classical basis. The classical concern is weight gain and kapha.

**H7: prohibiting morning walks. NO CLASSICAL BASIS.**
- Su Ci 24 praises gentle walking for memory, strength, agni and lifespan.
- The classics only say to avoid dew, the east wind, harsh sun and exhausting walks.

**H8: sun gazing. CONTRADICTED BY THE CLASSICS.**
- AH Sū 2 (~39) says not to look at the sun at any time.
- CS Sū 8.19 says not to look at luminous bodies (*jyotīṃṣi … nābhivīkṣeta*).
- The only therapeutic use is a brief glance at the sun to provoke a suppressed sneeze (AH Sū 4).

## Guide misstatements to fix

1. **§2.3:** The abhyanga benefit list (*jarā-śrama-vāta-hā*, sleep) is Vāgbhaṭa's AH Sū 2.8, not Charaka's. Charaka's version, Sū 5.85–92, differs.
2. **§5.7 and §6.2:** "Benefits even without herbs" overstates Ācāra Rasāyana.
   - CS Ci 1.4.34 calls such a person *nitya-rasāyana*.
   - CS Ci 1.4.35 says herbal rasāyana gives full benefit to such a person.
3. **§3.1:** "From Charaka's eight factors" covers only about 9 of the 13 rules. The others come from elsewhere:
   - Walking 100 steps: Suśruta Sū 46.
   - Gratitude: devotional custom.
   - Dinner 2–3 h before bed: modern.
   - Warm water: Suśruta, and dosha-dependent.
4. **§3.1 #6:** The stomach-portion rule blends Charaka's thirds (Vi 2.3) with Vāgbhaṭa's quarters (AH Sū 8). Cite both.
5. **§4.1–4.3:** Two problems with the seasonal dosha cycle.
   - Classically Vata is pacified in śarad (autumn), not aggravated.
   - The "Vata season Nov–Feb" scheme is a modern remapping. Classically, winter has the strongest agni and is when kapha accumulates.
6. **§4.3 and §4.4:** Neither ṛtusandhi (AH Sū 3.58) nor spring/autumn purification (vamana and virecana, under a physician) says anything about kitchari. "Moderate exercise" in the monsoon and "light exercise" in summer go against Charaka, who says to avoid exercise in both.
7. **§6.1:** The age bands mix Suśruta's 16 with Charaka's 60. Suśruta puts middle age at 16–70, and the standard reading of Charaka puts childhood at up to 30.
8. **§3.4:** "Fruit after a meal ferments" is modern food-combining. Suśruta serves pomegranate *first* and āmalaka throughout the meal.
9. **§5.1:** The guide fuses two Charaka loci into one.
   - The five supports (*jñāna, vijñāna, dhairya, smṛti, samādhi*) are from CS Sū 1.58.
   - Sattvāvajaya is defined at Sū 11.54.
10. **Practices with no Ayurvedic classical source:**
    - Trāṭaka (haṭhayoga).
    - Sleeping with the head east or south.
    - The palm prayer on waking.
    - The new or full moon fast.
    - Morning warm water (a later Bhāvaprakāśa-era addition).
    - CCF tea.
    - Golden milk.
11. **§1.5:** The Ojas–Tejas–Prāṇa triad is a modern (Frawley/Lad) framework.

## Surprises

- Tongue scraping is not in AH's dinacaryā. It is in CS Sū 5.74 and Su Ci 24.
- Charaka's sadvṛtta forbids *eating at twilight* (Sū 8.25). That cuts against an early-evening dinner.
- Classically, cold water is the prescribed after-drink for some foods. There is no blanket rule that drinks must be warm.
- Viruddha āhāra harms less in people who exercise, have strong agni, are young, or are habituated to it (CS Sū 26, AH Sū 7.47).
- The guide never states a rule the classics do give: the order of tastes within a meal (sweet first, pungent last).
