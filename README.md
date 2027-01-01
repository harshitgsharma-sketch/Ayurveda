# Living Better with Ayurveda

> **Part 5 of 6 · [Is it actually true?](https://github.com/harshitgsharma-sketch)**, a series that tests popular beliefs with public data. ← [Automobiles](https://github.com/harshitgsharma-sketch/Automobiles) · [Politics](https://github.com/harshitgsharma-sketch/Politics) →

**Like you're 10:** Ayurveda is a very old Indian guidebook for staying healthy: when to sleep, what to eat, how to calm your mind. This guide keeps the useful tips, checks each one against modern science, and tells you honestly which ones science backs, which are mixed and which haven't been tested.

### What the research found

- **The old texts often beat YouTube.** In 8 of 9 contested questions where the classical texts take a view, they were closer to the modern evidence than the YouTube channels.
- **Cure promises are a minority.** About 9% of 8,677 YouTube titles promise a cure, and those titles get about 15% more views.
- **Some famous "Ayurvedic" rules are modern.** The dosha clock, the kitchari cleanse and "water after meals is poison" aren't in the classical texts.
- **The guide corrected itself.** The studies led to a dozen fixes in the chapters, listed in [research/README.md](research/README.md#changes-made-to-the-guide).

---

A practical, holistic guide to improving your life using Ayurveda, India's traditional system of health (*Āyus* = life, *Veda* = knowledge). It links classical principles to modern evidence where evidence exists, and it says plainly where it doesn't.

> **Ayurveda in one sentence:** health comes from living in rhythm with nature (the day, the seasons, the stages of life) and with your own constitution, with strong digestion, clear senses, a settled mind, and a sense of purpose.

---

## How this guide is organised

Each chapter has **micro-fixes** (changes that take 1–15 minutes and can start tomorrow) and **long-term fixes** (structural changes that compound over months and years).

| # | Chapter | What it covers |
|---|---------|----------------|
| 1 | [Foundations](01-foundations.md) | Doshas, Agni, Ama, Ojas, the three gunas, the three pillars of life. A self-assessment of your constitution |
| 2 | [Daily Routine (Dinacharya)](02-daily-routine.md) | An hour-by-hour day, morning rituals, movement, sleep (*Nidra*) |
| 3 | [Food & Digestion (Āhāra)](03-food-and-digestion.md) | The eating rules, six tastes, eating for your dosha, recipes |
| 4 | [Seasons (Ritucharya)](04-seasons.md) | Adjusting life to each season and the transitions between them |
| 5 | [Mind, Senses & Conduct](05-mind-and-conduct.md) | Sattva, breath, meditation, relationships, ethics, purpose |
| 6 | [Long-Term Path](06-long-term.md) | Life stages, Rasāyana (rejuvenation), cleansing, herbs, the four aims of life |
| 7 | [Safety & Evidence](07-safety-and-evidence.md) | What science supports, what it doesn't, and real risks |
| 8 | [Roadmap & Trackers](08-roadmap.md) | A 12-week build-up plan, a habit ladder, and daily, weekly and seasonal check-ins |
| 9 | [Clean Living](09-clean-living.md) | Clothes and footwear, bedding, personal care, kitchen and cookware, cleaning and indoor air: what to replace first and what to avoid |

## The website: Ayurveda Daily

**Live at https://harshitgsharma-sketch.github.io/Ayurveda/site/**

The [`site/`](site/) folder holds an interactive companion built from these chapters and the research in this repository:

- **Today:** a dashboard with the dosha clock, your season (from the textbook calendar or your own city's climate), a habit checklist, a tongue check, a daily "myth or fact", your running self-experiment and herb alerts for your medicines.
- **My type:** a body-type quiz.
- **Learn:** lesson cards for every chapter. Each card shows where its rules come from in the classical texts.
- **Evidence:** every practice with an honest evidence label, linked to full dossiers.
- **Tools:**
  - a herb safety checker (39 herbs × 17 kinds of medicine)
  - "test it on yourself" randomised experiments
  - your local seasons for 50 cities
  - a six-taste meal planner with the classical bad-combination checker
- **Research:**
  - cure language in 8,677 YouTube titles
  - 12 contested questions
  - where the guide's rules come from
  - whether AI chatbots repeat Ayurveda myths
  - channels to study next

It reads the markdown files directly, so **editing a chapter updates the site**. Research data is exported to `site/data/` with `python3 analysis/export_site.py`. Quiz answers, ticks, experiments and medicine choices stay in your browser.

To run it locally, serve the repository root and open `/site/`:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000/site/. GitHub Pages publishes from the repository root, which redirects to `/site/`.

## Research

[`research/`](research/README.md) holds the studies behind the site, each with hypotheses, methods, results and limits. It also lists the corrections they led to in the guide.

## If you only read one page: the 10 highest-leverage habits

These are ranked by **(Ayurvedic importance × modern evidence × ease)**:

1. **Fixed wake and sleep times.** In bed by ~10–10:30 pm, up around sunrise. Regularity is the single biggest "Vata-calming" act. → [Ch. 2](02-daily-routine.md)
2. **Make lunch the main meal**, and keep dinner light and early (2–3 h before bed). → [Ch. 3](03-food-and-digestion.md)
3. **Eat only when hungry, sit down, no screens**, and stop at about ¾ full. → [Ch. 3](03-food-and-digestion.md)
4. **Morning hygiene ritual.** Water, elimination, tongue scraping, brushing. Takes 5 minutes. → [Ch. 2](02-daily-routine.md)
5. **Move daily at about half capacity** (*ardha-śakti*): walk after meals and do some yoga. → [Ch. 2](02-daily-routine.md)
6. **10 minutes of slow breathing or meditation**, twice a day. → [Ch. 5](05-mind-and-conduct.md)
7. **Fresh, warm, home-cooked food** most of the time, with all six tastes over the day. → [Ch. 3](03-food-and-digestion.md)
8. **Oil massage (Abhyanga)** before your shower, 2–7×/week. → [Ch. 2](02-daily-routine.md)
9. **Adjust to the season.** Lighter and warmer food in spring, cooling in summer, grounding and oily in autumn and winter. → [Ch. 4](04-seasons.md)
10. **Live by good conduct** (*Sadvṛtta*): truthfulness, kindness, contentment, service. Ayurveda counts these as medicine for the mind. → [Ch. 5](05-mind-and-conduct.md)

## Guiding principles

- **Like increases like, opposites balance.** If you're hot and irritable, choose cooling. If you're dry and anxious, choose warm, oily and routine. If you're heavy and sluggish, choose light, warm and active.
- **Digestion is the root.** Most problems start with weak or erratic *Agni* (digestive fire).
- **Prevention before cure.** Ayurveda's first goal is to protect the health of the healthy. Treating disease comes second.
- **Small, consistent, and rhythmic beats big and occasional.**
- **Individualise.** No food or habit is good for everyone at every time of life and in every season.
- **Use evidence and common sense.** Keep the timeless lifestyle wisdom. Be careful with herbs and supplements, and never use Ayurveda as a replacement for diagnosis or treatment of serious illness. → [Ch. 7](07-safety-and-evidence.md)

---

*This guide is educational, not medical advice. Talk to a qualified physician (and, if you want, a qualified Ayurvedic practitioner such as a BAMS doctor) before starting herbs or cleanses, especially if you are pregnant, take medication, or have a chronic condition.*
