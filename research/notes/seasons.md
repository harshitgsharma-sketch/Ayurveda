# Part A: Seasons for where you live (ṛtucaryā from local climate)

Status: done. Files: `seasons.md` (this), `seasons_test.json` (10 test cities with full output + ERA5 cross-check), `seasons_cities.json` (50-city fallback table), `ritu.py` (reference algorithm, Python stdlib, port 1:1 to JS), `crosscheck.py`, `raw/` (cached API responses).

## A1. What defines a ṛtu classically

**Two halves of the year (Charaka Sū 6.4–8; Aṣṭāṅga Hṛdaya Sū 3.1–7):**

| | Ādāna kāla ("taking away"; uttarāyaṇa) | Visarga kāla ("giving"; dakṣiṇāyana) |
|---|---|---|
| Ṛtus | Śiśira → Vasanta → Grīṣma | Varṣā → Śarad → Hemanta |
| Driver | Sun and wind strong, sharp, hot, **dry (rūkṣa)**; draw moisture out of the earth and the body | Moon strong; clouds, rain and cold wind cool the earth; **unctuous (snigdha)** |
| Rasa that grows | tikta → kaṣāya → kaṭu (bitter, astringent, pungent: the drying tastes) | amla → lavaṇa → madhura (sour, salty, sweet: the building tastes) |
| Strength (bala) | falls: maximum in Śiśira, moderate in Vasanta, least in Grīṣma | rises: least in Varṣā, moderate in Śarad, maximum in Hemanta |

**Per ṛtu** (classical North-Indian mapping; AYU review by Thakkar, Chaudhari & Sarkar 2011, PMC3361919, verified):

| Ṛtu | Approx. dates | Rasa | Climate gunas (what you'd measure) | Dosha | Agni |
|---|---|---|---|---|---|
| Śiśira (late winter) | mid-Jan → mid-Mar | tikta | coldest, **dry, cold wind** (śīta, rūkṣa, cala) | Kapha accumulates | strong |
| Vasanta (spring) | mid-Mar → mid-May | kaṣāya | warming, sun melts accumulated Kapha | **Kapha aggravates** | dull |
| Grīṣma (summer) | mid-May → mid-Jul | kaṭu | **hot, dry**, harsh wind, rivers dry (uṣṇa, rūkṣa, tīkṣṇa) | Vata accumulates; Kapha settles | weak |
| Varṣā (rains) | mid-Jul → mid-Sep | amla | **clouds, rain, humidity**, cooler earth, sour water (kleda, guru, picchila) | **Vata aggravates**, Pitta accumulates | weakest/vitiated |
| Śarad (autumn) | mid-Sep → mid-Nov | lavaṇa | **bright hot sun after rains**, clear sky, drying mud (uṣṇa, tīkṣṇa) | **Pitta aggravates**; Vata settles | improving |
| Hemanta (early winter) | mid-Nov → mid-Jan | madhura | **cold begins**, cold wind, still unctuous (śīta, snigdha) | Pitta settles | strongest |

**Ṛtu-sandhi:** the last 7 days of one season + the first 7 of the next (AH Sū 3.58: "ṛtvor antyādi-saptāhaḥ ṛtusandhiḥ"); habits of the old ṛtu are tapered and the new ones adopted gradually (Hemādri's commentary gives a day-by-day taper). Verified on carakasamhitaonline.com "Ritucharya".

**The tradition itself is regional.** Suśruta (Sū 6) lists a different set that includes *Prāvṛṭ* (early rains) and folds Śiśira into Hemanta; Śārṅgadhara (2.25–26) gives yet another month mapping (e.g. Grīṣma = Apr–May). Charaka's *deśa* (place) and *sātmya* (what one is habituated to) explicitly qualify every regimen. So adapting the six ṛtus to local weather is consistent with the classics, not a departure.

## A2. Scholarly work on adapting ṛtucaryā

Honest summary: **there is no peer-reviewed, validated method for mapping ṛtus to non-Indian climates.** What exists:

- **Thakkar J, Chaudhari S, Sarkar PK. "Ritucharya: answer to the lifestyle disorders." AYU 2011;32(4):466–71 (PMC3361919).** States the described seasonal changes are "observed predominantly in the Indian subcontinent", that ṛtus "do not follow uniformity" now (climate change), and suggests analysing *doṣa* and *pañcamahābhūta* (i.e. the gunas of the weather) rather than calendar dates. This is the conceptual basis for a guna-driven algorithm.
- **Bajiya V, Mishra PK, Sharma B. "An analytical study on Sharad Ritucharya." JAIMS 2024;9(2) (doi 10.21760/jaims.9.2.19), Jodhpur, 2020–22.** Argues ṛtu-lakṣaṇa are qualitative and must be quantified; found temperature and humidity (not pressure or rainfall) characterised Śarad. Period windows were defined by the Hindu calendar, and no thresholds were proposed.
- **Dubey & Yadav, WJPR 2019 (vol 8, issue 10)**: tried to standardise Vasanta ṛtu with meteorological parameters (seen via search abstract only; the PDF could not be read, so the content is unverified).
- **Mallika (cited in Thakkar 2011)**: biophysical/biochemical changes during ṛtu-sandhi; reported more Vata/Kapha symptoms (fever, coryza, lethargy), lab values within normal range.
- **Jangid et al. (cited in Thakkar 2011)**: measured bala across seasons in healthy volunteers: highest in Hemanta, lowest in Varṣā, matching the texts.
- **Western authors (Lad, Frawley, Svoboda; not re-verified online for this report):** they collapse the six into **three dosha seasons**: Kapha = late winter–spring, Pitta = summer–early autumn, Vata = autumn–early winter. This is the "north/south temperate" mode already in `SEASON_MODES`. Popular sources disagree on exact months (e.g. some put Vata Oct–Feb, others Sep–Dec). None derive the boundaries from data.
- **The India Meteorological Department (IMD) uses 4 seasons** (winter, pre-monsoon, SW monsoon, post-monsoon), which shows that even within India the classical six don't fall on fixed dates.

**Gap the app can fill:** a transparent, local, data-driven assignment. Present it as an *interpretation* ("your local ṛtu calendar, computed from 25-year climate normals"), not as a classical fact.

## A3. Algorithm (implemented in `ritu.py`, ~150 lines, easily ported to JS)

**Input:** 12 monthly normals: mean temperature T (°C), precipitation P (mm/day), relative humidity RH (%), wind W (m/s). (Humidity and wind feed only the experimental guna score; the ṛtu labels need only T and P.)

**Steps**
1. **Daily curve:** interpolate the 12 mid-month values periodically to 365 days, then apply a 31-day circular moving average.
2. **Local thermal position τ** = (T − Tmin)/(Tmax − Tmin) ∈ [0,1], where A = Tmax − Tmin is the annual amplitude. **Rationale:** Ayurveda judges heat and cold relative to what a body is habituated to (*sātmya*, *deśa*). A 20 °C December in Bengaluru is "Hemanta" for a Bengaluru body.
3. **Ādāna vs visarga:** days from the coldest day to the hottest day form the warming half (ādāna, drying), and the rest form the cooling half (visarga). This reproduces the classical split (mid-Jan to mid-Jul in North India) without using the solstice.
4. **Varṣā (kleda: wet, heavy):** a day is wet if **all** of these hold:
   - P ≥ max(**3.3 mm/day ≈ 100 mm/month**, **1.25 × annual mean**): the rain is substantial and above this place's background.
   - The year is **monsoonal**: the wettest 3 months hold ≥ **3×** the rain of the driest 3. Rain must be a *season* (London 1.6, Toronto 1.4 and Sydney 2.5 are not; Delhi 22 and Mumbai 214 are).
   - It is **warm**: T ≥ 20 °C or τ ≥ 0.5. Classical Varṣā is warm-season rain that cools hot earth. Cold-season rain (Rome, Vancouver) is wintry Kapha wetness and stays Hemanta/Śiśira.
   - **Early rains (Suśruta's Prāvṛṭ):** on the cooling side before the main rains, if τ < 0.8 and P ≥ 0.5 × wet threshold, the day also counts as Varṣā. Bengaluru's June–July need this.
5. **Thermal ṛtus:**
   - On the warming side: τ < **0.35** → Śiśira (cold + dry wind, ādāna); 0.35 ≤ τ < **0.80** → Vasanta; τ ≥ 0.80 → Grīṣma.
   - On the cooling side: τ < 0.35 → Hemanta. If the place has a Varṣā, Grīṣma persists until the rains come; after the rains, Śarad lasts until τ < 0.35.
   - With no Varṣā: τ ≥ 0.80 → Grīṣma, otherwise Śarad.
   - **Threshold rationale:** 0.35 and 0.80 cut the annual range into cold / transitional / hot. The cold tercile carries the śīta pair (Hemanta, Śiśira) and the top fifth carries uṣṇa-tīkṣṇa Grīṣma. They were tuned only on Delhi against the classical calendar, then left unchanged for all other cities.
6. **Śarad minimum:** after the rains end, at least **30 days** of Śarad while T ≥ 18 °C ("bright sun on wet earth" is the defining Śarad event). Without this rule, Bengaluru and Chennai skip Śarad.
7. **Minimum length:** any run shorter than **21 days** merges into its longer neighbour. A ṛtu shorter than 3 weeks would be almost entirely sandhi.
8. **Ṛtu-sandhi:** for each boundary b, the window is b−7 … b+6 (AH Sū 3.58).
9. **Tropical mode:** if A < **4 °C** (Singapore, Colombo, Kochi, Nairobi, Lagos), thermal ṛtus are meaningless. Label only wet (Varṣā) / post-wet (Śarad) / hotter-dry (Grīṣma) / cooler-dry (Hemanta), and tell the user: "your climate is steady; follow rains and your own state more than the calendar". Also flag `weak_thermal_seasonality` when A < 6 °C.
10. **Hemisphere:** handled automatically, because the algorithm uses temperature and rain, not dates. For validation, the classical calendar is shifted 182 days when lat < 0.
11. **Experimental guna scores** (`monthly_gunas`): per month, an absolute and a *local* Vata/Pitta/Kapha score from cold/hot, dry/moist, wind. The local version is noisy. For example, London comes out "Kapha" for most of the year in absolute terms, which is defensible but not useful. **Recommendation: don't show it**; derive dosha advice from the ṛtu label via the classical caya/prakopa/praśama table instead.

**Validation metric:** the fraction of days whose label equals the classical North-Indian calendar (mid-month boundaries; shifted 6 months in the south). A random 6-way labelling would score about 0.17.

## A4. Data sources (verified with curl on 2026-12-12)

### Primary: NASA POWER climatology (keyless, CORS `*`, one cheap call, already monthly)
```
GET https://power.larc.nasa.gov/api/temporal/climatology/point?parameters=T2M,PRECTOTCORR,RH2M,WS2M&community=AG&latitude=28.65&longitude=77.23&format=JSON
```
- Response headers include `access-control-allow-origin: *` and `vary: Origin`.
- Shape:
  ```
  {"type":"Feature","geometry":{"coordinates":[lon,lat,elev_m]},
   "properties":{"parameter":{"T2M":{"JAN":13.61,...,"DEC":15.24,"ANN":25.6},
                              "PRECTOTCORR":{... mm/day},"RH2M":{... %},"WS2M":{... m/s}}},
   "header":{"range":"25-year ... Climatologies (January 2001 - December 2025)",...},
   "parameters":{"T2M":{"units":"C"},...}}
  ```
- The grid is MERRA-2 (~0.5°×0.625°), so it is coarse. Delhi's May–June temperature reads about 3 °C above ERA5 (still the same ṛtu result).
- **Recommended for the app:** one request per user location, about 1.5 KB, with no API-weight problem.

### Open-Meteo (keyless, CORS `*`, free non-commercial)
- **Geocoding:**
  - `GET https://geocoding-api.open-meteo.com/v1/search?name=Delhi&count=5&language=en&format=json`
  - Returns `{"results":[{"id","name","latitude","longitude","elevation","feature_code","country_code","country","admin1","timezone","population",...}],"generationtime_ms"}`.
  - **Gotcha:** `name=Bangalore` returned *Bangalore Town, Karachi, PK* as the only hit. `Bengaluru` works.
  - `Vancouver` sorted by population returns *Vancouver Island*. Filter on `feature_code` starting with `PPL` and let the user pick from a list.
- **Historical archive (ERA5 reanalysis):**
  - `GET https://archive-api.open-meteo.com/v1/archive?latitude=28.65&longitude=77.23&start_date=2015-01-01&end_date=2024-12-31&daily=temperature_2m_mean,precipitation_sum,relative_humidity_2m_mean,wind_speed_10m_mean&timezone=auto`
  - Returns `{"latitude","longitude","elevation","timezone","daily_units":{...,"wind_speed_10m_mean":"km/h"},"daily":{"time":[...],"temperature_2m_mean":[...],"precipitation_sum":[...],"relative_humidity_2m_mean":[...],"wind_speed_10m_mean":[...]}}`.
  - The client must aggregate to monthly means itself.
  - **Measured cost header `X-RateLimit-Cost: 104.37`** for 10 years × 4 variables. The measured 104.37 = 3653/14 × 4/10, so the weight is in practice **(days/14) × (variables/10)**. The pricing page's wording (">10 variables or >2 weeks count as multiple calls") understates this.
  - A 30-year request costs about 313 calls. That is fine for one user's browser (limits per IP: 600/min, 5,000/h, 10,000/day), but **not for batch precomputation**: our shared IP hit `429 "Hourly API request limit exceeded"` on the first try.
- **Climate (CMIP6 downscaled, 1950–2050):**
  - `GET https://climate-api.open-meteo.com/v1/climate?latitude=..&longitude=..&start_date=1991-01-01&end_date=2020-12-31&models=EC_Earth3P_HR&daily=temperature_2m_mean,precipitation_sum,relative_humidity_2m_mean,wind_speed_10m_mean`
  - Same `daily` shape, `timezone` GMT.
  - Models: CMCC_CM2_VHR4, FGOALS_f3_H, HiRAM_SIT_HR, MRI_AGCM3_2_S, EC_Earth3P_HR, MPI_ESM1_2_XR, NICAM16_8S.
  - These are free-running climate models, so they don't match observed years. Use it only for "your seasons in 2050" curiosity, not for normals.
- **Licence:** data is CC BY 4.0 (attribute Open-Meteo and ERA5/CMIP6). The free tier is non-commercial only.

**Recommended app flow:**
1. Geocode the place (Open-Meteo) and let the user pick.
2. Fetch NASA POWER climatology.
3. Run the algorithm.
4. Cache the result in localStorage.
5. If offline or the request fails, use the nearest city from `seasons_cities.json` (haversine) and fall back to `SEASON_MODES`.

**Cross-check:** for Delhi, Bengaluru and London, the 10-year ERA5 normals give the same ṛtu sequence as POWER, with boundaries within about 1–2 weeks. Delhi agreement: ERA5 0.80 vs POWER 0.79.

## A5. Results on real data

### Delhi reproduces the six classical ṛtus (agreement 0.79)

| Ṛtu | Algorithm (POWER) | Algorithm (ERA5) | Classical |
|---|---|---|---|
| Śiśira | Jan 10 → Mar 6 | Jan 11 → Mar 5 | mid-Jan → mid-Mar |
| Vasanta | Mar 7 → Apr 21 | Mar 6 → Apr 18 | mid-Mar → mid-May |
| Grīṣma | Apr 22 → Jun 18 | Apr 19 → Jun 20 | mid-May → mid-Jul |
| Varṣā | Jun 19 → Sep 21 | Jun 21 → Sep 21 | mid-Jul → mid-Sep |
| Śarad | Sep 22 → Nov 6 | Sep 22 → Nov 16 | mid-Sep → mid-Nov |
| Hemanta | Nov 7 → Jan 9 | Nov 17 → Jan 10 | mid-Nov → mid-Jan |

- All six appear, in the right order. Vasanta–Varṣā run about 3–4 weeks *earlier* than the textbook dates. This matches today's reality: monsoon onset in Delhi is about late June, and April is already 30 °C. The classical calendar is also tied to lunar months and a sidereal zodiac that has drifted (the solstice now falls near 21 Jun and 21 Dec, while the texts' uttarāyaṇa starts with Makara saṅkrānti, about 14 Jan).
- Jaipur (0.81), Shimla (0.78), Beijing (0.81), Lucknow, Varanasi, Kathmandu and Ahmedabad (0.68–0.71) also yield the full six.

### Bengaluru: five ṛtus, shifted (agreement 0.30)
- Vasanta Feb 9 → Grīṣma Mar 16 → **Varṣā May 21 → Oct 30** (163 days, including the early-rains rule for the cooler, cloudy June–July) → Śarad Oct 31 → **Śiśira Nov 30 → Feb 8** (the cool dry season).
- Hemanta is too short (<21 days before the Dec coldest point) and merges into Śiśira. A = 7.5 °C, so `weak_thermal_seasonality` is true.
- This matches lived Bengaluru weather (hot Mar–May; long rains; cool Dec–Jan) and the southern pattern Suśruta's list reflects. Low "agreement" here is expected and correct.

### Other test cities (see `seasons_test.json`)
- **London:**
  - Śiśira Jan 26, Vasanta Apr 14, Grīṣma Jun 10, Śarad Sep 13, Hemanta Nov 4.
  - No Varṣā (rain ratio 1.6). Agreement 0.62.
- **Toronto:** Śiśira Jan 31, Vasanta Apr 17, Grīṣma Jun 13, Śarad Sep 22, Hemanta Nov 14.
- **Sydney** (southern):
  - Śarad Mar 27, Hemanta May 17, Śiśira Jul 22, Vasanta Sep 27, Grīṣma Dec 11.
  - No Varṣā (ratio 2.5). Agreement 0.67 after the 6-month shift.
- **Mumbai:** Varṣā May 31 → Sep 28 (121 days), Śarad only 30 days, then Hemanta from Oct 29.
- **Chennai:** Varṣā Jul 12 → Dec 16 (the NE monsoon), and no Hemanta (it merges into Śiśira).
- **Singapore:** tropical mode, with two phases only. A = 2.0 °C.
- **Temperate climates in general** produce **five ṛtus (no Varṣā)**. Where Western authors place "Vata season" (autumn–early winter), this algorithm gives **Śarad + Hemanta**. Classically that is Pitta aggravating, then settling. For a temperate climate, the app should say so: dry, windy, cooling autumn weather is Vata-like by gunas even though the classical calendar names Pitta. Flag this as a known disagreement between classical and Western-temperate practice. Don't hide it.

### 50-city fallback table (`seasons_cities.json`; boundaries = start dates MM-DD)

| City | CC | Amplitude °C | Ṛtus | Agreement |
|---|---|---|---|---|
| Delhi | IN | 21.3 | Shishira 01-10 → Vasanta 03-07 → Grishma 04-22 → Varsha 06-19 → Sharad 09-22 → Hemanta 11-07 | 0.79 |
| Mumbai | IN | 7.7 | Shishira 01-02 → Vasanta 02-17 → Grishma 03-28 → Varsha 05-31 → Sharad 09-29 → Hemanta 10-29 | 0.55 |
| Kolkata | IN | 13.9 | Shishira 01-03 → Vasanta 02-17 → Grishma 03-27 → Varsha 05-24 → Sharad 10-11 → Hemanta 11-12 | 0.54 |
| Chennai | IN | 7.0 | Shishira 01-16 → Vasanta 02-26 → Grishma 04-07 → Varsha 07-12 → Sharad 12-17 | 0.50 |
| Bengaluru | IN | 7.5 | Vasanta 02-09 → Grishma 03-16 → Varsha 05-21 → Sharad 10-31 → Shishira 11-30 | 0.30 |
| Hyderabad | IN | 11.7 | Vasanta 02-17 → Grishma 04-02 → Varsha 06-06 → Sharad 10-09 → Hemanta 11-08 → Shishira 12-19 | 0.55 |
| Pune | IN | 9.1 | Vasanta 02-16 → Grishma 03-26 → Varsha 05-30 → Sharad 10-03 → Hemanta 11-02 → Shishira 12-27 | 0.53 |
| Ahmedabad | IN | 14.3 | Shishira 01-07 → Vasanta 02-27 → Grishma 04-11 → Varsha 06-14 → Sharad 09-22 → Hemanta 11-05 | 0.71 |
| Jaipur | IN | 19.3 | Shishira 01-11 → Vasanta 03-06 → Grishma 04-20 → Varsha 06-28 → Sharad 09-06 → Hemanta 11-11 | 0.81 |
| Lucknow | IN | 20.5 | Shishira 01-07 → Vasanta 03-04 → Grishma 04-17 → Varsha 06-09 → Sharad 09-29 → Hemanta 11-03 | 0.70 |
| Kochi | IN | 3.3 | Grishma 01-22 → Varsha 05-15 → Sharad 10-29 → Hemanta 11-28 | 0.35 |
| Guwahati | IN | 12.8 | Shishira 01-11 → Vasanta 03-03 → Varsha 04-14 → Sharad 09-22 → Hemanta 11-17 | 0.68 |
| Shimla | IN | 18.5 | Shishira 01-13 → Vasanta 03-13 → Grishma 04-27 → Varsha 06-07 → Sharad 09-25 → Hemanta 11-06 | 0.78 |
| Srinagar | IN | 20.6 | Shishira 01-20 → Vasanta 03-25 → Grishma 05-24 → Sharad 09-18 → Hemanta 11-14 | 0.75 |
| Varanasi | IN | 19.4 | Shishira 01-06 → Vasanta 03-01 → Grishma 04-14 → Varsha 06-11 → Sharad 09-29 → Hemanta 11-02 | 0.69 |
| Kathmandu | NP | 13.1 | Shishira 01-10 → Vasanta 03-03 → Grishma 04-15 → Varsha 05-25 → Sharad 09-30 → Hemanta 11-11 | 0.68 |
| Dhaka | BD | 11.4 | Shishira 01-07 → Vasanta 02-17 → Grishma 03-23 → Varsha 05-04 → Sharad 10-02 → Hemanta 11-20 | 0.53 |
| Colombo | LK | 2.1 | Hemanta 01-08 → Grishma 02-21 → Varsha 04-14 → Sharad 05-19 → Hemanta 06-18 → Varsha 09-27 → Sharad 12-09 | 0.02 |
| Karachi | PK | 10.3 | Shishira 01-15 → Vasanta 03-08 → Grishma 04-26 → Sharad 09-04 → Hemanta 11-27 | 0.73 |
| Dubai | AE | 14.9 | Shishira 01-24 → Vasanta 04-05 → Grishma 06-06 → Sharad 09-29 → Hemanta 11-23 | 0.63 |
| Singapore | SG | 2.0 | Grishma 03-17 → Hemanta 11-10 | 0.33 |
| Bangkok | TH | 5.3 | Vasanta 01-26 → Grishma 03-01 → Varsha 05-11 → Sharad 10-27 → Shishira 11-26 | 0.25 |
| Tokyo | JP | 21.4 | Shishira 01-23 → Vasanta 04-10 → Grishma 06-19 → Sharad 09-24 → Hemanta 11-17 | 0.61 |
| Beijing | CN | 30.9 | Shishira 01-09 → Vasanta 03-20 → Grishma 05-16 → Varsha 06-23 → Sharad 08-21 → Hemanta 11-05 | 0.81 |
| Hong Kong | HK | 12.1 | Shishira 01-12 → Vasanta 03-20 → Varsha 04-28 → Sharad 09-19 → Hemanta 11-23 | 0.73 |
| Sydney | AU | 8.7 | Sharad 03-27 → Hemanta 05-17 → Shishira 07-22 → Vasanta 09-27 → Grishma 12-11 | 0.67 |
| Melbourne | AU | 10.3 | Sharad 03-22 → Hemanta 05-11 → Shishira 07-21 → Vasanta 10-08 → Grishma 12-12 | 0.64 |
| Perth | AU | 7.6 | Sharad 03-29 → Hemanta 05-20 → Shishira 08-09 → Vasanta 10-31 → Grishma 12-26 | 0.47 |
| Auckland | NZ | 8.6 | Sharad 03-26 → Hemanta 05-19 → Shishira 07-25 → Vasanta 10-22 → Grishma 12-21 | 0.56 |
| London | GB | 13.3 | Shishira 01-26 → Vasanta 04-14 → Grishma 06-10 → Sharad 09-13 → Hemanta 11-04 | 0.62 |
| Paris | FR | 16.0 | Shishira 01-15 → Vasanta 04-03 → Grishma 06-04 → Sharad 09-12 → Hemanta 11-04 | 0.69 |
| Berlin | DE | 20.6 | Shishira 01-18 → Vasanta 04-03 → Grishma 06-01 → Sharad 09-10 → Hemanta 11-02 | 0.69 |
| Rome | IT | 18.9 | Shishira 01-21 → Vasanta 04-15 → Grishma 06-14 → Sharad 09-11 → Hemanta 11-07 | 0.62 |
| Madrid | ES | 21.1 | Shishira 01-12 → Vasanta 04-16 → Grishma 06-12 → Sharad 09-10 → Hemanta 10-29 | 0.61 |
| Stockholm | SE | 21.0 | Shishira 01-27 → Vasanta 04-12 → Grishma 06-08 → Sharad 09-09 → Hemanta 11-03 | 0.62 |
| Moscow | RU | 28.7 | Shishira 01-23 → Vasanta 03-31 → Grishma 05-20 → Sharad 09-09 → Hemanta 11-07 | 0.73 |
| New York | US | 22.5 | Shishira 01-29 → Vasanta 04-16 → Grishma 06-13 → Sharad 09-23 → Hemanta 11-18 | 0.59 |
| Toronto | CA | 24.3 | Shishira 01-31 → Vasanta 04-17 → Grishma 06-13 → Sharad 09-22 → Hemanta 11-14 | 0.59 |
| Vancouver | CA | 17.3 | Vasanta 04-16 → Grishma 06-14 → Sharad 09-14 → Hemanta 10-30 → Shishira 12-27 | 0.56 |
| San Francisco | US | 8.0 | Shishira 01-07 → Vasanta 04-14 → Grishma 06-17 → Sharad 10-14 → Hemanta 11-18 | 0.55 |
| Los Angeles | US | 11.8 | Vasanta 04-28 → Grishma 06-26 → Sharad 09-30 → Hemanta 11-12 → Shishira 12-30 | 0.50 |
| Chicago | US | 25.0 | Shishira 01-29 → Vasanta 04-13 → Grishma 06-14 → Sharad 09-22 → Hemanta 11-15 | 0.61 |
| Houston | US | 18.1 | Shishira 01-12 → Vasanta 03-21 → Grishma 05-22 → Sharad 09-22 → Hemanta 11-10 | 0.75 |
| Mexico City | MX | 6.3 | Shishira 01-06 → Vasanta 02-24 → Grishma 04-07 → Varsha 06-03 → Sharad 09-26 → Hemanta 10-21 | 0.60 |
| Sao Paulo | BR | 6.3 | Sharad 03-17 → Hemanta 05-05 → Shishira 07-08 → Vasanta 09-02 → Varsha 11-11 | 0.74 |
| Buenos Aires | AR | 13.1 | Sharad 03-17 → Hemanta 05-10 → Shishira 07-14 → Vasanta 10-02 → Grishma 12-02 | 0.70 |
| Johannesburg | ZA | 11.6 | Sharad 02-04 → Hemanta 05-10 → Shishira 07-02 → Vasanta 08-23 → Grishma 10-10 → Varsha 11-25 | 0.55 |
| Nairobi | KE | 2.8 | Sharad 04-25 → Hemanta 05-25 → Grishma 09-11 → Hemanta 11-25 → Grishma 12-23 | 0.29 |
| Cairo | EG | 17.4 | Shishira 01-17 → Vasanta 03-29 → Grishma 05-27 → Sharad 09-24 → Hemanta 11-17 | 0.72 |
| Lagos | NG | 2.7 | Varsha 05-04 → Sharad 07-30 → Varsha 08-27 → Sharad 10-25 → Grishma 11-24 | 0.15 |

Each `seasons_cities.json` entry contains: `name, country, lat, lon, T[12], P[12] (mm/day), RH[12], W[12], amplitude_C, weak_thermal_seasonality, tropical_mode, ritus:[{ritu,from,to,days}], agreement_with_classical`. Embedding the 12×4 normals (not just the output) lets the app re-run the same JS algorithm offline, so it stays consistent.

## A6. Caveats for the UI
- Say "computed from 2001–2025 climate averages for the grid cell around your city". Altitude effects inside a 50 km cell can be large (e.g. hill stations next to plains).
- Year-to-year weather varies; the ṛtu is a *tendency*. Offer "this year feels different? Use what your body and weather show" (the AYU 2011 point about ṛtu viparyaya).
- Thresholds are heuristic, set by reasoning from gunas and one Indian calibration point, and are not clinically validated. Expose them in an "about this calculation" panel.
