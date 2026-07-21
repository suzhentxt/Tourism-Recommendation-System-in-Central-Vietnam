export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function formatPercent(value) {
  return `${Math.round(value * 100)}%`;
}
