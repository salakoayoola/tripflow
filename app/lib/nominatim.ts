import { ActivityType, NominatimResult, Place } from "../types";

export interface ActivityPlaceResult {
  id: string;
  name: string;
  displayName: string;
  address: string;
  lat: number;
  lng: number;
  type: ActivityType;
  source: "osm" | "mapbox" | "airport";
  iata?: string;
  osmType?: string;
  osmClass?: string;
  osmId?: number;
}

export interface DestinationResult {
  id: string;
  name: string;
  displayName: string;
  country: string;
  lat: number;
  lng: number;
  type: string;
}

async function fetchFromApi<T>(path: string, params: URLSearchParams): Promise<T> {
  const url = `${path}?${params.toString()}`;
  let lastError: unknown;

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }
      return (await response.json()) as T;
    } catch (error) {
      lastError = error;
      if (attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 150));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Request failed");
}

export async function searchPlacesForActivity(
  query: string,
  viewbox?: { lat: number; lng: number; radius?: number }
): Promise<ActivityPlaceResult[]> {
  const normalized = query.trim();
  if (!normalized || normalized.length < 2) return [];

  const params = new URLSearchParams({ query: normalized });
  if (viewbox) {
    params.set("lat", String(viewbox.lat));
    params.set("lng", String(viewbox.lng));
    if (typeof viewbox.radius === "number") {
      params.set("radius", String(viewbox.radius));
    }
  }

  return fetchFromApi<ActivityPlaceResult[]>("/api/places/activity", params).catch(() => []);
}

export async function searchPlaces(
  query: string,
  limit = 10
): Promise<NominatimResult[]> {
  if (!query.trim()) return [];

  const params = new URLSearchParams({
    query,
    limit: String(limit),
  });

  return fetchFromApi<NominatimResult[]>("/api/places/search", params);
}

export async function reverseGeocode(
  lat: number,
  lng: number
): Promise<NominatimResult | null> {
  const params = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
  });
  return fetchFromApi<NominatimResult | null>("/api/places/reverse", params);
}

export function nominatimToPlace(result: NominatimResult): Place {
  return {
    id: `osm-${result.osm_id}`,
    name: result.namedetails?.name || result.display_name.split(",")[0],
    address: result.display_name,
    lat: parseFloat(result.lat),
    lng: parseFloat(result.lon),
    osmId: `${result.osm_type}-${result.osm_id}`,
    type: result.type,
  };
}

export function getPlacePhotoUrl(result: NominatimResult): string | undefined {
  if (result.extratags?.wikimedia_commons) {
    return `https://commons.wikimedia.org/wiki/Special:FilePath/${result.extratags.wikimedia_commons}`;
  }
  return undefined;
}

export async function searchDestinations(query: string): Promise<DestinationResult[]> {
  const normalized = query.trim();
  if (!normalized || normalized.length < 2) return [];

  const params = new URLSearchParams({ query: normalized });
  return fetchFromApi<DestinationResult[]>("/api/places/destinations", params).catch(
    () => []
  );
}
