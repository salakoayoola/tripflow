import { ActivityType, NominatimResult } from "@/app/types";
import {
  isMapboxEnabled,
  searchDestinationsViaMapbox,
  searchPlacesViaMapbox,
} from "@/app/lib/mapbox";
import { Airport, lookupAirportByCode, searchAirports } from "@/app/lib/airports";
import { fetchJsonWithRetry } from "./http";

const NOMINATIM_BASE_URL = "https://nominatim.openstreetmap.org";
const NOMINATIM_HEADERS = {
  "User-Agent": "Tinerari/1.0 (trip planning app)",
};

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

function inferActivityType(result: NominatimResult): ActivityType {
  const { class: cls, type } = result;

  if (
    cls === "amenity" &&
    [
      "restaurant",
      "cafe",
      "bar",
      "pub",
      "fast_food",
      "food_court",
      "ice_cream",
      "biergarten",
    ].includes(type)
  ) {
    return ActivityType.FOOD;
  }
  if (
    cls === "tourism" &&
    ["museum", "gallery", "attraction", "artwork", "viewpoint", "theme_park", "zoo"].includes(type)
  ) {
    return ActivityType.SIGHTSEEING;
  }
  if (cls === "historic") return ActivityType.SIGHTSEEING;
  if (
    cls === "amenity" &&
    ["place_of_worship", "theatre", "cinema", "arts_centre"].includes(type)
  ) {
    return ActivityType.SIGHTSEEING;
  }
  if (
    cls === "tourism" &&
    ["hotel", "hostel", "motel", "guest_house", "apartment", "camp_site", "caravan_site"].includes(type)
  ) {
    return ActivityType.ACCOMMODATION;
  }
  if (cls === "aeroway" || cls === "railway") return ActivityType.TRANSPORT;
  if (cls === "amenity" && ["bus_station", "ferry_terminal", "taxi"].includes(type)) {
    return ActivityType.TRANSPORT;
  }
  if (cls === "shop") return ActivityType.SHOPPING;
  if (
    cls === "leisure" &&
    ["park", "garden", "playground", "sports_centre", "swimming_pool", "beach_resort", "nature_reserve"].includes(type)
  ) {
    return ActivityType.ACTIVITY;
  }

  return ActivityType.SIGHTSEEING;
}

function airportToResult(a: Airport): ActivityPlaceResult {
  return {
    id: `airport-${a.iata}`,
    name: `${a.iata} · ${a.name}`,
    displayName: `${a.iata} — ${a.name}, ${a.city}, ${a.country}`,
    address: `${a.city}, ${a.country}`,
    lat: a.lat,
    lng: a.lng,
    type: ActivityType.TRANSPORT,
    source: "airport",
    iata: a.iata,
  };
}

async function searchPlacesViaNominatim(
  query: string,
  viewbox?: { lat: number; lng: number; radius?: number }
): Promise<ActivityPlaceResult[]> {
  const params = new URLSearchParams({
    q: query,
    format: "json",
    limit: "8",
    addressdetails: "1",
    namedetails: "1",
    "accept-language": "en",
    dedupe: "1",
  });

  if (viewbox) {
    const radius = viewbox.radius || 0.5;
    params.set(
      "viewbox",
      `${viewbox.lng - radius},${viewbox.lat + radius},${viewbox.lng + radius},${viewbox.lat - radius}`
    );
    params.set("bounded", "0");
  }

  const data = await fetchJsonWithRetry<NominatimResult[]>(
    `${NOMINATIM_BASE_URL}/search?${params}`,
    { headers: NOMINATIM_HEADERS },
    { attempts: 3, timeoutMs: 9000 }
  ).catch(() => []);

  return data.map((result) => {
    const primaryName = result.namedetails?.name || result.display_name.split(",")[0];
    return {
      id: `osm-${result.osm_id}`,
      name: primaryName,
      displayName: result.display_name,
      address: result.display_name,
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon),
      type: inferActivityType(result),
      source: "osm",
      osmType: result.osm_type,
      osmClass: result.class,
      osmId: result.osm_id,
    };
  });
}

export async function searchPlacesForActivityFromProviders(
  query: string,
  viewbox?: { lat: number; lng: number; radius?: number }
): Promise<ActivityPlaceResult[]> {
  const normalized = query.trim();
  if (!normalized || normalized.length < 2) return [];

  const exactAirport = lookupAirportByCode(normalized);
  const airportCodeResults = exactAirport ? [airportToResult(exactAirport)] : [];

  const proximity = viewbox ? { lat: viewbox.lat, lng: viewbox.lng } : undefined;
  const geocoderResults = isMapboxEnabled()
    ? await searchPlacesViaMapbox(normalized, proximity)
    : await searchPlacesViaNominatim(normalized, viewbox);

  const looksAirporty =
    /\bairport\b/i.test(normalized) ||
    /\baeropuerto\b/i.test(normalized) ||
    /\baéroport\b/i.test(normalized) ||
    /\bflughafen\b/i.test(normalized);

  const airportFallback =
    looksAirporty && !exactAirport ? searchAirports(normalized, 3).map(airportToResult) : [];

  const deduped = new Set<string>();
  return [...airportCodeResults, ...airportFallback, ...geocoderResults].filter((result) => {
    if (deduped.has(result.id)) return false;
    deduped.add(result.id);
    return true;
  });
}

export async function searchDestinationsFromProviders(
  query: string
): Promise<DestinationResult[]> {
  const normalized = query.trim();
  if (!normalized || normalized.length < 2) return [];

  if (isMapboxEnabled()) {
    return searchDestinationsViaMapbox(normalized);
  }

  const params = new URLSearchParams({
    q: normalized,
    format: "json",
    limit: "6",
    addressdetails: "1",
    "accept-language": "en",
    dedupe: "1",
  });

  const data = await fetchJsonWithRetry<NominatimResult[]>(
    `${NOMINATIM_BASE_URL}/search?${params}`,
    { headers: NOMINATIM_HEADERS },
    { attempts: 3, timeoutMs: 9000 }
  ).catch(() => []);

  const destinationTypes = new Set([
    "city",
    "town",
    "village",
    "hamlet",
    "municipality",
    "country",
    "state",
    "county",
    "island",
    "archipelago",
    "administrative",
    "suburb",
    "borough",
    "quarter",
    "neighbourhood",
  ]);

  return data
    .filter(
      (result) =>
        destinationTypes.has(result.type) ||
        result.class === "boundary" ||
        result.class === "place"
    )
    .map((result) => {
      const city = result.address?.city || result.address?.town || result.address?.village || "";
      const country = result.address?.country || "";
      const primaryName = city || result.display_name.split(",")[0];
      return {
        id: `osm-${result.osm_id}`,
        name: primaryName,
        displayName: country ? `${primaryName}, ${country}` : primaryName,
        country,
        lat: parseFloat(result.lat),
        lng: parseFloat(result.lon),
        type: result.type,
      };
    });
}

export async function searchPlacesRaw(
  query: string,
  limit = 10
): Promise<NominatimResult[]> {
  const normalized = query.trim();
  if (!normalized) return [];

  const params = new URLSearchParams({
    q: normalized,
    format: "json",
    limit: String(limit),
    addressdetails: "1",
    extratags: "1",
    namedetails: "1",
  });

  return fetchJsonWithRetry<NominatimResult[]>(
    `${NOMINATIM_BASE_URL}/search?${params}`,
    { headers: NOMINATIM_HEADERS },
    { attempts: 3, timeoutMs: 9000 }
  );
}

export async function reverseGeocodeRaw(
  lat: number,
  lng: number
): Promise<NominatimResult | null> {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lng),
    format: "json",
    addressdetails: "1",
  });

  return fetchJsonWithRetry<NominatimResult>(
    `${NOMINATIM_BASE_URL}/reverse?${params}`,
    { headers: NOMINATIM_HEADERS },
    { attempts: 3, timeoutMs: 9000 }
  ).catch(() => null);
}
