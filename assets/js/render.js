import { MONTHS } from "./constants.js";
import { topBars } from "./recommendation.js";
import { formatPercent } from "./utils.js";

// Render Top-K cards ra #results. Hiển thị 'visible', scroll vào view.
export function showResults(els, items, topK, values) {
  els.results.classList.add("visible");
  els.results.scrollIntoView({ behavior: "smooth", block: "start" });

  const shown = Math.min(items.length, topK);
  els.resultsCount.textContent = `Top ${shown} điểm đến`;

  els.resultsList.innerHTML = items
    .map((place, index) => resultCard(place, index, values))
    .join("");
}

function resultCard(place, index, values) {
  const rank = index + 1;
  const top1 = rank === 1 ? " top-1" : "";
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
      <div class="card__score">${formatPercent(place.score)}</div>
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
