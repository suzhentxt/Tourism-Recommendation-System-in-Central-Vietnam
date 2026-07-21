export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function average(values) {
  return values.reduce((sum, value) => sum + Number(value), 0) / values.length;
}

export function formatPercent(value) {
  return `${Math.round(value * 100)}%`;
}

export function toRad(value) {
  return (value * Math.PI) / 180;
}
