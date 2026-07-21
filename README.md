# Khám Phá Miền Trung — Travel Recommendation

Demo UI cho SEAS Project 2026 — hệ thống gợi ý du lịch miền Trung Việt Nam.

Toàn bộ logic chạy client-side trong trình duyệt — không cần backend, không cần API call. Dataset 38 điểm đến được hardcode trong JavaScript (`assets/js/data.js`) trải qua Quảng Bình, Quảng Trị, Huế.

## What It Does

- Tính **Cosine Similarity** giữa vector sở thích (12 slider) và vector từng điểm đến trong ℝ¹² (content-based recommendation).
- 12 feature dimension: Biển, Lịch sử, Ẩm thực, Thiên nhiên, Phiêu lưu, Văn hóa, Thư giãn, Chụp ảnh, Tiết kiệm, Gia đình, Tiện đi, Đông đúc.
- **Bộ lọc tháng** multi-select (OR logic): chọn nhiều tháng, chỉ cần 1 tháng khớp là pass; `all-year` luôn pass.
- 6 **preset profile** nhanh (Cân bằng, Lịch sử, Biển, Phiêu lưu, Gia đình, Ẩm thực).
- **Top-K**: user chọn số kết quả hiển thị (1–38, mặc định 10). Toàn bộ 38 điểm vẫn được score & sort — chỉ số lượng hiển thị thay đổi.
- Card kết quả: feature bars (score ≥ 0.6, sort giảm dần, top 6), bar màu ember khi cả user pref lẫn place score ≥ 0.6, rank 1 có viền ember, animation fadeUp (delay i × 40ms), month chips.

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
│       ├── app.js              # state, init, event flow, CTA + reset
│       ├── constants.js        # FEATURES, PRESETS, MONTHS
│       ├── data.js             # 38 destinations (hardcode JS const)
│       ├── recommendation.js   # cosine similarity (ℝ¹²), topBars helper
│       ├── render.js           # showResults — cards, bars, month chips
│       └── utils.js            # clamp, formatPercent
├── data/
│   └── destinations.json       # nguồn dữ liệu (Stage 0 TF-IDF output)
├── research/
│   └── stage0/
└── notebooks/
```

## Project Files

- `index.html` — layout app.
- `assets/css/styles.css` — UI responsive + animation.
- `assets/js/app.js` — 3 biến trạng thái (`values`, `selectedMonths`, `topK`), build sliders/presets/months, CTA "Tìm điểm đến", reset "Đặt lại".
- `assets/js/recommendation.js` — `cosine(values, place)` thuần 12-dim, `topBars` cho card.
- `assets/js/render.js` — `showResults`: rank-1 ember, feature bars, month chips, fadeUp.
- `assets/js/constants.js` / `utils.js` — cấu hình chung và helper.
- `assets/js/data.js` — dataset 38 điểm đến (hardcode JS const, field lowercase: `name`, `province`, `beach`...`crowd`, `months`).
- `research/stage0/` — pipeline TF-IDF scoring (input, script, output).
- `notebooks/` — notebook khám phá.

## Research Pipeline

Rerun Stage 0 TF-IDF scoring pipeline:

```bash
python3 -m pip install -r research/stage0/requirements.txt
python3 research/stage0/run_stage0_tfidf.py
```

Output normalized [0,1] scores chính là các feature vector trong `data.js` / `destinations.json`.

## GitHub Pages

Static app, deploy trực tiếp bằng GitHub Pages từ repository root.
