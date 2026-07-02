# Stage 2 — Cosine Similarity Recommendation

## Input
- `../stage1/stage1_dataset.csv` — full dataset from Stage 1
- `stage2_user_profiles.csv` — test user preference profiles

## Output
- `stage2_results.csv` — top-K recommendations per profile
- `stage2_results.json` — same in JSON

## Run
pip install -r requirements.txt
python run_stage2_recommend.py