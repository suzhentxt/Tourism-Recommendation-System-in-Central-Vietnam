import { FEATURES, PRESETS, MONTHS } from "./constants.js";
import { DATA } from "./data.js";
import { cosine } from "./recommendation.js";
import { buildItinerary } from "./itinerary.js";
import { renderItinerary, renderMap, showResults } from "./render.js";
import { clamp } from "./utils.js";

// Trạng thái toàn app.
const values = {};
let selectedMonths = new Set();
let topK = 10;
let selectedIds = new Set();
let hasManualSelection = false;
let lastRanked = [];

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
  tripPlan: document.querySelector("#tripPlan"),
  dayCount: document.querySelector("#dayCount"),
  tripMeta: document.querySelector("#tripMeta"),
  mapSvg: document.querySelector("#mapSvg"),
  mapMeta: document.querySelector("#mapMeta"),
  itinerary: document.querySelector("#itinerary"),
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

function monthMatch(place) {
  if (selectedMonths.size === 0) return true;
  if (place.months === "all-year") return true;
  const placeMonths = new Set(place.months.split("-"));
  for (const m of selectedMonths) {
    if (placeMonths.has(m)) return true;
  }
  return false;
}

// Core: filter → cosine → sort → slice(topK) → render cards + itinerary + map.
function recommend() {
  lastRanked = DATA
    .map((place, index) => ({ ...place, id: String(index), score: cosine(values, place) }))
    .filter(monthMatch)
    .sort((a, b) => b.score - a.score);

  const visible = lastRanked.slice(0, topK);
  if (!hasManualSelection) {
    const auto = Math.min(visible.length, Math.max(4, Math.min(topK, 8)));
    selectedIds = new Set(visible.slice(0, auto).map((place) => place.id));
  }

  showResults(els, visible, topK, values, selectedIds, onPickChange);
  renderTripPlan();
  els.tripPlan.classList.add("visible");
}

// Vẽ lại itinerary + map từ selection hiện tại (không re-run cosine).
function renderTripPlan() {
  const selected = lastRanked.filter((place) => selectedIds.has(place.id));
  const days = clamp(Number(els.dayCount.value) || 3, 1, Math.min(5, Math.max(1, selected.length)));
  els.dayCount.value = days;
  const plan = buildItinerary(selected, days);
  const visible = lastRanked.slice(0, topK);
  renderItinerary(els, plan, selected.length);
  renderMap(els, DATA, visible, plan, selectedIds, onPointToggle);
}

function onPickChange(id, checked) {
  hasManualSelection = true;
  if (checked) selectedIds.add(id);
  else selectedIds.delete(id);
  renderTripPlan();
}

function onPointToggle(id) {
  hasManualSelection = true;
  if (selectedIds.has(id)) selectedIds.delete(id);
  else selectedIds.add(id);
  const checkbox = els.resultsList.querySelector(`input[data-id="${id}"]`);
  if (checkbox) checkbox.checked = selectedIds.has(id);
  renderTripPlan();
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
  els.dayCount.value = 3;
  selectedIds = new Set();
  hasManualSelection = false;
  lastRanked = [];
  els.results.classList.remove("visible");
  els.tripPlan.classList.remove("visible");
  els.resultsList.innerHTML = "";
  els.resultsCount.textContent = "";
  els.itinerary.innerHTML = "";
  els.mapSvg.innerHTML = "";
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
  els.dayCount.addEventListener("input", () => renderTripPlan());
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
