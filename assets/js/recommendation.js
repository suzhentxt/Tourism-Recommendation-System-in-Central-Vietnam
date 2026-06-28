import { FEATURES, MONTH_NAMES } from "./constants.js";

export function rankDestinations(destinations, preferences, month) {
  return destinations
    .map((destination, index) => ({
      ...destination,
      id: `${destination.Place}-${index}`,
      score: cosineSimilarity(preferences, destination, month),
      seasonScore: monthScore(destination["Best Month"], month),
    }))
    .sort((a, b) => b.score - a.score);
}

export function topFeatures(destination) {
  return FEATURES.map(({ key, label }) => ({ label, value: Number(destination[key]) }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 3);
}

export function normalizeMonthLabel(value) {
  if (value === "all-year") return "All year";
  return String(value || "")
    .split("-")
    .map((month) => MONTH_NAMES[month] || month)
    .join(", ");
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
