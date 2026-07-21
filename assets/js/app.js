import { FEATURES, PRESETS, MONTHS } from "./constants.js";
import { DATA } from "./data.js";
import { cosine } from "./recommendation.js";
import { showResults } from "./render.js";
import { clamp } from "./utils.js";

// Ba biến trạng thái toàn app.
const values = {};
let selectedMonths = new Set();
let topK = 10;

const els = {
  presets: document.querySelector("#presets"),
  sliders: document.querySelector("#sliders"),
  months: document.querySelector("#months"),
  topK: document.querySelector("#topK"),
  topKPreview: document.querySelector("#topKPreview"),
  findBtn: document.querySelector("#findBtn"),
  resetBtn: document.querySelector("#resetBtn"),
  results: document.querySelector("#results"),
  resultsCount: document.querySelector("#resultsCount"),
  resultsList: document.querySelector("#resultsList"),
};

function buildSliders() {
  els.sliders.innerHTML = FEATURES.map(
    ({ key, label, emoji, note }) => `
      <div class="slider-row">
        <label for="pref-${key}">${emoji} ${label}</label>
        <input id="pref-${key}" data-feature="${key}" type="range" min="0" max="1" step="0.05" value="0.5">
        <output for="pref-${key}">0.50</output>
        ${note ? `<small class="note">${note}</small>` : ""}
      </div>
    `,
  ).join("");

  els.sliders.querySelectorAll("input").forEach((input) => {
    input.addEventListener("input", () => onSlide(input.dataset.feature, input.value));
  });
}

function buildPresets() {
  els.presets.innerHTML = Object.keys(PRESETS)
    .map(
      (key) => `<button type="button" class="preset" data-preset="${key}">${presetLabel(key)}</button>`,
    )
    .join("");

  els.presets.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => applyPreset(btn.dataset.preset));
  });
}

function buildMonths() {
  els.months.innerHTML = MONTHS.map(
    ({ key, label }) =>
      `<button type="button" class="month" data-month="${key}">${label}</button>`,
  ).join("");

  els.months.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => toggleMonth(btn.dataset.month));
  });
}

function onSlide(key, value) {
  values[key] = parseFloat(value);
  document.querySelector(`output[for="pref-${key}"]`).textContent = Number(value).toFixed(2);
  clearActivePreset();
}

function applyPreset(name) {
  const preset = PRESETS[name];
  if (!preset) return;
  FEATURES.forEach(({ key }) => {
    values[key] = preset[key];
    const input = document.querySelector(`#pref-${key}`);
    const output = document.querySelector(`output[for="pref-${key}"]`);
    input.value = preset[key];
    output.textContent = Number(preset[key]).toFixed(2);
  });
  setActivePreset(name);
}

function toggleMonth(key) {
  const btn = els.months.querySelector(`[data-month="${key}"]`);
  if (selectedMonths.has(key)) {
    selectedMonths.delete(key);
    btn.classList.remove("selected");
  } else {
    selectedMonths.add(key);
    btn.classList.add("selected");
  }
}

function setTopK(value) {
  topK = clamp(Number(value) || 10, 1, DATA.length);
  els.topK.value = topK;
  els.topKPreview.textContent = `Sẽ hiển thị ${topK} điểm đến tốt nhất`;
}

// Lọc theo tháng: rỗng → pass; all-year → pass; ngược lại OR intersection.
function monthMatch(place) {
  if (selectedMonths.size === 0) return true;
  if (place.months === "all-year") return true;
  const placeMonths = new Set(place.months.split("-"));
  for (const m of selectedMonths) {
    if (placeMonths.has(m)) return true;
  }
  return false;
}

// Core: filter → cosine → sort → slice(topK) → render.
function recommend() {
  const scored = DATA
    .filter(monthMatch)
    .map((place) => ({ ...place, score: cosine(values, place) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
  showResults(els, scored, topK, values);
}

function reset() {
  FEATURES.forEach(({ key }) => {
    values[key] = 0.5;
    const input = document.querySelector(`#pref-${key}`);
    const output = document.querySelector(`output[for="pref-${key}"]`);
    input.value = 0.5;
    output.textContent = "0.50";
  });
  selectedMonths = new Set();
  els.months.querySelectorAll("button").forEach((btn) => btn.classList.remove("selected"));
  clearActivePreset();
  setTopK(10);
  els.results.classList.remove("visible");
  els.resultsList.innerHTML = "";
  els.resultsCount.textContent = "";
}

function setActivePreset(name) {
  els.presets.querySelectorAll("button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.preset === name);
  });
}

function clearActivePreset() {
  els.presets.querySelectorAll("button").forEach((btn) => btn.classList.remove("active"));
}

function presetLabel(key) {
  const labels = {
    balanced: "Cân bằng",
    history: "Lịch sử",
    beach: "Biển",
    adventure: "Phiêu lưu",
    family: "Gia đình",
    food: "Ẩm thực",
  };
  return labels[key] || key;
}

function bindControls() {
  els.topK.addEventListener("input", () => setTopK(els.topK.value));
  els.findBtn.addEventListener("click", recommend);
  els.resetBtn.addEventListener("click", reset);
}

function init() {
  FEATURES.forEach(({ key }) => {
    values[key] = 0.5;
  });
  buildPresets();
  buildSliders();
  buildMonths();
  setTopK(10);
  bindControls();
}

init();
