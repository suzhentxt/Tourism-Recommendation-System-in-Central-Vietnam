import { DAY_COLORS } from "./constants.js";
import { average, toRad } from "./utils.js";

// Nhóm destinations đã chọn thành các ngày (K-Means theo lat/lng),
// rồi sắp xếp route trong ngày bằng nearest-neighbor (Haversine).
export function buildItinerary(items, dayCount) {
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
      const aLat = average(a.route.map((item) => item.lat));
      const bLat = average(b.route.map((item) => item.lat));
      return bLat - aLat;
    })
    .map((day, index) => ({ ...day, day: index + 1, color: DAY_COLORS[index % DAY_COLORS.length] }));
}

function kmeans(items, k) {
  if (k <= 1) return [items];
  const centroids = initializeCentroids(items, k);
  const assignments = new Array(items.length).fill(-1);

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
        centroid.lat = average(members.map((item) => item.lat));
        centroid.lng = average(members.map((item) => item.lng));
      }
    });

    if (!changed) break;
  }

  const clusters = Array.from({ length: k }, () => []);
  items.forEach((item, index) => clusters[assignments[index]].push(item));
  return repairEmptyClusters(clusters);
}

function initializeCentroids(items, k) {
  const sorted = [...items].sort((a, b) => b.lat - a.lat);
  const centroids = [{ lat: sorted[0].lat, lng: sorted[0].lng }];
  while (centroids.length < k) {
    let candidate = sorted[0];
    let bestDistance = -1;
    sorted.forEach((item) => {
      const nearest = Math.min(...centroids.map((centroid) => haversine(item, { lat: centroid.lat, lng: centroid.lng })));
      if (nearest > bestDistance) {
        bestDistance = nearest;
        candidate = item;
      }
    });
    centroids.push({ lat: candidate.lat, lng: candidate.lng });
  }
  return centroids;
}

function nearestCentroid(item, centroids) {
  let best = 0;
  let bestDistance = Infinity;
  centroids.forEach((centroid, index) => {
    const distance = haversine(item, { lat: centroid.lat, lng: centroid.lng });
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
  const lat1 = toRad(Number(a.lat));
  const lat2 = toRad(Number(b.lat));
  const deltaLat = toRad(Number(b.lat) - Number(a.lat));
  const deltaLng = toRad(Number(b.lng) - Number(a.lng));
  const value =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;
  return 2 * radius * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}
