const FEATURES = [
  { key: "Beach", label: "Beach" },
  { key: "History", label: "History" },
  { key: "Food", label: "Food" },
  { key: "Nature", label: "Nature" },
  { key: "Adventure", label: "Adventure" },
  { key: "Culture", label: "Culture" },
  { key: "Relaxation", label: "Relax" },
  { key: "Photography", label: "Photo" },
  { key: "Budget", label: "Budget" },
  { key: "Family", label: "Family" },
  { key: "Access", label: "Access" },
  { key: "Crowd", label: "Lively" },
];

const PRESETS = {
  balanced: {
    Beach: 0.55,
    History: 0.65,
    Food: 0.7,
    Nature: 0.75,
    Adventure: 0.35,
    Culture: 0.75,
    Relaxation: 0.65,
    Photography: 0.8,
    Budget: 0.75,
    Family: 0.65,
    Access: 0.7,
    Crowd: 0.45,
  },
  heritage: {
    Beach: 0.15,
    History: 1,
    Food: 0.65,
    Nature: 0.35,
    Adventure: 0.1,
    Culture: 1,
    Relaxation: 0.45,
    Photography: 0.75,
    Budget: 0.8,
    Family: 0.75,
    Access: 0.85,
    Crowd: 0.55,
  },
  beach: {
    Beach: 1,
    History: 0.25,
    Food: 0.8,
    Nature: 0.75,
    Adventure: 0.35,
    Culture: 0.35,
    Relaxation: 0.95,
    Photography: 0.85,
    Budget: 0.75,
    Family: 0.85,
    Access: 0.8,
    Crowd: 0.45,
  },
  adventure: {
    Beach: 0.35,
    History: 0.35,
    Food: 0.35,
    Nature: 1,
    Adventure: 1,
    Culture: 0.45,
    Relaxation: 0.35,
    Photography: 1,
    Budget: 0.65,
    Family: 0.25,
    Access: 0.3,
    Crowd: 0.25,
  },
  family: {
    Beach: 0.6,
    History: 0.65,
    Food: 0.75,
    Nature: 0.65,
    Adventure: 0.2,
    Culture: 0.7,
    Relaxation: 0.85,
    Photography: 0.75,
    Budget: 0.85,
    Family: 1,
    Access: 1,
    Crowd: 0.55,
  },
  food: {
    Beach: 0.35,
    History: 0.6,
    Food: 1,
    Nature: 0.35,
    Adventure: 0.1,
    Culture: 0.85,
    Relaxation: 0.55,
    Photography: 0.65,
    Budget: 0.9,
    Family: 0.7,
    Access: 0.9,
    Crowd: 0.75,
  },
};

const MONTH_NAMES = {
  jan: "Jan",
  feb: "Feb",
  mar: "Mar",
  apr: "Apr",
  may: "May",
  jun: "Jun",
  jul: "Jul",
  aug: "Aug",
  sep: "Sep",
  oct: "Oct",
  nov: "Nov",
  dec: "Dec",
};

const DAY_COLORS = ["#23715b", "#d25d45", "#3f6f9c", "#c69b2f", "#7b5ea7"];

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

function cosineSimilarity(user, destination, month) {
  const destVector = FEATURES.map(({ key }) => Number(destination[key]));
  const userVector = [...user];

  if (month) {
    userVector.push(1);
    destVector.push(monthScore(destination["Best Month"], month));
  }

  let dot = 0;
  let userNorm = 0;
  let destNorm = 0;
  for (let i = 0; i < userVector.length; i += 1) {
    dot += userVector[i] * destVector[i];
    userNorm += userVector[i] ** 2;
    destNorm += destVector[i] ** 2;
  }
  if (!userNorm || !destNorm) return 0;
  return dot / (Math.sqrt(userNorm) * Math.sqrt(destNorm));
}

function monthScore(bestMonth, month) {
  if (!month) return 0.5;
  const value = String(bestMonth || "").toLowerCase();
  if (value === "all-year") return 1;
  return value.split("-").includes(month) ? 1 : 0;
}

function rankDestinations() {
  const prefs = getPreferences();
  const month = els.monthSelect.value;
  return destinations
    .map((destination, index) => ({
      ...destination,
      id: `${destination.Place}-${index}`,
      score: cosineSimilarity(prefs, destination, month),
      seasonScore: monthScore(destination["Best Month"], month),
    }))
    .sort((a, b) => b.score - a.score);
}

function topFeatures(destination) {
  return FEATURES.map(({ key, label }) => ({ label, value: Number(destination[key]) }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 3);
}

function normalizeMonthLabel(value) {
  if (value === "all-year") return "All year";
  return String(value || "")
    .split("-")
    .map((month) => MONTH_NAMES[month] || month)
    .join(", ");
}

function formatPercent(value) {
  return `${Math.round(value * 100)}%`;
}

function renderResults(ranked, topN) {
  const visible = ranked.slice(0, topN);
  if (!hasManualSelection) {
    selectedIds = new Set(visible.slice(0, Math.min(visible.length, Math.max(4, topN))).map((item) => item.id));
  }

  els.bestMatch.textContent = visible[0]?.Place || "No destination";
  els.bestScore.textContent = visible[0] ? formatPercent(visible[0].score) : "--%";
  els.resultMeta.textContent = `${visible.length} ranked matches`;

  els.results.innerHTML = visible
    .map((destination, index) => {
      const chips = topFeatures(destination)
        .map((item) => `<span class="chip">${item.label} ${item.value.toFixed(1)}</span>`)
        .join("");
      const checked = selectedIds.has(destination.id) ? "checked" : "";
      return `
        <article class="result-card">
          <div class="rank">${index + 1}</div>
          <div>
            <h3>${destination.Place}</h3>
            <p class="meta">${destination.Province} · Best: ${normalizeMonthLabel(destination["Best Month"])}</p>
            <div class="chips">${chips}</div>
          </div>
          <div class="score-block">
            <strong>${formatPercent(destination.score)}</strong>
            <label class="pick-toggle">
              <input type="checkbox" data-id="${destination.id}" ${checked}>
              Pick
            </label>
          </div>
        </article>
      `;
    })
    .join("");

  els.results.querySelectorAll("input[type='checkbox']").forEach((checkbox) => {
    checkbox.addEventListener("change", () => {
      hasManualSelection = true;
      if (checkbox.checked) selectedIds.add(checkbox.dataset.id);
      else selectedIds.delete(checkbox.dataset.id);
      render();
    });
  });
}

function render() {
  if (!destinations.length) return;
  const ranked = rankDestinations();
  const topN = clamp(Number(els.topCount.value) || 10, 4, 16);
  els.topCount.value = topN;
  renderResults(ranked, topN);
  const selected = ranked.filter((destination) => selectedIds.has(destination.id));
  const days = clamp(Number(els.dayCount.value) || 3, 1, Math.min(5, Math.max(1, selected.length)));
  els.dayCount.value = days;
  const plan = buildItinerary(selected, days);
  renderItinerary(plan, selected.length);
  renderMap(ranked.slice(0, topN), plan);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function buildItinerary(items, dayCount) {
  if (!items.length) return [];
  const clusters = kmeans(items, Math.min(dayCount, items.length));
  return clusters
    .filter((cluster) => cluster.length)
    .map((cluster, index) => {
      const route = nearestNeighborRoute(cluster);
      return {
        day: index + 1,
        color: DAY_COLORS[index % DAY_COLORS.length],
        route,
        distance: routeDistance(route),
      };
    })
    .sort((a, b) => {
      const aLat = average(a.route.map((item) => item.Latitude));
      const bLat = average(b.route.map((item) => item.Latitude));
      return bLat - aLat;
    })
    .map((day, index) => ({ ...day, day: index + 1, color: DAY_COLORS[index % DAY_COLORS.length] }));
}

function kmeans(items, k) {
  if (k <= 1) return [items];
  const centroids = initializeCentroids(items, k);
  let assignments = new Array(items.length).fill(-1);

  for (let iteration = 0; iteration < 60; iteration += 1) {
    let changed = false;
    items.forEach((item, index) => {
      const nearest = nearestCentroid(item, centroids);
      if (assignments[index] !== nearest) {
        assignments[index] = nearest;
        changed = true;
      }
    });

    centroids.forEach((centroid, centroidIndex) => {
      const members = items.filter((_, itemIndex) => assignments[itemIndex] === centroidIndex);
      if (members.length) {
        centroid.lat = average(members.map((item) => item.Latitude));
        centroid.lng = average(members.map((item) => item.Longitude));
      }
    });

    if (!changed) break;
  }

  const clusters = Array.from({ length: k }, () => []);
  items.forEach((item, index) => clusters[assignments[index]].push(item));
  return repairEmptyClusters(clusters);
}

function initializeCentroids(items, k) {
  const sorted = [...items].sort((a, b) => b.Latitude - a.Latitude);
  const centroids = [{ lat: sorted[0].Latitude, lng: sorted[0].Longitude }];
  while (centroids.length < k) {
    let candidate = sorted[0];
    let bestDistance = -1;
    sorted.forEach((item) => {
      const nearest = Math.min(...centroids.map((centroid) => haversine(item, { Latitude: centroid.lat, Longitude: centroid.lng })));
      if (nearest > bestDistance) {
        bestDistance = nearest;
        candidate = item;
      }
    });
    centroids.push({ lat: candidate.Latitude, lng: candidate.Longitude });
  }
  return centroids;
}

function nearestCentroid(item, centroids) {
  let best = 0;
  let bestDistance = Infinity;
  centroids.forEach((centroid, index) => {
    const distance = haversine(item, { Latitude: centroid.lat, Longitude: centroid.lng });
    if (distance < bestDistance) {
      best = index;
      bestDistance = distance;
    }
  });
  return best;
}

function repairEmptyClusters(clusters) {
  const emptyIndexes = clusters.map((cluster, index) => (cluster.length ? -1 : index)).filter((index) => index >= 0);
  emptyIndexes.forEach((emptyIndex) => {
    const donorIndex = clusters.reduce((best, cluster, index) => (cluster.length > clusters[best].length ? index : best), 0);
    if (clusters[donorIndex].length > 1) {
      clusters[emptyIndex].push(clusters[donorIndex].pop());
    }
  });
  return clusters;
}

function nearestNeighborRoute(items) {
  if (items.length <= 2) return [...items];
  let bestRoute = [];
  let bestDistance = Infinity;

  items.forEach((start) => {
    const route = [start];
    const remaining = items.filter((item) => item !== start);
    while (remaining.length) {
      const current = route[route.length - 1];
      let nearestIndex = 0;
      let nearestDistance = Infinity;
      remaining.forEach((candidate, index) => {
        const distance = haversine(current, candidate);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestIndex = index;
        }
      });
      route.push(remaining.splice(nearestIndex, 1)[0]);
    }
    const distance = routeDistance(route);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestRoute = route;
    }
  });

  return bestRoute;
}

function routeDistance(route) {
  let total = 0;
  for (let i = 1; i < route.length; i += 1) {
    total += haversine(route[i - 1], route[i]);
  }
  return total;
}

function haversine(a, b) {
  const radius = 6371;
  const lat1 = toRad(Number(a.Latitude));
  const lat2 = toRad(Number(b.Latitude));
  const deltaLat = toRad(Number(b.Latitude) - Number(a.Latitude));
  const deltaLng = toRad(Number(b.Longitude) - Number(a.Longitude));
  const value =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;
  return 2 * radius * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

function toRad(value) {
  return (value * Math.PI) / 180;
}

function average(values) {
  return values.reduce((sum, value) => sum + Number(value), 0) / values.length;
}

function renderItinerary(plan, selectedCount) {
  const totalDistance = plan.reduce((sum, day) => sum + day.distance, 0);
  els.tripMeta.textContent = `${selectedCount} picked · ${totalDistance.toFixed(0)} km approx.`;

  els.itinerary.innerHTML = plan
    .map(
      (day) => `
        <article class="day-card">
          <div class="day-card__top">
            <h3 style="color:${day.color}">Day ${day.day}</h3>
            <span class="day-distance">${day.distance.toFixed(0)} km</span>
          </div>
          <ol class="route-list">
            ${day.route
              .map(
                (item, index) => `
                  <li>
                    <span>${index + 1}</span>
                    <div>
                      <strong>${item.Place}</strong>
                      <small>${item.Province} · ${formatPercent(item.score)} match</small>
                    </div>
                  </li>
                `,
              )
              .join("")}
          </ol>
        </article>
      `,
    )
    .join("");
}

function renderMap(visible, plan) {
  const allPoints = destinations;
  const minLat = Math.min(...allPoints.map((item) => item.Latitude));
  const maxLat = Math.max(...allPoints.map((item) => item.Latitude));
  const minLng = Math.min(...allPoints.map((item) => item.Longitude));
  const maxLng = Math.max(...allPoints.map((item) => item.Longitude));
  const pad = 54;
  const width = 760;
  const height = 420;

  const project = (item) => {
    const x = pad + ((item.Longitude - minLng) / (maxLng - minLng)) * (width - pad * 2);
    const y = height - pad - ((item.Latitude - minLat) / (maxLat - minLat)) * (height - pad * 2);
    return { x, y };
  };

  const routeLines = plan
    .map((day) => {
      if (day.route.length < 2) return "";
      const points = day.route.map((item) => {
        const { x, y } = project(item);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      });
      return `<polyline class="map-route" points="${points.join(" ")}" stroke="${day.color}"></polyline>`;
    })
    .join("");

  const points = visible
    .map((item, index) => {
      const { x, y } = project(item);
      const selected = selectedIds.has(item.id);
      const color = selected ? "#23715b" : "#c69b2f";
      const radius = selected ? 8 : 5;
      const label = index < 6 ? `<text class="map-label" x="${x + 11}" y="${y - 8}">${item.Place}</text>` : "";
      return `
        <circle class="map-point" data-id="${item.id}" cx="${x}" cy="${y}" r="${radius}" fill="${color}">
          <title>${item.Place} - ${formatPercent(item.score)}</title>
        </circle>
        ${label}
      `;
    })
    .join("");

  els.mapMeta.textContent = `${visible.length} visible · ${selectedIds.size} picked`;
  els.mapSvg.innerHTML = `
    <path d="M470 45 C555 85 642 128 635 198 C626 288 530 334 438 374 C346 414 242 376 187 305 C130 231 114 151 176 91 C243 27 360 3 470 45Z" fill="#dceee7" opacity="0.85"></path>
    <text class="province-label" x="96" y="92">Quảng Bình</text>
    <text class="province-label" x="368" y="218">Quảng Trị</text>
    <text class="province-label" x="504" y="356">Huế</text>
    ${routeLines}
    ${points}
  `;

  els.mapSvg.querySelectorAll(".map-point").forEach((point) => {
    point.addEventListener("click", () => {
      hasManualSelection = true;
      const id = point.dataset.id;
      if (selectedIds.has(id)) selectedIds.delete(id);
      else selectedIds.add(id);
      render();
    });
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
