// 12 feature dimensions trong không gian vector ℝ¹² (theo web_description.docx).
// key: tên field trong DATA và values. label + emoji: hiển thị UI. note: scale ngược.
export const FEATURES = [
  { key: "beach", label: "Biển", emoji: "🏖️" },
  { key: "history", label: "Lịch sử", emoji: "🏛️" },
  { key: "food", label: "Ẩm thực", emoji: "🍜" },
  { key: "nature", label: "Thiên nhiên", emoji: "🌿" },
  { key: "adventure", label: "Phiêu lưu", emoji: "🧭" },
  { key: "culture", label: "Văn hóa", emoji: "🎭" },
  { key: "relax", label: "Thư giãn", emoji: "🧘" },
  { key: "photo", label: "Chụp ảnh", emoji: "📷" },
  { key: "budget", label: "Tiết kiệm", emoji: "💰", note: "cao = rẻ" },
  { key: "family", label: "Gia đình", emoji: "👨‍👩‍👧" },
  { key: "access", label: "Tiện đi", emoji: "🚗" },
  { key: "crowd", label: "Đông đúc", emoji: "👥", note: "cao = đông" },
];

// 6 profile du lịch nhanh — mapping feature key → giá trị [0,1].
export const PRESETS = {
  balanced: {
    beach: 0.55, history: 0.65, food: 0.7, nature: 0.75, adventure: 0.35,
    culture: 0.75, relax: 0.65, photo: 0.8, budget: 0.75, family: 0.65, access: 0.7, crowd: 0.45,
  },
  history: {
    beach: 0.15, history: 1, food: 0.65, nature: 0.35, adventure: 0.1,
    culture: 1, relax: 0.45, photo: 0.75, budget: 0.8, family: 0.75, access: 0.85, crowd: 0.55,
  },
  beach: {
    beach: 1, history: 0.25, food: 0.5, nature: 0.6, adventure: 0.35,
    culture: 0.35, relax: 0.8, photo: 0.7, budget: 0.75, family: 0.85, access: 0.8, crowd: 0.45,
  },
  adventure: {
    beach: 0.35, history: 0.35, food: 0.35, nature: 1, adventure: 1,
    culture: 0.45, relax: 0.35, photo: 1, budget: 0.65, family: 0.25, access: 0.3, crowd: 0.25,
  },
  family: {
    beach: 0.6, history: 0.65, food: 0.75, nature: 0.65, adventure: 0.2,
    culture: 0.7, relax: 0.85, photo: 0.75, budget: 0.85, family: 1, access: 1, crowd: 0.55,
  },
  food: {
    beach: 0.35, history: 0.6, food: 1, nature: 0.35, adventure: 0.1,
    culture: 0.85, relax: 0.55, photo: 0.65, budget: 0.9, family: 0.7, access: 0.9, crowd: 0.75,
  },
};

// 12 nút tháng — toggle vào selectedMonths Set (OR logic).
export const MONTHS = [
  { key: "jan", label: "T1" },
  { key: "feb", label: "T2" },
  { key: "mar", label: "T3" },
  { key: "apr", label: "T4" },
  { key: "may", label: "T5" },
  { key: "jun", label: "T6" },
  { key: "jul", label: "T7" },
  { key: "aug", label: "T8" },
  { key: "sep", label: "T9" },
  { key: "oct", label: "T10" },
  { key: "nov", label: "T11" },
  { key: "dec", label: "T12" },
];

// Màu cho từng ngày trong itinerary.
export const DAY_COLORS = ["#23715b", "#d25d45", "#3f6f9c", "#c69b2f", "#7b5ea7"];
