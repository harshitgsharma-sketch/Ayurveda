# Part C: Food database for a six-taste meal planner

Files:
- `foods.json`: 139 foods and 34 viruddha entries, plus the list of the 18 CS26 types
- `foods_src.txt`: editable pipe-delimited source
- `mk_foods.py`: builds the JSON

## Schema
```
{meta:{count, dosha_scale, seasons, sources:{key: full citation}, caveat},
 viruddha_types_CS26:[18 names],
 foods:[{id,name,hindi,group,rasa:[sweet|sour|salty|pungent|bitter|astringent],
         virya:heating|cooling, vipaka:sweet|sour|pungent, gunas:[...],
         dosha:{v,p,k ∈ -1,0,+1}, seasons_good:[...], seasons_avoid:[...], notes, source:[keys]}],
 viruddha:[{type, pair:[idA,idB], reason, source:[...]}]}
```
- Food groups and counts: vegetable 26, fruit 20, spice 18, grain 15, pulse 12, animal 9, nut_seed 8, dairy 8, beverage 8, condiment 5, oil 5, sweetener 5.
- Season ids: shishira, vasanta, grishma, varsha, sharad, hemanta. These match the output of Part A, so the planner can filter by the user's *computed local* ṛtu.
- In viruddha pairs, ids that start with `@` and the id `any` are conditions, not foods (time, cooking, sequence). The planner should check only pairs where both ids are real food ids.

## How the properties were compiled (read before shipping)

- **Classical (pre-1600) foods:**
  - rasa, virya and vipaka follow **Bhāvaprakāśa Nighaṇṭu** (BP) and **Charaka Sū 27** (*Annapānavidhi*, CS27). The "best of class" statements (raktaśāli rice, mudga, saindhava salt, āmalakī, drākṣā, cow ghee, sesame oil, goat meat) are CS27's.
  - I compiled these from knowledge of the texts. I did **not** re-read each verse online in this session.
- **Dosha scores** (V/P/K: −1 pacifies, 0 neutral, +1 aggravates) mostly follow the **Lad tables**, i.e. the Ayurvedic Institute's *Food Guidelines for Basic Constitutional Types* (from *Ayurvedic Cooking for Self-Healing*). The public ayurveda.com URL for that table now returns 404. Copies exist on Scribd and a Shopify CDN PDF, which I did not use as an authority. **Before release, a vaidya should review all 139 rows.**
- **Post-Columbian and modern foods** (tomato, potato, chili, maize, coffee, quinoa, tofu, etc.) have **no classical entry**. Their values follow Lad and are marked `source:["Lad"]`.
- **FSSAI "Ayurveda Aahara" Regulations 2022:**
  - These are *regulatory*. Schedule A lists the authoritative books (about 71 titles, from Abhinava Chintāmaṇi to Yogaratna Samgraha, incl. Charaka, Bhāvaprakāśa).
  - Schedule B is filled by the 2025 FSSAI list of category-A preparations (reported as 22 preparation categories).
  - The regulations **do not provide rasa/virya tables**, so they are **not a source for food properties**. Cite them only to say "FSSAI recognises these classical books as authoritative". This was verified via search results (FSSAI order PDF, PIB, Vikaspedia). I couldn't open the full enclosure.
- **Season suitability:** from CS Sū 6 (ṛtucaryā diet lists; see guide Ch. 4), plus virya/dosha logic:
  - heating + Kapha-reducing foods → Hemanta, Śiśira, Vasanta
  - cooling + Pitta-reducing foods → Grīṣma, Śarad
  - raw, cold or heavy foods → avoid in Varṣā

## Noted disagreements (also in each `notes` field)

| Food | Disagreement |
|---|---|
| Honey | Classical texts (CS/BP) call honey **sheeta** (cooling) with kaṣāya anurasa; Lad lists it as **heating**. Everyone agrees: never heat it, never mix it with equal ghee or hot water. The JSON uses heating (Lad) for planner logic. |
| Clove | BP: **sheeta** despite the pungent taste. Lad: heating. JSON: cooling (BP). |
| Ragi | Not in BP. Modern authors are split on cooling vs heating. |
| Banana | Lad: **sour vipaka** (hence a Pitta caution). Others: sweet. |
| Spinach | BP: vātala and sheeta. Lad: Pitta caution (oxalate/sour aftertaste). |
| Eggplant | BP: Vata-Kapha-hara. Lad: avoid for Vata (nightshade). |
| Sprouts | CS26.84 and BP call virūḍhaka **heavy and vidāhi**, and list them in viruddha pairs with meat and milk. The modern "sprouts are light/raw-food" view disagrees. |
| Kitchari | Classical *kṛśarā* is **guru, Kapha-Pitta-increasing** when thick. The modern "light reset meal" framing is a thin, spiced, ghee-light version. |
| Radish | Young radish is tridoṣahara; mature radish aggravates all three (CS27/BP). The JSON gives the young form. |
| Yogurt | CS Sū 7 rules: not at night, not heated, not in Vasanta/Grīṣma/Śarad. Lad: fine for Vata. |
| Coriander, pointed gourd | Virya is reported differently across nighaṇṭus. |
| Coffee, tea, alcohol | No classical food entries. Madya is covered in CS Ci 24, where it is the opposite of ojas. The modern cancer evidence for alcohol overrides any "small amount is good" reading. |
| Poha (pṛthuka) | BP: guru. Common modern view: light. |
| Nutmeg | Culinary pinch only (myristicin toxicity at gram doses). |

## Viruddha āhāra: 18 types (CS Sū 26, verified on carakasamhitaonline.com)

**Specific pairs (26.82–84):**
- fish + milk (opposed virya; vitiates blood)
- meats of domestic, marshy or aquatic animals + honey / sesame / jaggery / milk / black gram / radish / lotus stalk / sprouted grain
- radish or garlic followed by milk
- sour fruits or liquids + milk
- kulattha, māṣa, niṣpāva + milk
- pāyasa followed by mantha
- honey + hot water
- **honey + ghee in equal parts**
- honey + rainwater in equal parts

**The 18 types (26.86–101):**

| # | Type | Verse | Classical example |
|---|---|---|---|
| 1 | deśa (place) | 88 | dry/sharp food in arid land; unctuous/cold food in marshy land |
| 2 | kāla (time) | 89 | cold/dry food in winter; pungent/hot food in summer |
| 3 | agni | 90 | food that does not suit the person's agni |
| 4 | mātrā (dose) | 90 | honey and ghee in equal quantity |
| 5 | sātmya | 91 | sweet/cold food for someone habituated to pungent/hot food |
| 6 | doṣa | 91–92 | food or drug with the same qualities as the aggravated dosha |
| 7 | saṃskāra (processing) | 92 | peacock meat roasted on a castor stick; heated honey |
| 8 | vīrya (potency) | 93 | sheeta + ushna combined |
| 9 | koṣṭha (bowel type) | 94–95 | mild purgative for a hard bowel and vice versa |
| 10 | avasthā (state) | 96 | Vata-increasing food after exertion; Kapha-increasing food for the sleepy |
| 11 | krama (sequence) | 97 | eating before passing stool/urine, or without appetite |
| 12 | parihāra | 98 | hot things after pork |
| 13 | upacāra | 98 | cold things after ghee |
| 14 | pāka (cooking) | 99 | bad fuel; under-, over- or burnt cooking |
| 15 | saṃyoga (combination) | 99 | sour + milk |
| 16 | hṛdaya | 100 | unpleasant food |
| 17 | sampat | 100 | immature, overripe or spoiled food |
| 18 | vidhi | 101 | eating without privacy or against the rules |

- The site's table attaches the 26.98 examples (hot things after pork; cold things after ghee) to parihāra and upacāra. Some translations swap them.
- **26.106 (exceptions):** viruddha harms less with habituation (sātmya), small quantity, strong agni, youth, oleation, exercise and strength.
- **Modern additions** (Lad and the guide), flagged as non-CS: milk + banana, milk + yogurt, melons with anything, fruit right after a heavy meal.
- **Evidence:** essentially none in trials. Keep the guide's red badge ("little direct evidence; mostly harmless to follow").

## Planner use

Score a meal by:
- the union of rasa across its foods (target: all 6)
- Σ dosha scores against the user's vikriti
- the season filter
- any viruddha pairs present (warn only; never block)
