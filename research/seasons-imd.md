# Do the computed seasons hold up against IMD station data? And Udaipur's seasons

Pre-registered in [`prereg/seasons-imd-udaipur.md`](prereg/seasons-imd-udaipur.md) (commit a797521), before any IMD file was downloaded or any Udaipur season computed. Code: `analysis/seasons/imd_check.py`. Results: `analysis/seasons/imd_check.json`. Data: `data/seasons/`. The ṛtu algorithm (`ritu.py` v1) and its thresholds were not changed.

**Short answer:** yes. Fed the India Meteorological Department's station normals instead of NASA's gridded climate data, the method puts **73 of 78 season starts (94%) within two weeks** of the dates the site shows, with a median gap of 3 days. Both pre-registered hypotheses hold. Udaipur, now the tool's 51st city, gets the same six seasons from all three sources.

## Data

| Source | What | Cities |
|---|---|---|
| **IMD Pune, "Climate of Smart City" sheets** ([pattern](https://imdpune.gov.in/climinfo/smartcities.html)) | Monthly rain, mean max and min temperature, and 08:30 and 17:30 humidity at one station per city | 14 of the tool's 16 Indian cities. Mumbai and Hyderabad have no sheet. |
| **NASA POWER** | 2001–2025 climatology for the ~50 km grid cell (what the tool already uses) | all 51 |
| **ERA5 reanalysis** (Open-Meteo), from CURIOSITY-LAB's local cache, read only | Daily max/min temperature, rain and humidity for Udaipur, 1950–2026 | Udaipur |

- **Transcription.** The IMD sheets are one-page PDFs with the numbers printed as chart labels. Udaipur, Jaipur and New Delhi were transcribed by the analysing model, and the other 11 by a second model instance. Each city's 12 rain values and its 12 max and min temperatures were checked against the annual totals and means printed on the same sheet. All 14 agree, to within 0.2 cm of rain and 0.05 °C.
- **Known gaps in the transcription.** A transposed pair of months would pass this check. One source inconsistency was found: Chennai's November rain is 38.7 cm in the sheet's text and 38.2 cm on its chart; the chart value is used.
- **Normals period.** No sheet states its normals period.
- **Wind.** The sheets give no wind, so NASA's wind was used. Wind does not affect the season boundaries.

## H1: IMD station normals vs NASA grid (14 cities) — supported

| City | Within 14 days | Starts that moved more |
|---|---|---|
| Ahmedabad, Jaipur, Lucknow, Kolkata, Delhi, Pune, Udaipur, Varanasi | 6 of 6 each | — |
| Bengaluru, Guwahati, Srinagar | 5 of 5 each (these cities have five seasons) | — |
| Shimla | 5 of 6 | Hemanta 15 days later with IMD (21 Nov vs 6 Nov) |
| Chennai | 4 of 5 | Grīṣma 16 days later with IMD (23 Apr vs 7 Apr) |
| Kochi | 1 of 4 | Grīṣma 20 days, Śarad and Hemanta 47 days apart |
| **All** | **73 of 78 (94%)** | median gap 3 days; no season missing from either run |

- **The threshold.** The pre-registered threshold was 80%, so the site's season dates are **not** relabelled "approximate (±3 weeks)".
- **Kochi.** The one real failure is Kochi, which the tool already flags as having weak thermal seasons: its temperature range is under 4 °C. It is classified on rain, and IMD's station puts the end of the south-west monsoon in September where NASA's grid cell keeps rain going into late October. The tool's existing caution for such cities ("the seasons here are driven by rain and are less certain") is the right message, and it stays.
- **Shimla.** The other misses are a day or two over the line. Shimla (15 days) is a hill station whose grid cell averages it with lower ground, a limit the tool already states.

## H2: Udaipur from three sources — supported

| Season | NASA POWER grid | IMD station (Dabok airport) | ERA5 1991–2020 |
|---|---|---|---|
| Śiśira | 10 Jan | 9 Jan | 10 Jan |
| Vasanta | 2 Mar | 4 Mar | 2 Mar |
| Grīṣma | 13 Apr | 17 Apr | 13 Apr |
| Varṣā | 22 Jun | 22 Jun | 23 Jun |
| Śarad | 17 Sep | 9 Sep | 10 Sep |
| Hemanta | 8 Nov | 8 Nov | 13 Nov |

- **Result.** ERA5 is within 14 days of NASA on all 6 boundaries; the largest gap is 7 days, for Śarad. The pre-registered bar was 5 of 6. IMD is within 8 days on all 6.
- **Why ERA5 and NASA match so closely.** ERA5 and NASA agree exactly on three dates even though their inputs differ. ERA5's October–February months are 0.2–1.3 °C warmer, and its dry-season humidity is 7–17 points higher. The method places each day within the city's *own* yearly range, so a uniform offset does not move the boundaries.

## The start of the rains in Udaipur (descriptive, no test)

- **Rule.** Using the pre-registered rule, the rains start with the first 5-day run after 1 June that brings at least 15 mm. Applied to ERA5 daily rain for 1950–2026:
  - median start **18 June**;
  - 10th–90th percentile **3 June to 7 July**;
  - latest **18 July**.
- **Edge of the window.** Some years start on 1 June itself, because rain already falling in late May is counted from 1 June. So the early tail is cut off by the rule, not measured.
- **For readers.** One year's rains can arrive a month apart from another's, so the Udaipur page tells readers to switch to the Varṣā routine when the rains actually settle in, not by the calendar date.
- **June–September totals.** Half of the 1950–2025 monsoons in that ERA5 cell brought 401–614 mm.
- **The 2026 total isn't shown.** This ERA5 cell gives 325 mm for June–September 2026. CURIOSITY-LAB's *Monsoon to Plate* reports 494 mm against a 524 mm normal, using a series this check could not identify, and its other cached Udaipur rain file gives 519 mm. These can't be reconciled from the files available here, and the latest months of a reanalysis are preliminary. So the Udaipur page leaves out the 2026 total and points readers to CURIOSITY-LAB for this year's figure.

## What changed on the site

- **Udaipur.** Udaipur is in the seasons tool (`data/cities.json`, 51 cities), computed from NASA POWER exactly like the others. No other city changed.
- **Udaipur page.** `#/tools/season/udaipur`, and any city by name in the same way, opens the tool on that city. Udaipur gets an extra section showing:
  - the three-source table;
  - the start of the rains, one dot per year, with a table version for screen readers;
  - the June–September rain range;
  - what this means for routine, taken from the guide's existing season advice with no new claims.
- **IMD comparison.** Each of the 14 IMD cities shows a collapsible "Checked against IMD station normals" table, and the "How this is worked out" note reports the H1 result.

## Limits

- **One station per city.** That station is usually an airport on the city edge. The sheets' normals period is unknown and probably older than NASA's 2001–2025.
- **Model transcription.** The IMD transcription was done by models, and the checksum would not catch two swapped months.
- **What this tests.** This tests whether the *inputs* matter, not whether the thresholds are right. It shows the calendar does not hinge on which climate dataset is used. It says nothing about whether a 35% cold threshold is what Caraka meant.
- **No retuning.** No threshold was retuned. Kochi's mismatch is reported, not fixed.
