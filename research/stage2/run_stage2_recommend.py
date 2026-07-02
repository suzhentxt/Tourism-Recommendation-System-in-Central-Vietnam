#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Stage 2 — Cosine Similarity Recommendation
Inputs:  stage1_dataset.csv, stage2_user_profiles.csv
Outputs: stage2_results.csv, stage2_results.json
"""
import csv
import json
import math
from pathlib import Path

BASE_DIR     = Path(__file__).resolve().parent
DATASET_CSV  = BASE_DIR.parent / "stage1" / "stage1_dataset.csv"
PROFILES_CSV = BASE_DIR / "stage2_user_profiles.csv"
RESULTS_CSV  = BASE_DIR / "stage2_results.csv"
RESULTS_JSON = BASE_DIR / "stage2_results.json"

ALL_FEATURES = [
    "beach","history","food","nature","adventure",
    "culture","relax","photo","budget","family","access","crowd","month_score"
]

def read_csv(path):
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))

def encode_month(best_months, travel_month):
    if not travel_month:
        return 0.5
    if best_months == "all-year":
        return 1.0
    if travel_month in best_months.split("-"):
        return 1.0
    return 0.0

def cosine_sim_13(user_prefs, place, travel_month=None):
    d_vec = {f: float(place.get(f, 0.0)) for f in ALL_FEATURES if f != "month_score"}
    d_vec["month_score"] = encode_month(place["best_months"], travel_month)
    u_vec = dict(user_prefs)
    u_vec["month_score"] = 1.0

    dot = nu = nv = 0.0
    for f in ALL_FEATURES:
        u = float(u_vec.get(f, 0.0))
        d = float(d_vec.get(f, 0.0))
        dot += u * d
        nu  += u * u
        nv  += d * d

    if nu == 0 or nv == 0:
        return 0.0
    return round(dot / (math.sqrt(nu) * math.sqrt(nv)), 4)

def main():
    dataset  = read_csv(DATASET_CSV)
    profiles = read_csv(PROFILES_CSV)

    all_results = []
    result_rows = []

    for prof in profiles:
        name         = prof["profile_name"]
        travel_month = prof.get("travel_month") or None
        top_k        = int(prof.get("top_k", 10))
        user_prefs   = {
            f: float(prof[f])
            for f in ALL_FEATURES
            if f != "month_score" and f in prof
        }

        scored = []
        for place in dataset:
            score = cosine_sim_13(user_prefs, place, travel_month)
            month_score = encode_month(place["best_months"], travel_month)
            scored.append({
                "place":       place["place"],
                "province":    place["province"],
                "score":       score,
                "month_score": month_score,
            })
        scored.sort(key=lambda x: x["score"], reverse=True)
        top = scored[:top_k]

        all_results.append({
            "profile":      name,
            "travel_month": travel_month,
            "top_k":        top_k,
            "results":      top,
        })
        for rank, r in enumerate(top, 1):
            result_rows.append({
                "profile":       name,
                "rank":          rank,
                "place":         r["place"],
                "province":      r["province"],
                "cosine_score":  r["score"],
                "month_match":   "match" if r["month_score"]==1.0
                                 else ("neutral" if r["month_score"]==0.5
                                 else "off-season"),
            })

    headers = ["profile","rank","place","province","cosine_score","month_match"]
    with RESULTS_CSV.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=headers)
        w.writeheader()
        w.writerows(result_rows)

    with RESULTS_JSON.open("w", encoding="utf-8") as f:
        json.dump(all_results, f, ensure_ascii=False, indent=2)

    print(f"Profiles run: {len(profiles)}")
    print(f"Saved: {RESULTS_CSV.name}")
    print(f"Saved: {RESULTS_JSON.name}")

if __name__ == "__main__":
    main()