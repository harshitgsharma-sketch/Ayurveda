#!/usr/bin/env python3
"""Ritu-from-climate algorithm (prototype for a static JS port).

Input: 12 monthly normals: T (mean 2 m temp, C), P (mm/day), RH (%), W (wind m/s).
Output: ritu segments (start/end day-of-year), ritu-sandhi windows, guna scores.

Usage:
  python3 -I ritu.py fetch   -> geocode + NASA POWER climatology for CITIES, cache in raw/
  python3 -I ritu.py run     -> run algorithm on cached data, write seasons_test.json + seasons_cities.json
"""
import json, math, os, sys, time, urllib.request, urllib.parse, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
MONTHS = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"]
MID = [15.5, 45, 74.5, 105, 135.5, 166, 196.5, 227.5, 258, 288.5, 319, 349.5]  # mid-month DOY (0-based-ish)

# ---- thresholds (see seasons.md for justification) ----
COLD_TAU = 0.35      # below this fraction of the local annual range: shita (Hemanta / Shishira)
HOT_TAU = 0.80       # above this: ushna peak (Grishma)
WET_ABS = 3.3        # mm/day ~ 100 mm/month: substantial rain
WET_REL = 1.25       # and >= 1.25x the annual mean daily rain: rain is *seasonal*
PRAVRIT_FRAC = 0.5   # early-rains share of the wet threshold
MONSOON_RATIO = 3.0  # wettest 3 months / driest 3 months: rain must be a *season*, not a background
SHARAD_MIN = 30      # days of post-rain clearing labelled Sharad if still warm
SHARAD_MIN_T = 18.0
TROPICAL_AMPLITUDE = 4.0  # C; below this use rain-driven tropical mode
WARM_RAIN_T = 20.0   # Varsha = warm-season rain (C); cold rain is Kapha-type winter wetness, not Varsha
WARM_RAIN_TAU = 0.5  # ...or in the warmer half of the local range
MIN_LEN = 21         # days; a ritu shorter than 3 weeks is merged (sandhi alone is 14 days)
SANDHI_HALF = 7      # AH Su 3.58: last 7 days + first 7 days
WEAK_AMPLITUDE = 6.0 # C; below this, thermal seasons are weak and rain dominates

CITIES = [
 # name, geocoding query, country code filter
 ("Delhi","Delhi","IN"),("Mumbai","Mumbai","IN"),("Kolkata","Kolkata","IN"),("Chennai","Chennai","IN"),
 ("Bengaluru","Bengaluru","IN"),("Hyderabad","Hyderabad","IN"),("Pune","Pune","IN"),("Ahmedabad","Ahmedabad","IN"),
 ("Jaipur","Jaipur","IN"),("Lucknow","Lucknow","IN"),("Kochi","Kochi","IN"),("Guwahati","Guwahati","IN"),
 ("Shimla","Shimla","IN"),("Srinagar","Srinagar","IN"),("Varanasi","Varanasi","IN"),("Udaipur","Udaipur","IN"),
 ("Kathmandu","Kathmandu","NP"),("Dhaka","Dhaka","BD"),("Colombo","Colombo","LK"),("Karachi","Karachi","PK"),
 ("Dubai","Dubai","AE"),("Singapore","Singapore","SG"),("Bangkok","Bangkok","TH"),("Tokyo","Tokyo","JP"),
 ("Beijing","Beijing","CN"),("Hong Kong","Hong Kong","HK"),
 ("Sydney","Sydney","AU"),("Melbourne","Melbourne","AU"),("Perth","Perth","AU"),("Auckland","Auckland","NZ"),
 ("London","London","GB"),("Paris","Paris","FR"),("Berlin","Berlin","DE"),("Rome","Rome","IT"),("Madrid","Madrid","ES"),
 ("Stockholm","Stockholm","SE"),("Moscow","Moscow","RU"),
 ("New York","New York","US"),("Toronto","Toronto","CA"),("Vancouver","Vancouver","CA"),("San Francisco","San Francisco","US"),
 ("Los Angeles","Los Angeles","US"),("Chicago","Chicago","US"),("Houston","Houston","US"),("Mexico City","Mexico City","MX"),
 ("Sao Paulo","Sao Paulo","BR"),("Buenos Aires","Buenos Aires","AR"),("Johannesburg","Johannesburg","ZA"),
 ("Nairobi","Nairobi","KE"),("Cairo","Cairo","EG"),("Lagos","Lagos","NG"),
]

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "ritu-research-script"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode())

def fetch():
    os.makedirs(RAW, exist_ok=True)
    for name, q, cc in CITIES:
        fn = os.path.join(RAW, "power_%s.json" % name.replace(" ", "_"))
        if os.path.exists(fn):
            continue
        g = get("https://geocoding-api.open-meteo.com/v1/search?" + urllib.parse.urlencode({"name": q, "count": 10}))
        hits = [h for h in g.get("results", []) if h.get("country_code") == cc and h.get("feature_code","").startswith("PPL")] or g.get("results", [])
        h = max(hits, key=lambda x: x.get("population", 0))
        lat, lon = round(h["latitude"], 3), round(h["longitude"], 3)
        p = get("https://power.larc.nasa.gov/api/temporal/climatology/point?" + urllib.parse.urlencode({
            "parameters": "T2M,PRECTOTCORR,RH2M,WS2M", "community": "AG",
            "latitude": lat, "longitude": lon, "format": "JSON"}))
        par = p["properties"]["parameter"]
        out = {"name": name, "lat": lat, "lon": lon, "elevation_geocode": h.get("elevation"),
               "grid_elevation": p["geometry"]["coordinates"][2], "country": cc,
               "T": [par["T2M"][m] for m in MONTHS], "P": [par["PRECTOTCORR"][m] for m in MONTHS],
               "RH": [par["RH2M"][m] for m in MONTHS], "W": [par["WS2M"][m] for m in MONTHS],
               "source": "NASA POWER climatology 2001-2025 (MERRA-2)"}
        json.dump(out, open(fn, "w"))
        print("fetched", name, lat, lon)
        time.sleep(1.0)

# ---------------- algorithm ----------------
def daily(vals):
    """Periodic linear interpolation of 12 mid-month values to 365 days, then 31-day circular smoothing."""
    out = []
    for d in range(365):
        x = d + 0.5
        for i in range(12):
            a, b = MID[i], MID[(i + 1) % 12] + (365 if i == 11 else 0)
            xx = x + (365 if (i == 11 and x < MID[0]) else 0)
            if a <= xx < b:
                f = (xx - a) / (b - a)
                out.append(vals[i] * (1 - f) + vals[(i + 1) % 12] * f)
                break
        else:
            # x < MID[0]: between DEC and JAN
            a, b = MID[11] - 365, MID[0]
            f = (x - a) / (b - a)
            out.append(vals[11] * (1 - f) + vals[0] * f)
    k = 15
    return [sum(out[(d + j) % 365] for j in range(-k, k + 1)) / (2 * k + 1) for d in range(365)]

def clip(x, lo=0.0, hi=1.0):
    return max(lo, min(hi, x))

def classify(c):
    T, P, RH, W = (daily(c[k]) for k in ("T", "P", "RH", "W"))
    tmin, tmax = min(T), max(T)
    A = tmax - tmin
    dmin, dmax = T.index(tmin), T.index(tmax)
    pmean = sum(P) / 365
    wet_thr = max(WET_ABS, WET_REL * pmean)
    tau = [(t - tmin) / A if A > 0 else 0.5 for t in T]
    warming = [((d - dmin) % 365) < ((dmax - dmin) % 365) for d in range(365)]  # adana-like half
    warm = [T[d] >= WARM_RAIN_T or tau[d] >= WARM_RAIN_TAU for d in range(365)]
    sp = sorted(c["P"])
    ratio = sum(sp[-3:]) / max(sum(sp[:3]), 0.3)
    monsoonal = ratio >= MONSOON_RATIO
    wet = [monsoonal and warm[d] and P[d] >= wet_thr for d in range(365)]
    tropical = A < TROPICAL_AMPLITUDE
    has_varsha = any(wet)
    labels = [None] * 365
    # walk from coldest day through the year so "after rains" is well defined
    seen_rain_since_peak = False
    for s in range(365):
        d = (dmin + s) % 365
        if d == dmax:
            seen_rain_since_peak = False
        if wet[d]:
            labels[d] = "Varsha"
            if not warming[d] or d == dmax:
                seen_rain_since_peak = True
            elif warming[d]:
                seen_rain_since_peak = True  # rains that start before the heat peak (Bengaluru/Chennai pattern)
            continue
        t = tau[d]
        if tropical:
            labels[d] = "Grishma" if t >= 0.5 else "Hemanta"
            continue
        if warming[d]:
            labels[d] = "Shishira" if t < COLD_TAU else ("Vasanta" if t < HOT_TAU else "Grishma")
        else:
            if t < COLD_TAU:
                labels[d] = "Hemanta"
            elif has_varsha and not seen_rain_since_peak:
                # heat continues until the rains arrive, unless it has already eased and early rain/cloud
                # has set in (Sushruta's Pravrit, "early rains", folded into Varsha here)
                labels[d] = "Varsha" if (t < HOT_TAU and P[d] >= PRAVRIT_FRAC * wet_thr) else "Grishma"
            elif t >= HOT_TAU and not has_varsha:
                labels[d] = "Grishma"
            else:
                labels[d] = "Sharad"
    # post-rain clearing: Sharad (bright sun after rains) for >= SHARAD_MIN days while still warm
    for d in range(365):
        if labels[d] == "Varsha" and labels[(d + 1) % 365] != "Varsha":
            for k in range(1, SHARAD_MIN + 1):
                e = (d + k) % 365
                if labels[e] == "Varsha" or T[e] < SHARAD_MIN_T:
                    break
                labels[e] = "Sharad"
    labels = merge_short(labels)
    segs = segments(labels)
    # guna scores (absolute; heuristic): 0..1
    gun = []
    wann = sum(W) / 365
    for m in range(12):
        d = int(MID[m])
        cold = clip((20 - T[d]) / 15); hot = clip((T[d] - 20) / 12)
        dry = clip((60 - RH[d]) / 30); moist = clip((RH[d] - 60) / 30)
        rain = clip(P[d] / 8.0)
        wind = clip((W[d] / wann - 0.85) / 0.4) if wann > 0 else 0
        vata = round((cold + dry + wind) / 3, 2)
        pitta = round(hot * (0.6 + 0.4 * max(moist, 1 - rain)), 2)
        kapha = round((cold + max(moist, rain)) / 2, 2)
        # local (relative-to-this-place) version: what is unusual *for you* drives aggravation (satmya)
        def rel(series, x):
            lo, hi = min(series), max(series)
            return (x - lo) / (hi - lo) if hi > lo else 0.5
        rcold = 1 - tau[d]; rhot = tau[d]
        rdry = 1 - rel(RH, RH[d]); rwet = max(rel(RH, RH[d]), rel(P, P[d])); rwind = rel(W, W[d])
        lv = round((rcold + rdry + rwind) / 3, 2); lp = round(rhot * (0.5 + 0.5 * (1 - rel(P, P[d]))), 2)
        lk = round((rcold + rwet) / 2, 2)
        gun.append({"month": MONTHS[m], "T": c["T"][m], "P_mm_month": round(c["P"][m] * 30.4), "RH": c["RH"][m],
                    "W": c["W"][m], "abs": {"vata": vata, "pitta": pitta, "kapha": kapha},
                    "local": {"vata": lv, "pitta": lp, "kapha": lk},
                    "dominant_local": max((("V", lv), ("P", lp), ("K", lk)), key=lambda x: x[1])[0]})
    return {"amplitude_C": round(A, 1), "weak_thermal_seasonality": A < WEAK_AMPLITUDE, "tropical_mode": tropical, "rain_seasonality_ratio": round(ratio, 1), "monsoonal": monsoonal,
            "coldest_day": doy2md(dmin), "hottest_day": doy2md(dmax), "wet_threshold_mm_day": round(wet_thr, 2),
            "segments": segs, "sandhi": [sandhi(s) for s in segs],
            "labels": labels, "monthly_gunas": gun}

def merge_short(labels):
    for _ in range(10):
        segs = segments(labels)
        if len(segs) <= 1:
            break
        short = [s for s in segs if s["days"] < MIN_LEN]
        if not short:
            break
        s = min(short, key=lambda s: s["days"])
        i = segs.index(s)
        prev, nxt = segs[i - 1], segs[(i + 1) % len(segs)]
        take = prev["ritu"] if prev["days"] >= nxt["days"] else nxt["ritu"]
        for k in range(s["days"]):
            labels[(s["start"] + k) % 365] = take
    return labels

def segments(labels):
    # rotate to start at a boundary
    start = next((d for d in range(365) if labels[d] != labels[d - 1]), 0)
    segs = []
    cur, s0, n = labels[start], start, 0
    for k in range(365):
        d = (start + k) % 365
        if labels[d] != cur:
            segs.append({"ritu": cur, "start": s0, "days": n})
            cur, s0, n = labels[d], d, 0
        n += 1
    segs.append({"ritu": cur, "start": s0, "days": n})
    for s in segs:
        s["from"] = doy2md(s["start"]); s["to"] = doy2md((s["start"] + s["days"] - 1) % 365)
    segs.sort(key=lambda s: s["start"])
    return segs

def sandhi(seg):
    b = seg["start"]
    return {"into": seg["ritu"], "from": doy2md((b - SANDHI_HALF) % 365), "to": doy2md((b + SANDHI_HALF - 1) % 365)}

def doy2md(d):
    dt = datetime.date(2001, 1, 1) + datetime.timedelta(days=int(d) % 365)
    return dt.strftime("%m-%d")

# classical calendar: Shishira mid-Jan, Vasanta mid-Mar, Grishma mid-May, Varsha mid-Jul, Sharad mid-Sep, Hemanta mid-Nov
CLASSIC = [("Shishira", 14), ("Vasanta", 73), ("Grishma", 134), ("Varsha", 195), ("Sharad", 257), ("Hemanta", 318)]
def classical_label(d):
    lab = "Hemanta"
    for r, s in CLASSIC:
        if d >= s:
            lab = r
    return lab

def agreement(labels, lat=0):
    shift = 182 if lat < 0 else 0   # southern hemisphere: compare with the calendar shifted 6 months
    return round(sum(labels[d] == classical_label((d - shift) % 365) for d in range(365)) / 365, 3)

def run():
    cities = []
    for name, _, _ in CITIES:
        fn = os.path.join(RAW, "power_%s.json" % name.replace(" ", "_"))
        if os.path.exists(fn):
            cities.append(json.load(open(fn)))
    test, table = {}, []
    for c in cities:
        r = classify(c)
        r["agreement_with_classical_calendar"] = agreement(r["labels"], c["lat"])
        if c["name"] in ("Delhi", "Bengaluru", "London", "Toronto", "Sydney", "Mumbai", "Chennai", "Singapore", "Varanasi", "Jaipur"):
            test[c["name"]] = {"input": {k: c[k] for k in ("lat", "lon", "grid_elevation", "T", "P", "RH", "W", "source")},
                               **{k: v for k, v in r.items() if k != "labels"}}
        table.append({"name": c["name"], "country": c["country"], "lat": c["lat"], "lon": c["lon"],
                      "T": c["T"], "P": c["P"], "RH": c["RH"], "W": c["W"],
                      "amplitude_C": r["amplitude_C"], "weak_thermal_seasonality": r["weak_thermal_seasonality"], "tropical_mode": r["tropical_mode"],
                      "ritus": [{"ritu": s["ritu"], "from": s["from"], "to": s["to"], "days": s["days"]} for s in r["segments"]],
                      "agreement_with_classical": r["agreement_with_classical_calendar"]})
        print("%-14s A=%4.1f agree=%.2f  %s" % (c["name"], r["amplitude_C"], r["agreement_with_classical_calendar"],
              " | ".join("%s %s" % (s["ritu"][:4], s["from"]) for s in r["segments"])))
    meta = {"algorithm": "ritu.py v1", "thresholds": {"COLD_TAU": COLD_TAU, "HOT_TAU": HOT_TAU, "WET_ABS_mm_day": WET_ABS,
            "WET_REL": WET_REL, "MONSOON_RATIO": MONSOON_RATIO, "PRAVRIT_FRAC": PRAVRIT_FRAC, "SHARAD_MIN_days": SHARAD_MIN, "SHARAD_MIN_T": SHARAD_MIN_T, "TROPICAL_AMPLITUDE_C": TROPICAL_AMPLITUDE, "WARM_RAIN_T": WARM_RAIN_T, "WARM_RAIN_TAU": WARM_RAIN_TAU, "MIN_LEN_days": MIN_LEN,
            "SANDHI_HALF_days": SANDHI_HALF}, "units": {"T": "C", "P": "mm/day", "RH": "%", "W": "m/s at 2 m"},
            "data_source": "NASA POWER climatology API, 2001-2025, MERRA-2 grid (~0.5 x 0.625 deg)"}
    json.dump({"meta": meta, "cities": test}, open(os.path.join(HERE, "seasons_test.json"), "w"), indent=1)
    json.dump({"meta": meta, "cities": table}, open(os.path.join(HERE, "seasons_cities.json"), "w"), indent=1)

if __name__ == "__main__":
    {"fetch": fetch, "run": run}[sys.argv[1]]()
