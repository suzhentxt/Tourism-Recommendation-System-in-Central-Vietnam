import { FEATURES } from "./constants.js";

// Cosine similarity giữa user vector (values) và destination vector trong ℝ¹².
// sim = (U·D) / (‖U‖ × ‖D‖). Trả về float [0,1]; guard chia 0.
export function cosine(values, place) {
  let dot = 0;
  let nu = 0;
  let nv = 0;
  for (const { key } of FEATURES) {
    const u = Number(values[key]);
    const v = Number(place[key]);
    dot += u * v;
    nu += u * u;
    nv += v * v;
  }
  if (!nu || !nv) return 0;
  return dot / (Math.sqrt(nu) * Math.sqrt(nv));
}

// Lọc feature bars cho card: score >= 0.6, sort giảm dần, lấy top 6.
// Đánh dấu 'high' khi cả user pref >= 0.6 lẫn place score >= 0.6.
export function topBars(place, values) {
  return FEATURES
    .map(({ key, label, emoji }) => ({
      label,
      emoji,
      value: Number(place[key]),
      high: Number(values[key]) >= 0.6 && Number(place[key]) >= 0.6,
    }))
    .filter((item) => item.value >= 0.6)
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);
}
