import { MONTHS } from "./constants.js";
import { topBars } from "./recommendation.js";
import { formatPercent } from "./utils.js";

// Render Top-K cards ra #results, mỗi card có nút "Chọn" để đưa vào lịch trình.
export function showResults(els, items, topK, values, selectedIds, onPickChange) {
  els.results.classList.add("visible");
  els.results.scrollIntoView({ behavior: "smooth", block: "start" });

  const shown = Math.min(items.length, topK);
  els.resultsCount.textContent = `Top ${shown} điểm đến`;

  els.resultsList.innerHTML = items
    .map((place, index) => resultCard(place, index, values, selectedIds))
    .join("");

  els.resultsList.querySelectorAll("input[type='checkbox']").forEach((checkbox) => {
    checkbox.addEventListener("change", () => onPickChange(checkbox.dataset.id, checkbox.checked));
  });
}

function resultCard(place, index, values, selectedIds) {
  const rank = index + 1;
  const top1 = rank === 1 ? " top-1" : "";
  const checked = selectedIds.has(place.id) ? "checked" : "";
  const bars = topBars(place, values)
    .map(
      (item) => `
        <div class="bar">
          <span class="bar__label">${item.emoji} ${item.label}</span>
          <div class="bar__track">
            <div class="bar__fill${item.high ? " high" : ""}" style="width:${Math.round(item.value * 100)}%"></div>
          </div>
        </div>
      `,
    )
    .join("");

  return `
    <article class="card fade-up${top1}" style="animation-delay:${index * 40}ms">
      <div class="card__rank">${rank}</div>
      <div class="card__body">
        <h3>${place.name}</h3>
        <p class="card__meta">${place.province}</p>
        <div class="bars">${bars}</div>
        <div class="months">${monthTokens(place.months)}</div>
      </div>
      <div class="card__side">
        <strong class="card__score">${formatPercent(place.score)}</strong>
        <label class="pick-toggle">
          <input type="checkbox" data-id="${place.id}" ${checked}>
          <span>Chọn</span>
        </label>
      </div>
    </article>
  `;
}

function monthTokens(months) {
  if (months === "all-year") {
    return `<span class="chip chip--year">Quanh năm</span>`;
  }
  const lookup = new Map(MONTHS.map((m) => [m.key, m.label]));
  return months
    .split("-")
    .map((key) => `<span class="chip">${lookup.get(key) || key}</span>`)
    .join("");
}

// Day cards: mỗi ngày là một cluster, route nearest-neighbor + tổng km.
export function renderItinerary(els, plan, selectedCount) {
  const totalDistance = plan.reduce((sum, day) => sum + day.distance, 0);
  els.tripMeta.textContent = `${selectedCount} đã chọn · ${totalDistance.toFixed(0)} km ước tính`;

  if (!plan.length) {
    els.itinerary.innerHTML = `<p class="empty">Chọn ít nhất 1 điểm để lên lịch trình.</p>`;
    return;
  }

  els.itinerary.innerHTML = plan
    .map(
      (day) => `
        <article class="day-card">
          <div class="day-card__top">
            <h3 style="color:${day.color}">Ngày ${day.day}</h3>
            <span class="day-distance">${day.distance.toFixed(0)} km</span>
          </div>
          <ol class="route-list">
            ${day.route
              .map(
                (item, index) => `
                  <li>
                    <span style="background:${day.color}">${index + 1}</span>
                    <div>
                      <strong>${item.name}</strong>
                      <small>${item.province} · ${formatPercent(item.score)} match</small>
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

// SVG map: đường ven biển miền Trung + điểm + route line từng ngày.
export function renderMap(els, all, visible, plan, selectedIds, onPointToggle) {
  const minLat = Math.min(...all.map((item) => item.lat));
  const maxLat = Math.max(...all.map((item) => item.lat));
  const minLng = Math.min(...all.map((item) => item.lng));
  const maxLng = Math.max(...all.map((item) => item.lng));
  const pad = 54;
  const width = 760;
  const height = 420;

  const project = (item) => {
    const x = pad + ((item.lng - minLng) / (maxLng - minLng)) * (width - pad * 2);
    const y = height - pad - ((item.lat - minLat) / (maxLat - minLat)) * (height - pad * 2);
    return { x, y };
  };

  const routeLines = plan
    .map((day) => {
      if (day.route.length < 2) return "";
      const points = day.route
        .map((item) => {
          const { x, y } = project(item);
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(" ");
      return `<polyline class="map-route" points="${points}" stroke="${day.color}"></polyline>`;
    })
    .join("");

  const points = visible
    .map((item, index) => {
      const { x, y } = project(item);
      const selected = selectedIds.has(item.id);
      const color = selected ? "#23715b" : "#c69b2f";
      const radius = selected ? 8 : 5;
      const label = index < 6 ? `<text class="map-label" x="${x + 11}" y="${y - 8}">${item.name}</text>` : "";
      return `
        <circle class="map-point" data-id="${item.id}" cx="${x}" cy="${y}" r="${radius}" fill="${color}">
          <title>${item.name} — ${formatPercent(item.score)}</title>
        </circle>
        ${label}
      `;
    })
    .join("");

  els.mapMeta.textContent = `${visible.length} hiển thị · ${selectedIds.size} chọn`;
  els.mapSvg.innerHTML = `
    <path d="M470 45 C555 85 642 128 635 198 C626 288 530 334 438 374 C346 414 242 376 187 305 C130 231 114 151 176 91 C243 27 360 3 470 45Z" fill="#dceee7" opacity="0.85"></path>
    <text class="province-label" x="96" y="92">Quảng Bình</text>
    <text class="province-label" x="368" y="218">Quảng Trị</text>
    <text class="province-label" x="504" y="356">Huế</text>
    ${routeLines}
    ${points}
  `;

  els.mapSvg.querySelectorAll(".map-point").forEach((point) => {
    point.addEventListener("click", () => onPointToggle(point.dataset.id));
  });
}
