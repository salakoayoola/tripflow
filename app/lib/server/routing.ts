import { fetchJsonWithRetry } from "./http";

export type TransitMode = "driving" | "walking" | "cycling" | "flight";

export interface RouteSegment {
  from: { lat: number; lng: number };
  to: { lat: number; lng: number };
  mode: TransitMode;
  coords: [number, number][];
  durationSeconds: number;
  distanceKm: number;
  /** Set when neither Mapbox nor OSRM answered and we built a straight line locally. */
  fallback?: boolean;
}

function decodePolyline(encoded: string): [number, number][] {
  const points: [number, number][] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte = 0;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    lat += result & 1 ? ~(result >> 1) : result >> 1;

    shift = 0;
    result = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    lng += result & 1 ? ~(result >> 1) : result >> 1;
    points.push([lat / 1e5, lng / 1e5]);
  }

  return points;
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const radius = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function inferTransitMode(lat1: number, lng1: number, lat2: number, lng2: number): TransitMode {
  const km = haversineKm(lat1, lng1, lat2, lng2);
  if (km < 2) return "walking";
  if (km < 15) return "cycling";
  if (km < 300) return "driving";
  return "flight";
}

function greatCircleArc(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
  points = 64
): [number, number][] {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;

  const phi1 = toRad(lat1);
  const lambda1 = toRad(lng1);
  const phi2 = toRad(lat2);
  const lambda2 = toRad(lng2);

  const d =
    2 *
    Math.asin(
      Math.sqrt(
        Math.sin((phi2 - phi1) / 2) ** 2 +
          Math.cos(phi1) * Math.cos(phi2) * Math.sin((lambda2 - lambda1) / 2) ** 2
      )
    );

  if (d < 1e-10) return [[lat1, lng1]];

  const output: [number, number][] = [];
  for (let i = 0; i <= points; i += 1) {
    const f = i / points;
    const a = Math.sin((1 - f) * d) / Math.sin(d);
    const b = Math.sin(f * d) / Math.sin(d);
    const x = a * Math.cos(phi1) * Math.cos(lambda1) + b * Math.cos(phi2) * Math.cos(lambda2);
    const y = a * Math.cos(phi1) * Math.sin(lambda1) + b * Math.cos(phi2) * Math.sin(lambda2);
    const z = a * Math.sin(phi1) + b * Math.sin(phi2);
    output.push([toDeg(Math.atan2(z, Math.sqrt(x ** 2 + y ** 2))), toDeg(Math.atan2(y, x))]);
  }
  return output;
}

const MAPBOX_TOKEN =
  process.env.MAPBOX_TOKEN || process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

// Mapbox Directions has dedicated profiles for each mode. The free OSRM demo
// only ships `car` and silently aliases `foot`/`bike` to it, so durations come
// back identical across modes — using Mapbox is what makes mode switching
// actually change the time estimate.
const MAPBOX_PROFILES: Record<"driving" | "walking" | "cycling", string> = {
  driving: "mapbox/driving",
  walking: "mapbox/walking",
  cycling: "mapbox/cycling",
};

const OSRM_PROFILES: Record<"driving" | "walking" | "cycling", string> = {
  driving: "car",
  walking: "foot",
  cycling: "bike",
};

interface DirectionsRoute {
  geometry: string;
  duration: number;
  distance: number;
}

interface DirectionsResponse {
  code?: string;
  routes?: DirectionsRoute[];
}

async function fetchMapboxRoute(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
  mode: "driving" | "walking" | "cycling"
) {
  if (!MAPBOX_TOKEN) return null;
  const profile = MAPBOX_PROFILES[mode];
  const url = `https://api.mapbox.com/directions/v5/${profile}/${lng1},${lat1};${lng2},${lat2}?access_token=${encodeURIComponent(
    MAPBOX_TOKEN
  )}&overview=full&geometries=polyline`;

  try {
    const data = await fetchJsonWithRetry<DirectionsResponse>(url, undefined, {
      attempts: 3,
      timeoutMs: 9000,
      retryBaseDelayMs: 300,
    });
    if (data.code !== "Ok" || !data.routes?.[0]) return null;
    const route = data.routes[0];
    return {
      coords: decodePolyline(route.geometry),
      durationSeconds: Math.round(route.duration || 0),
      distanceKm: Math.round((route.distance || 0) / 10) / 100,
    };
  } catch {
    return null;
  }
}

async function fetchOsrmRoute(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
  mode: "driving" | "walking" | "cycling"
) {
  const profile = OSRM_PROFILES[mode];
  const url = `https://router.project-osrm.org/route/v1/${profile}/${lng1},${lat1};${lng2},${lat2}?overview=full&geometries=polyline`;

  try {
    const data = await fetchJsonWithRetry<DirectionsResponse>(url, undefined, {
      attempts: 3,
      timeoutMs: 9000,
      retryBaseDelayMs: 300,
    });
    if (data.code !== "Ok" || !data.routes?.[0]) return null;
    const route = data.routes[0];
    return {
      coords: decodePolyline(route.geometry),
      durationSeconds: Math.round(route.duration || 0),
      distanceKm: Math.round((route.distance || 0) / 10) / 100,
    };
  } catch {
    return null;
  }
}

const cache = new Map<string, RouteSegment>();
const inFlight = new Map<string, Promise<RouteSegment>>();

function routeKey(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
  mode?: TransitMode
): string {
  const round = (value: number) => value.toFixed(5);
  return `${round(fromLat)},${round(fromLng)}->${round(toLat)},${round(toLng)}|${mode ?? "auto"}`;
}

async function computeRouteSegment(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
  overrideMode?: TransitMode
): Promise<RouteSegment> {
  const mode = overrideMode || inferTransitMode(fromLat, fromLng, toLat, toLng);
  const straightKm = haversineKm(fromLat, fromLng, toLat, toLng);

  if (mode === "flight") {
    return {
      from: { lat: fromLat, lng: fromLng },
      to: { lat: toLat, lng: toLng },
      mode,
      coords: greatCircleArc(fromLat, fromLng, toLat, toLng),
      distanceKm: straightKm,
      durationSeconds: Math.round((straightKm / 800) * 3600 + 1800),
    };
  }

  // Prefer Mapbox Directions for accurate per-mode timing.
  const mapbox = await fetchMapboxRoute(fromLat, fromLng, toLat, toLng, mode);
  if (mapbox) {
    return {
      from: { lat: fromLat, lng: fromLng },
      to: { lat: toLat, lng: toLng },
      mode,
      coords: mapbox.coords,
      distanceKm: mapbox.distanceKm,
      durationSeconds: mapbox.durationSeconds,
    };
  }

  // OSRM demo as last-resort fallback. NB: its free server only routes
  // through the car profile, so foot/bike durations will be wrong here.
  const osrm = await fetchOsrmRoute(fromLat, fromLng, toLat, toLng, mode);
  if (osrm) {
    return {
      from: { lat: fromLat, lng: fromLng },
      to: { lat: toLat, lng: toLng },
      mode,
      coords: osrm.coords,
      distanceKm: osrm.distanceKm,
      durationSeconds: osrm.durationSeconds,
    };
  }

  const fallbackSpeedKmh: Record<TransitMode, number> = {
    driving: 50,
    cycling: 15,
    walking: 5,
    flight: 800,
  };

  return {
    from: { lat: fromLat, lng: fromLng },
    to: { lat: toLat, lng: toLng },
    mode,
    coords: [
      [fromLat, fromLng],
      [toLat, toLng],
    ],
    distanceKm: straightKm,
    durationSeconds: Math.round((straightKm / fallbackSpeedKmh[mode]) * 3600),
    fallback: true,
  };
}

export async function getRouteSegmentFromProviders(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
  overrideMode?: TransitMode
): Promise<RouteSegment> {
  const key = routeKey(fromLat, fromLng, toLat, toLng, overrideMode);
  const cached = cache.get(key);
  if (cached) return cached;

  const pending = inFlight.get(key);
  if (pending) return pending;

  const promise = computeRouteSegment(fromLat, fromLng, toLat, toLng, overrideMode)
    .then((segment) => {
      // Don't cache fallback (locally-computed straight line) — let the next
      // request retry Mapbox/OSRM. Real responses cache normally.
      if (!segment.fallback) {
        cache.set(key, segment);
      }
      return segment;
    })
    .finally(() => {
      inFlight.delete(key);
    });

  inFlight.set(key, promise);
  return promise;
}
