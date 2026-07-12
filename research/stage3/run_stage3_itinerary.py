#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Stage 3 — Itinerary Builder: K-Means++ Clustering + TSP Nearest Neighbor
Inputs:
  - ../stage2/stage2_results.csv  top-K recommendations from Stage 2
  - ../stage1/stage1_dataset.csv  coordinates (lat, lng) per destination
  - stage3_config.csv             number of days + top_k per profile
Outputs:
  - stage3_itinerary.csv
  - stage3_itinerary.json
"""
import csv
import json
import math
import random
from pathlib import Path

BASE_DIR       = Path(__file__).resolve().parent
STAGE2_CSV     = BASE_DIR.parent / "stage2" / "stage2_results.csv"
DATASET_CSV    = BASE_DIR.parent / "stage1" / "stage1_dataset.csv"
CONFIG_CSV     = BASE_DIR / "stage3_config.csv"
ITINERARY_CSV  = BASE_DIR / "stage3_itinerary.csv"
ITINERARY_JSON = BASE_DIR / "stage3_itinerary.json"


def read_csv(path):
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def euclidean(a, b):
    return math.sqrt((a[0]-b[0])**2 + (a[1]-b[1])**2)


def haversine_km(a, b):
    R = 6371
    dlat = math.radians(b[0]-a[0])
    dlng = math.radians(b[1]-a[1])
    x = (math.sin(dlat/2)**2
         + math.cos(math.radians(a[0]))
         * math.cos(math.radians(b[0]))
         * math.sin(dlng/2)**2)
    return R * 2 * math.atan2(math.sqrt(x), math.sqrt(1-x))


def kmeans_plus_plus(points, k, n_iter=60):
    if len(points) <= k:
        return [[i] for i in range(len(points))]

    centroids = [points[0]]
    while len(centroids) < k:
        d2 = [min(euclidean(p,c)**2 for c in centroids) for p in points]
        total = sum(d2)
        r = random.uniform(0, total)
        cumsum = 0.0
        for i, d in enumerate(d2):
            cumsum += d
            if cumsum >= r:
                centroids.append(points[i])
                break
        else:
            centroids.append(points[-1])

    clusters = None
    for _ in range(n_iter):
        clusters = [[] for _ in range(k)]
        for i, p in enumerate(points):
            nearest = min(range(k), key=lambda ci: euclidean(p, centroids[ci]))
            clusters[nearest].append(i)
        new_centroids = []
        for ci in range(k):
            if clusters[ci]:
                lat_mean = sum(points[i][0] for i in clusters[ci]) / len(clusters[ci])
                lng_mean = sum(points[i][1] for i in clusters[ci]) / len(clusters[ci])
                new_centroids.append((lat_mean, lng_mean))
            else:
                new_centroids.append(centroids[ci])
        if new_centroids == centroids:
            break
        centroids = new_centroids

    return clusters


def tsp_nearest_neighbor(points):
    n = len(points)
    if n <= 1:
        return list(range(n))

    best_order = None
    best_dist  = float("inf")

    for start in range(n):
        visited = {start}
        order   = [start]
        cur     = start
        while len(order) < n:
            nxt = min(
                (i for i in range(n) if i not in visited),
                key=lambda i: euclidean(points[cur], points[i])
            )
            visited.add(nxt)
            order.append(nxt)
            cur = nxt
        total = sum(
            haversine_km(points[order[i]], points[order[i+1]])
            for i in range(len(order)-1)
        )
        if total < best_dist:
            best_dist  = total
            best_order = order

    return best_order


def build_itinerary(selected_places, n_days):
    k      = min(n_days, len(selected_places))
    coords = [(p["lat"], p["lng"]) for p in selected_places]
    clusters = kmeans_plus_plus(coords, k)

    itinerary = []
    for day_idx, cluster_indices in enumerate(clusters):
        if not cluster_indices:
            continue
        day_places = [selected_places[i] for i in cluster_indices]
        day_coords = [(p["lat"], p["lng"]) for p in day_places]
        tsp_order  = tsp_nearest_neighbor(day_coords)
        sorted_day = [day_places[i] for i in tsp_order]

        legs = []
        total_km = 0.0
        for i in range(len(sorted_day)-1):
            km = haversine_km(
                (sorted_day[i]["lat"],     sorted_day[i]["lng"]),
                (sorted_day[i+1]["lat"],   sorted_day[i+1]["lng"])
            )
            legs.append(round(km, 1))
            total_km += km

        itinerary.append({
            "day":      day_idx + 1,
            "stops":    sorted_day,
            "legs_km":  legs,
            "total_km": round(total_km, 1),
        })

    return itinerary


def main():
    # Load stage2 results
    stage2_rows = read_csv(STAGE2_CSV)

    # Load coordinates from stage1 dataset
    dataset = read_csv(DATASET_CSV)
    coord_map = {
        row["place"]: {
            "lat":      float(row["lat"]),
            "lng":      float(row["lng"]),
            "province": row["province"],
        }
        for row in dataset
    }

    # Load config (n_days per profile)
    config_rows = read_csv(CONFIG_CSV)
    config = {
        row["profile_name"]: {
            "n_days": int(row["n_days"]),
            "top_k":  int(row["top_k"]),
        }
        for row in config_rows
    }

    # Group stage2 results by profile, respect top_k
    stage2_by_profile = {}
    for row in stage2_rows:
        name = row["profile"]
        if name not in stage2_by_profile:
            stage2_by_profile[name] = []
        stage2_by_profile[name].append(row)

    # Build itinerary per profile
    all_results    = []
    itinerary_rows = []

    for profile_name, cfg in config.items():
        n_days = cfg["n_days"]
        top_k  = cfg["top_k"]

        # Take top_k places from stage2 results for this profile
        s2_places = sorted(
            stage2_by_profile.get(profile_name, []),
            key=lambda x: int(x["rank"])
        )[:top_k]

        if not s2_places:
            print(f"WARNING: no stage2 results for profile '{profile_name}' — skipped")
            continue

        # Build place dicts with coordinates
        selected = []
        for row in s2_places:
            place_name = row["place"]
            if place_name not in coord_map:
                print(f"  WARNING: '{place_name}' not in dataset — skipped")
                continue
            selected.append({
                "name":          place_name,
                "province":      coord_map[place_name]["province"],
                "lat":           coord_map[place_name]["lat"],
                "lng":           coord_map[place_name]["lng"],
                "cosine_score":  float(row["cosine_score"]),
                "month_match":   row["month_match"],
            })

        print(f"\nProfile: {profile_name} | {len(selected)} places | {n_days} days")
        itinerary = build_itinerary(selected, n_days)

        all_results.append({
            "profile":   profile_name,
            "n_days":    n_days,
            "itinerary": itinerary,
        })

        for day in itinerary:
            for stop_idx, stop in enumerate(day["stops"]):
                leg_km = day["legs_km"][stop_idx] if stop_idx < len(day["legs_km"]) else 0.0
                itinerary_rows.append({
                    "profile":        profile_name,
                    "day":            day["day"],
                    "stop_order":     stop_idx + 1,
                    "place":          stop["name"],
                    "province":       stop["province"],
                    "lat":            stop["lat"],
                    "lng":            stop["lng"],
                    "cosine_score":   stop["cosine_score"],
                    "month_match":    stop["month_match"],
                    "leg_km":         leg_km,
                    "day_total_km":   day["total_km"],
                })
            print(f"  Day {day['day']}: "
                  + " → ".join(s["name"] for s in day["stops"])
                  + f"  ({day['total_km']} km)")

    # Save CSV
    csv_headers = ["profile","day","stop_order","place","province",
                   "lat","lng","cosine_score","month_match","leg_km","day_total_km"]
    with ITINERARY_CSV.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=csv_headers)
        writer.writeheader()
        writer.writerows(itinerary_rows)

    # Save JSON
    with ITINERARY_JSON.open("w", encoding="utf-8") as f:
        json.dump(all_results, f, ensure_ascii=False, indent=2)

    print(f"\nSaved: {ITINERARY_CSV.name}")
    print(f"Saved: {ITINERARY_JSON.name}")


if __name__ == "__main__":
    main()