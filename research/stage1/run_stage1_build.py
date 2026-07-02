#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Stage 1 — Build Full Dataset
Inputs:  stage0_tfidf_scores.csv, stage1_factual.csv, stage1_coordinates.csv
Outputs: stage1_dataset.csv, stage1_dataset.json
"""
import csv
import json
from pathlib import Path

BASE_DIR     = Path(__file__).resolve().parent
TFIDF_CSV    = BASE_DIR.parent / "stage0" / "stage0_tfidf_scores.csv"
FACTUAL_CSV  = BASE_DIR / "stage1_factual.csv"
COORDS_CSV   = BASE_DIR / "stage1_coordinates.csv"
DATASET_CSV  = BASE_DIR / "stage1_dataset.csv"
DATASET_JSON = BASE_DIR / "stage1_dataset.json"

SEMANTIC = ["beach","history","food","nature","adventure","culture","relax","photo"]
FACTUAL  = ["budget","family","access","crowd"]

def read_csv(path):
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))

def write_csv(path, rows, headers):
    with path.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=headers)
        w.writeheader()
        w.writerows(rows)

def main():
    tfidf_rows   = read_csv(TFIDF_CSV)
    factual_rows = read_csv(FACTUAL_CSV)
    coord_rows   = read_csv(COORDS_CSV)

    tfidf   = {r["place"]: r for r in tfidf_rows}
    factual = {r["place"]: r for r in factual_rows}
    coords  = {r["place"]: r for r in coord_rows}

    missing = [p for p in tfidf if p not in factual or p not in coords]
    if missing:
        raise ValueError(f"Missing data for: {missing}")

    dataset = []
    for place in tfidf:
        row = {
            "place":       place,
            "province":    tfidf[place]["province"],
            "lat":         float(coords[place]["lat"]),
            "lng":         float(coords[place]["lng"]),
        }
        for f in SEMANTIC:
            row[f] = float(tfidf[place][f])
        for f in FACTUAL:
            row[f] = float(factual[place][f])
        row["best_months"] = factual[place]["best_months"]
        dataset.append(row)

    headers = ["place","province","lat","lng"] + SEMANTIC + FACTUAL + ["best_months"]
    write_csv(DATASET_CSV, dataset, headers)

    with DATASET_JSON.open("w", encoding="utf-8") as f:
        json.dump(dataset, f, ensure_ascii=False, indent=2)

    print(f"Done — {len(dataset)} destinations")
    print(f"Saved: {DATASET_CSV.name}")
    print(f"Saved: {DATASET_JSON.name}")

if __name__ == "__main__":
    main()