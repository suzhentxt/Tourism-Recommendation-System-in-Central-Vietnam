import { FEATURES, PRESETS } from "./constants.js";
import { buildItinerary } from "./itinerary.js";
import { rankDestinations } from "./recommendation.js";
import { renderItinerary, renderMap, renderResults } from "./render.js";
import { clamp } from "./utils.js";

let destinations = [];
let selectedIds = new Set();
let hasManualSelection = false;

const els = {
  sliders: document.querySelector("#sliders"),
  presetSelect: document.querySelector("#presetSelect"),
  monthSelect: document.querySelector("#monthSelect"),
  topCount: document.querySelector("#topCount"),
  dayCount: document.querySelector("#dayCount"),
  results: document.querySelector("#results"),
  itinerary: document.querySelector("#itinerary"),
  mapSvg: document.querySelector("#mapSvg"),
  bestMatch: document.querySelector("#bestMatch"),
  bestScore: document.querySelector("#bestScore"),
  resultMeta: document.querySelector("#resultMeta"),
  tripMeta: document.querySelector("#tripMeta"),
  mapMeta: document.querySelector("#mapMeta"),
  destinationCount: document.querySelector("#destinationCount"),
};

function createSliders() {
  els.sliders.innerHTML = FEATURES.map(
    (feature) => `
      <div class="slider-row">
        <label for="pref-${feature.key}">${feature.label}</label>
        <input id="pref-${feature.key}" data-feature="${feature.key}" type="range" min="0" max="1" step="0.05" value="0.5">
        <output id="out-${feature.key}">0.50</output>
      </div>
    `,
  ).join("");

  els.sliders.querySelectorAll("input").forEach((input) => {
    input.addEventListener("input", () => {
      hasManualSelection = false;
      document.querySelector(`#out-${input.dataset.feature}`).value = Number(input.value).toFixed(2);
      render();
    });
  });
}

function applyPreset(name) {
  const preset = PRESETS[name] || PRESETS.balanced;
  FEATURES.forEach(({ key }) => {
    const input = document.querySelector(`#pref-${key}`);
    const output = document.querySelector(`#out-${key}`);
    input.value = preset[key];
    output.value = Number(preset[key]).toFixed(2);
  });
  hasManualSelection = false;
  render();
}

function getPreferences() {
  return FEATURES.map(({ key }) => Number(document.querySelector(`#pref-${key}`).value));
}

function render() {
  if (!destinations.length) return;

  const ranked = rankDestinations(destinations, getPreferences(), els.monthSelect.value);
  const topN = clamp(Number(els.topCount.value) || 10, 4, 16);
  els.topCount.value = topN;

  const visible = ranked.slice(0, topN);
  if (!hasManualSelection) {
    selectedIds = new Set(visible.slice(0, Math.min(visible.length, Math.max(4, topN))).map((item) => item.id));
  }

  const selected = ranked.filter((destination) => selectedIds.has(destination.id));
  const days = clamp(Number(els.dayCount.value) || 3, 1, Math.min(5, Math.max(1, selected.length)));
  els.dayCount.value = days;
  const plan = buildItinerary(selected, days);

  renderResults({
    els,
    visible,
    selectedIds,
    onPickChange: (id, checked) => {
      hasManualSelection = true;
      if (checked) selectedIds.add(id);
      else selectedIds.delete(id);
      render();
    },
  });
  renderItinerary({ els, plan, selectedCount: selected.length });
  renderMap({
    els,
    destinations,
    visible,
    plan,
    selectedIds,
    onPointToggle: (id) => {
      hasManualSelection = true;
      if (selectedIds.has(id)) selectedIds.delete(id);
      else selectedIds.add(id);
      render();
    },
  });
}

function bindControls() {
  els.presetSelect.addEventListener("change", () => applyPreset(els.presetSelect.value));
  [els.monthSelect, els.topCount, els.dayCount].forEach((control) => {
    control.addEventListener("change", () => {
      hasManualSelection = false;
      render();
    });
  });
}

async function init() {
  createSliders();
  bindControls();
  applyPreset("balanced");
  const response = await fetch("data/destinations.json");
  destinations = await response.json();
  els.destinationCount.textContent = destinations.length;
  render();
}

init().catch((error) => {
  els.bestMatch.textContent = "Could not load dataset";
  els.bestScore.textContent = "--";
  console.error(error);
});
