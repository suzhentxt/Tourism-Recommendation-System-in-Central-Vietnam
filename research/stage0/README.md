# Stage 0 TF-IDF Scoring

This folder contains the research pipeline for semantic destination scoring.

## Inputs

- `stage0_descriptions.csv` - destination descriptions.
- `stage0_anchors.csv` - feature anchor text.

## Outputs

- `stage0_tfidf_scores.csv` - normalized feature scores.
- `stage0_raw_cosine.csv` - raw cosine similarity values.
- `stage0_descriptions_scores.csv` and `stage0_outputs.json` - supporting outputs from the completed Stage 0 workflow.

## Run

```bash
python3 -m pip install -r research/stage0/requirements.txt
python3 research/stage0/run_stage0_tfidf.py
```
