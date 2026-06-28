#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Run Stage 0 (TF-IDF) for the Central Vietnam travel recommendation project.

Inputs:
  - stage0_descriptions.csv  columns: place, province, description, word_count
  - stage0_anchors.csv       columns: feature, anchor_text

Outputs:
  - stage0_tfidf_scores.csv  normalized [0,1] semantic scores
  - stage0_raw_cosine.csv    raw cosine similarity values
"""

import csv
import re
from pathlib import Path

import numpy as np

try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity
except ModuleNotFoundError as exc:
    raise SystemExit(
        "Missing Stage 0 dependency. Install with: "
        "python3 -m pip install -r research/stage0/requirements.txt"
    ) from exc


BASE_DIR = Path(__file__).resolve().parent
DESCRIPTIONS_CSV = BASE_DIR / "stage0_descriptions.csv"
ANCHORS_CSV = BASE_DIR / "stage0_anchors.csv"
SCORES_OUT = BASE_DIR / "stage0_tfidf_scores.csv"
RAW_OUT = BASE_DIR / "stage0_raw_cosine.csv"

WORD_RE = re.compile(r"\b[\wÀ-ỹà-ỹĐđ]+\b", re.UNICODE)


def read_csv_rows(path: Path):
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def write_csv(path: Path, rows, headers):
    with path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=headers)
        writer.writeheader()
        writer.writerows(rows)


def main():
    description_rows = read_csv_rows(DESCRIPTIONS_CSV)
    anchor_rows = read_csv_rows(ANCHORS_CSV)

    places = [row["place"] for row in description_rows]
    provinces = [row["province"] for row in description_rows]
    descriptions = [row["description"] for row in description_rows]
    features = [row["feature"] for row in anchor_rows]
    anchors = [row["anchor_text"] for row in anchor_rows]

    word_counts = [len(WORD_RE.findall(text)) for text in descriptions]
    bad_counts = [
        (place, count)
        for place, count in zip(places, word_counts)
        if count < 150 or count > 250
    ]
    if bad_counts:
        raise ValueError(f"Descriptions outside 150-250 word range: {bad_counts}")

    vectorizer = TfidfVectorizer(
        lowercase=True,
        sublinear_tf=True,
        ngram_range=(1, 2),
        token_pattern=r"(?u)\b\w+\b",
    )

    corpus = descriptions + anchors
    X = vectorizer.fit_transform(corpus)
    raw = cosine_similarity(X[: len(descriptions)], X[len(descriptions) :])

    # Per-feature min-max normalization to [0,1].
    mins = raw.min(axis=0)
    maxs = raw.max(axis=0)
    normalized = np.zeros_like(raw)
    for j in range(raw.shape[1]):
        denom = maxs[j] - mins[j]
        normalized[:, j] = (raw[:, j] - mins[j]) / denom if denom > 0 else 0.0

    score_rows = []
    raw_rows = []
    for i, place in enumerate(places):
        base = {"place": place, "province": provinces[i]}
        score_rows.append(
            {**base, **{feature: f"{normalized[i, j]:.3f}" for j, feature in enumerate(features)}}
        )
        raw_rows.append(
            {**base, **{feature: f"{raw[i, j]:.6f}" for j, feature in enumerate(features)}}
        )

    headers = ["place", "province"] + features
    write_csv(SCORES_OUT, score_rows, headers)
    write_csv(RAW_OUT, raw_rows, headers)

    print(f"Descriptions: {len(descriptions)}")
    print(f"Word count range: {min(word_counts)}-{max(word_counts)}")
    print(f"Vocabulary size: {len(vectorizer.get_feature_names_out())}")
    print(f"Saved: {SCORES_OUT.name}")
    print(f"Saved: {RAW_OUT.name}")


if __name__ == "__main__":
    main()
