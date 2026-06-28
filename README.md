# Central Vietnam Travel Recommendation Demo

Demo UI for the SEAS Project 2026 tourism recommendation system in Central Vietnam.

The app reads `data/destinations.json`, converted from `Central_Vietnam_Tourism_Final_Dataset.xlsx`, and ranks 38 destinations across Quảng Bình, Quảng Trị, and Huế.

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

## Project Files

- `index.html` - app layout.
- `styles.css` - responsive UI styling.
- `app.js` - recommendation, clustering, routing, and rendering logic.
- `data/destinations.json` - browser-ready dataset generated from the Excel workbook.
- `Central_Vietnam_Tourism_Final_Dataset.xlsx` - source dataset.
- `SEAS Project 2026.docx` and `Project Proposal_Central Vietnam Travel Recommendation System.pdf` - project documentation.

## GitHub Pages

This is a static app, so it can be deployed directly with GitHub Pages from the repository root.
