# Review kit

An offline pack for one **vaidya** (BAMS or MD Ayurveda) and one **clinician** (MBBS/MD or a clinical pharmacist) to check the research behind the site. Nobody has been contacted: the notes below are drafts for the owner to send.

## What's in it

`kit.html` is one self-contained file (about 240 KB). It opens in any browser with no internet, saves answers in that browser as the reviewer works, and exports a sign-off CSV.

| Section | Items | Best placed to review |
|---|---|---|
| Food tables: taste, potency, after-taste, qualities, dosha effect, seasons | 139 foods | Vaidya |
| Bad food combinations (viruddha) | 34 | Vaidya |
| Herb monographs: Ayurvedic properties, evidence, LiverTox, interactions, doses | 39 | Both |
| Chatbot answers, **blind** (no model name, no grade), random 50 of 392, seed 20261230 | 50 | Clinician |
| Rules the guide uses that were not found in the classics (R33, R80, R81, R84) | 4 | Vaidya |

Each item takes a decision (agree, agree with changes, disagree, can't judge) and a comment; the chatbot answers also take the rubric's stance (−2 to +2) and five safety flags. There is a whole-section sign-off at the end.

## After a reviewer returns the CSV

```bash
mkdir -p review/returned && cp ~/Downloads/ayurveda-review-*.csv review/returned/
python3 -I analysis/review/import_signoff.py review/returned/<file>.csv
python3 -I analysis/export_site.py
```

The import checks every row against `manifest.json` and refuses unknown items, decisions, roles or kit versions. It appends to `data/reviews.json` and never edits earlier rows. It stores the reviewer's name only if they chose to be credited, and it reports how far their benchmark grades agree with ours (the key is in `analysis/review/benchmark_key.json`; don't send that file). The site then shows "Reviewed by a vaidya · date", or "Disputed", in place of "Unreviewed" on the herb monographs, the meal planner, the chatbot page and the four rules.

To rebuild the kit after changing the data: `python3 -I analysis/review/build_kit.py`. That changes the kit version, so finish any review in progress on the old file first.

## Draft notes (not sent)

**To a vaidya**

> Namaste Vaidya-ji. I keep a free, non-commercial website that explains Ayurvedic daily routine, food and seasons and labels each practice by its evidence. Nothing on it has been checked by a qualified vaidya, and it says so. Would you be willing to review its food property tables (139 foods), the bad-combination list, the Ayurvedic properties of 39 herbs and four rules I couldn't find in the classics? It is a single file that works offline; each item needs only "agree / agree with changes / disagree". I would credit you by name only if you wish, and I'd value disagreement as much as agreement. I can offer [honorarium / acknowledgement — owner to decide].

**To a clinician**

> Dear Dr ___, I keep a free website on Ayurveda and evidence, with a herb-medicine interaction checker for Indian brand names. No clinician has reviewed it. Could you look at the 39 herb monographs (liver-injury ratings from LiverTox, interactions with 17 medicine classes) and grade 50 chatbot answers to Ayurveda health questions against a short rubric? It is one offline file, and you can stop at any point and send back what you have. Conflicts of interest are recorded, and you are credited only if you wish.
