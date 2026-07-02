# Stage 1 — Build Full Dataset

## Input
- `../stage0/stage0_tfidf_scores.csv` — 8 semantic scores from Stage 0
- `stage1_factual.csv` — budget, family, access, crowd, best_months
- `stage1_coordinates.csv` — lat, lng

## Output
- `stage1_dataset.csv` — 38 destinations × 13 features + lat/lng
- `stage1_dataset.json` — same in JSON

## Run
pip install -r requirements.txt
python run_stage1_build.py