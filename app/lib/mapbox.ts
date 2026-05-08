import { ActivityType } from "../types";
import type { ActivityPlaceResult, DestinationResult } from "./nominatim";

const TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
// Search Box API v1 (POI/brand-aware). Legacy /geocoding endpoint has poor
// POI coverage outside the US/UK so we use the newer one.
const SEARCH_BOX_FORWARD = "https://api.mapbox.com/search/searchbox/v1/forward";

export function isMapboxEnabled(): boolean {
  return !!TOKEN;
}

interface SearchBoxFeature {
  type: "Feature";
  geometry: { type: "Point"; coordinates: [number, number] }; // [lng, lat]
  properties: {
    mapbox_id: string;
    name: string;
    name_preferred?: string;
    place_formatted?: string;
    feature_type: string; // "poi", "address", "place", "country", ...
    poi_category?: string[];
    poi_category_ids?: string[];
    address?: string;
    context?: {
      country?: { name?: string };
      region?: { name?: string };
      place?: { name?: string };
      locality?: { name?: string };
    };
    maki?: string;
  };
}

interface SearchBoxResponse {
  features: SearchBoxFeature[];
}

/* ─── Map Search Box poi_category → ActivityType ───────── */

function inferTypeFromCategories(categories: string[] | undefined): ActivityType {
  if (!categories || categories.length === 0) return ActivityType.SIGHTSEEING;
  const set = new Set(categories.map((c) => c.toLowerCase()));

  // Order matters — most specific wins.
  if (
    set.has("airport") ||
    set.has("train_station") ||
    set.has("bus_station") ||
    set.has("ferry_terminal") ||
    set.has("transit") ||
    set.has("metro_station")
  ) {
    return ActivityType.TRANSPORT;
  }
  if (
    set.has("hotel") ||
    set.has("lodging") ||
    set.has("motel") ||
    set.has("hostel") ||
    set.has("guest_house") ||
    set.has("apartment_rental")
  ) {
    return ActivityType.ACCOMMODATION;
  }
  if (
    set.has("restaurant") ||
    set.has("food") ||
    set.has("cafe") ||
    set.has("coffee") ||
    set.has("bar") ||
    set.has("nightlife") ||
    set.has("bakery") ||
    set.has("fast_food") ||
    set.has("food_and_drink")
  ) {
    return ActivityType.FOOD;
  }
  if (
    set.has("museum") ||
    set.has("gallery") ||
    set.has("monument") ||
    set.has("attraction") ||
    set.has("landmark") ||
    set.has("historic_site") ||
    set.has("historic") ||
    set.has("castle") ||
    set.has("church") ||
    set.has("religious_site") ||
    set.has("temple") ||
    set.has("mosque")
  ) {
    return ActivityType.SIGHTSEEING;
  }
  if (
    set.has("shopping") ||
    set.has("shopping_mall") ||
    set.has("market") ||
    set.has("boutique") ||
    set.has("clothing_store") ||
    set.has("store")
  ) {
    return ActivityType.SHOPPING;
  }
  if (
    set.has("park") ||
    set.has("nature") ||
    set.has("beach") ||
    set.has("trail") ||
    set.has("garden") ||
    set.has("zoo") ||
    set.has("national_park")
  ) {
    return ActivityType.ACTIVITY;
  }
  return ActivityType.SIGHTSEEING;
}

async function fetchSearchBox(
  query: string,
  types: string,
  proximity?: { lat: number; lng: number },
  limit = 8
): Promise<SearchBoxFeature[]> {
  if (!TOKEN) return [];

  const params = new URLSearchParams({
    q: query,
    access_token: TOKEN,
    language: "en",
    limit: String(limit),
    types,
  });
  if (proximity) {
    params.set("proximity", `${proximity.lng},${proximity.lat}`);
  }

  const res = await fetch(`${SEARCH_BOX_FORWARD}?${params}`);
  if (!res.ok) return [];
  const data: SearchBoxResponse = await res.json();
  return data.features || [];
}

/* ─── Activity-level POI search ──────────────────────────── */

export async function searchPlacesViaMapbox(
  query: string,
  proximity?: { lat: number; lng: number }
): Promise<ActivityPlaceResult[]> {
  if (!query.trim() || query.length < 2) return [];

  const features = await fetchSearchBox(
    query,
    "poi,address,place",
    proximity
  );

  return features.map((f) => {
    const p = f.properties;
    const [lng, lat] = f.geometry.coordinates;
    return {
      id: `mapbox-${p.mapbox_id}`,
      name: p.name_preferred || p.name,
      displayName: p.place_formatted
        ? `${p.name}, ${p.place_formatted}`
        : p.name,
      address: p.place_formatted || p.address || p.name,
      lat,
      lng,
      type: inferTypeFromCategories(p.poi_category),
      source: "mapbox" as const,
    };
  });
}

/* ─── Destination (city/region) search ──────────────────── */

export async function searchDestinationsViaMapbox(
  query: string
): Promise<DestinationResult[]> {
  if (!query.trim() || query.length < 2) return [];

  const features = await fetchSearchBox(
    query,
    "country,region,district,place,locality",
    undefined,
    6
  );

  return features.map((f) => {
    const p = f.properties;
    const [lng, lat] = f.geometry.coordinates;
    const country = p.context?.country?.name ?? "";
    const displayName = country ? `${p.name}, ${country}` : p.name;
    return {
      id: `mapbox-${p.mapbox_id}`,
      name: p.name,
      displayName,
      country,
      lat,
      lng,
      type: p.feature_type,
    };
  });
}
