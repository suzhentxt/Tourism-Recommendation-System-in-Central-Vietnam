import { formatPercent } from "./utils.js";
import { normalizeMonthLabel, topFeatures } from "./recommendation.js";

export function renderResults({ els, visible, selectedIds, onPickChange }) {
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
      onPickChange(checkbox.dataset.id, checkbox.checked);
    });
  });
}

export function renderItinerary({ els, plan, selectedCount }) {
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

export function renderMap({ els, destinations, visible, plan, selectedIds, onPointToggle }) {
  const minLat = Math.min(...destinations.map((item) => item.Latitude));
  const maxLat = Math.max(...destinations.map((item) => item.Latitude));
  const minLng = Math.min(...destinations.map((item) => item.Longitude));
  const maxLng = Math.max(...destinations.map((item) => item.Longitude));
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
    point.addEventListener("click", () => onPointToggle(point.dataset.id));
  });
}
