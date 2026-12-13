import json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ritu
out = {}
for c in ("Delhi", "Bengaluru", "London"):
    d = json.load(open("raw/om_%s.json" % c))["daily"]
    acc = {k: [[] for _ in range(12)] for k in ("T", "P", "RH", "W")}
    for i, t in enumerate(d["time"]):
        m = int(t[5:7]) - 1
        acc["T"][m].append(d["temperature_2m_mean"][i]); acc["P"][m].append(d["precipitation_sum"][i])
        acc["RH"][m].append(d["relative_humidity_2m_mean"][i]); acc["W"][m].append(d["wind_speed_10m_mean"][i] / 3.6 * 0.75)
    norm = {k: [round(sum(v) / len(v), 2) for v in acc[k]] for k in acc}
    p = json.load(open("raw/power_%s.json" % c))
    norm["lat"] = p["lat"]
    r = ritu.classify(norm)
    out[c] = {"era5_monthly": {k: norm[k] for k in ("T", "P", "RH", "W")}, "power_monthly_T": p["T"], "power_monthly_P": p["P"],
              "segments": [(s["ritu"], s["from"], s["to"]) for s in r["segments"]],
              "agreement_with_classical": ritu.agreement(r["labels"], p["lat"])}
    print(c, "ERA5 T", norm["T"], "\n   POWER T", p["T"], "\n   ERA5 P mm/d", norm["P"], "\n   POWER P", p["P"])
    print("  ", out[c]["segments"], out[c]["agreement_with_classical"])
t = json.load(open("seasons_test.json")); t["era5_crosscheck"] = {"note": "Open-Meteo archive (ERA5 reanalysis) 2015-2024 daily, aggregated to monthly; wind converted 10 m km/h -> approx 2 m m/s (x0.75/3.6)", **out}
json.dump(t, open("seasons_test.json", "w"), indent=1)
