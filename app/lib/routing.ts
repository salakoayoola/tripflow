export type TransitMode = "driving" | "walking" | "cycling" | "flight";

export interface RouteSegment {
  from: { lat: number; lng: number };
  to: { lat: number; lng: number };
  mode: TransitMode;
  coords: [number, number][];
  durationSeconds: number;
  distanceKm: number;
  /**
   * True when this segment was computed locally (haversine + speed estimate)
   * because Mapbox/OSRM didn't respond. Callers should not cache fallback
   * segments so a brief outage doesn't leave stale straight lines on screen
   * for the rest of the cache TTL.
   */
  fallback?: boolean;
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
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

function getFallbackSegment(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
  mode?: TransitMode
): RouteSegment {
  const resolvedMode = mode || inferTransitMode(fromLat, fromLng, toLat, toLng);
  const km = haversineKm(fromLat, fromLng, toLat, toLng);
  const speedKmh: Record<TransitMode, number> = {
    driving: 50,
    cycling: 15,
    walking: 5,
    flight: 800,
  };

  return {
    from: { lat: fromLat, lng: fromLng },
    to: { lat: toLat, lng: toLng },
    mode: resolvedMode,
    coords: [
      [fromLat, fromLng],
      [toLat, toLng],
    ],
    distanceKm: km,
    durationSeconds: Math.round((km / speedKmh[resolvedMode]) * 3600),
    fallback: true,
  };
}

// Module-level cache. TTL prevents stale entries surviving across HMR or
// across server-side routing-logic changes (e.g., the OSRM → Mapbox switch
// where pre-fix entries returned identical durations across modes).
const ROUTE_TTL_MS = 60 * 60 * 1000; // 1 hour
const routeCache = new Map<string, { segment: RouteSegment; expiresAt: number }>();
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

async function fetchRouteSegment(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
  mode?: TransitMode
): Promise<RouteSegment> {
  const params = new URLSearchParams({
    fromLat: String(fromLat),
    fromLng: String(fromLng),
    toLat: String(toLat),
    toLng: String(toLng),
  });
  if (mode) params.set("mode", mode);

  try {
    const response = await fetch(`/api/routing/segment?${params.toString()}`, {
      cache: "no-store",
    });
    if (!response.ok) {
      throw new Error(`Routing request failed: ${response.status}`);
    }
    return (await response.json()) as RouteSegment;
  } catch {
    return getFallbackSegment(fromLat, fromLng, toLat, toLng, mode);
  }
}

export async function getRouteSegment(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
  overrideMode?: TransitMode
): Promise<RouteSegment> {
  const key = routeKey(fromLat, fromLng, toLat, toLng, overrideMode);
  const cached = routeCache.get(key);
  if (cached && Date.now() < cached.expiresAt) return cached.segment;

  const pending = inFlight.get(key);
  if (pending) return pending;

  const promise = fetchRouteSegment(fromLat, fromLng, toLat, toLng, overrideMode)
    .then((segment) => {
      // Don't cache fallback segments — once the network recovers, the next
      // request should re-fetch real geometry instead of serving stale lines.
      if (!segment.fallback) {
        routeCache.set(key, { segment, expiresAt: Date.now() + ROUTE_TTL_MS });
      }
      return segment;
    })
    .finally(() => {
      inFlight.delete(key);
    });

  inFlight.set(key, promise);
  return promise;
}

export async function getRouteSegments(
  waypoints: { lat: number; lng: number; outgoingMode?: TransitMode }[]
): Promise<RouteSegment[]> {
  if (waypoints.length < 2) return [];

  return Promise.all(
    waypoints.slice(0, -1).map((waypoint, index) => {
      const next = waypoints[index + 1];
      return getRouteSegment(
        waypoint.lat,
        waypoint.lng,
        next.lat,
        next.lng,
        waypoint.outgoingMode
      );
    })
  );
}

export function formatTravelDuration(seconds: number): string {
  if (seconds < 60) return "< 1 min";
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  const remainderMins = mins % 60;
  return remainderMins > 0 ? `${hours}h ${remainderMins}m` : `${hours}h`;
}
