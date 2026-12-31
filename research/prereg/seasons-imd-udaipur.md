# Pre-registration: do the ṛtu thresholds hold against IMD climate normals, and what are Udaipur's seasons?

Written and committed on 2026-12-30, **before any IMD normals were downloaded or any Udaipur season was computed**. The algorithm and its thresholds are `analysis/seasons/ritu.py` v1 and are frozen. Nothing in this study tunes them.

## Background

The Seasons tool (`data/cities.json`) computes each city's six ṛtus from NASA POWER climatology (2001–2025, MERRA-2 grid, about 50 km). A gridded reanalysis is not a weather station. The question is whether the same algorithm, fed the India Meteorological Department's (IMD) published station normals, gives the same seasons.

## Data

- **IMD station normals.** IMD Pune's "Climatology of Smart Cities" PDFs (imdpune.gov.in/climinfo/smartcities/<CITY>.pdf), for the Indian cities in `data/cities.json` that have one. At minimum these are New Delhi, Jaipur and Udaipur. Monthly mean max and min temperature give T = (max + min) / 2. Monthly rainfall in mm becomes P in mm/day using the month's days. RH is the mean of the morning and evening values. Wind is taken from IMD if given, otherwise from NASA POWER, because wind does not enter the ṛtu boundaries. The normals period printed in each PDF is recorded. If a PDF cannot be read, that city is reported as missing; no value is invented.
- **Udaipur.** NASA POWER climatology at Udaipur, fetched with `ritu.py fetch` the same way as the other 50 cities.
- **Udaipur, third source (read-only).** CURIOSITY-LAB's local cache of Open-Meteo ERA5 daily series for Udaipur, 1950–2026: max/min temperature, precipitation and humidity. Monthly normals are computed for 1991–2020. That repository is only read; nothing in it is changed. The Open-Meteo archive URL and the CURIOSITY-LAB commit are recorded.

## Measures

For each city and source, run `classify()` unchanged and take the six boundary dates: the start of each ṛtu.

**Boundary difference:** for each ṛtu present in both runs, the circular difference in days between its start dates. A ṛtu present in one run but not the other counts as a failure for that boundary.

## Hypotheses (decided now)

- **H1 (robustness):** at least 80% of the boundaries across the IMD cities differ by **14 days or fewer** (one ṛtu-sandhi) between IMD-normal input and NASA POWER input. If fewer than 80% do, the site's season dates are labelled "approximate (±3 weeks)" wherever they are shown, and the thresholds are **not** retuned in this PR.
- **H2 (Udaipur):** Udaipur's six ṛtus from NASA POWER and from the ERA5 1991–2020 normals agree within 14 days on at least 5 of the 6 boundaries.
- **Descriptive (no test):** the year-to-year spread of Udaipur's Varṣā start, from ERA5 daily rain 1950–2026. Varṣā starts on the first day of the first run of 5 days with at least 15 mm in total, after 1 June. The spread is shown as the 10th to 90th percentile so readers see how much a single year moves.

## What ships regardless

- Udaipur is added to `data/cities.json` from NASA POWER, like every other city, so the tool behaves the same way everywhere.
- An Udaipur seasonal page shows the six ṛtus and their dates, what each one means for diet and routine (taken from the guide's existing season chapter, with no new claims), and the year-to-year spread of the monsoon start.
- If H2 fails, the Udaipur page says which source each date comes from and shows both.
