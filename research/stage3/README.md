# Stage 3 — Itinerary Builder (K-Means++ + TSP)

## Input
- `../stage2/stage2_results.csv` — top-K recommended destinations per profile
- `../stage1/stage1_dataset.csv` — coordinates (lat, lng) for each destination
- `stage3_config.csv`            — number of days per profile

## Output
- `stage3_itinerary.csv`  — day-by-day ordered itinerary
- `stage3_itinerary.json` — same in JSON

## Algorithm
- Stage 3a: K-Means++ clustering on (lat, lng) — groups destinations by day
- Stage 3b: TSP Nearest Neighbor (multi-start) — optimizes visit order per day

## Run
pip install -r requirements.txt
python run_stage3_itinerary.py