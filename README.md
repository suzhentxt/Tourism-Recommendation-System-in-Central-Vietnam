# Central Vietnam Travel Recommendation Demo

Demo UI for the SEAS Project 2026 tourism recommendation system in Central Vietnam.

The app reads `data/destinations.json` and ranks 38 destinations across Quảng Bình, Quảng Trị, and Huế.

## What It Does

- Scores destinations with content-based cosine similarity.
- Uses traveler preference sliders for beach, history, food, nature, adventure, culture, relaxation, photography, budget, family, access, and crowd level.
- Applies optional travel-month scoring from the dataset's `Best Month` field.
- Groups selected destinations into trip days with K-Means over latitude and longitude.
- Orders each day with a nearest-neighbor route heuristic using Haversine distance.

## Run Locally

```bash
python3 -m http.server 8000
```

Open:

```text
http://localhost:8000
```

## Repository Structure

```text
.
├── index.html
├── assets/
│   ├── css/styles.css
│   └── js/
│       ├── app.js
│       ├── constants.js
│       ├── itinerary.js
│       ├── recommendation.js
│       ├── render.js
│       └── utils.js
├── data/
│   └── destinations.json
├── research/
│   └── stage0/
└── notebooks/
```

## Project Files

- `index.html` - app layout.
- `assets/css/styles.css` - responsive UI styling.
- `assets/js/app.js` - app initialization, state, and event flow.
- `assets/js/recommendation.js` - cosine ranking and destination feature helpers.
- `assets/js/itinerary.js` - K-Means day grouping and nearest-neighbor routing.
- `assets/js/render.js` - DOM rendering for results, itinerary, and map.
- `assets/js/constants.js` and `assets/js/utils.js` - shared configuration and helpers.
- `data/destinations.json` - browser-ready destination dataset.
- `research/stage0/` - TF-IDF scoring pipeline inputs, script, and outputs.
- `notebooks/` - exploratory and completed notebooks.

## Research Pipeline

To rerun the Stage 0 TF-IDF scoring pipeline:

```bash
python3 -m pip install -r research/stage0/requirements.txt
python3 research/stage0/run_stage0_tfidf.py
```

## GitHub Pages

This is a static app, so it can be deployed directly with GitHub Pages from the repository root.
