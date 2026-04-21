import { NominatimResult, Place, ActivityType } from '../types';

const NOMINATIM_BASE_URL = 'https://nominatim.openstreetmap.org';

/**
 * Infer ActivityType from Nominatim class/type.
 * Maps OSM categories to our activity types.
 */
export function inferActivityType(result: NominatimResult): ActivityType {
  const { class: cls, type } = result;
  
  // Food & Drink
  if (cls === 'amenity' && ['restaurant', 'cafe', 'bar', 'pub', 'fast_food', 'food_court', 'ice_cream', 'biergarten'].includes(type)) {
    return ActivityType.FOOD;
  }
  
  // Sightseeing / Tourism
  if (cls === 'tourism' && ['museum', 'gallery', 'attraction', 'artwork', 'viewpoint', 'theme_park', 'zoo'].includes(type)) {
    return ActivityType.SIGHTSEEING;
  }
  if (cls === 'historic') return ActivityType.SIGHTSEEING;
  if (cls === 'amenity' && ['place_of_worship', 'theatre', 'cinema', 'arts_centre'].includes(type)) {
    return ActivityType.SIGHTSEEING;
  }
  
  // Accommodation
  if (cls === 'tourism' && ['hotel', 'hostel', 'motel', 'guest_house', 'apartment', 'camp_site', 'caravan_site'].includes(type)) {
    return ActivityType.ACCOMMODATION;
  }
  
  // Transport
  if (cls === 'aeroway' || cls === 'railway') return ActivityType.TRANSPORT;
  if (cls === 'amenity' && ['bus_station', 'ferry_terminal', 'taxi'].includes(type)) {
    return ActivityType.TRANSPORT;
  }
  
  // Shopping
  if (cls === 'shop') return ActivityType.SHOPPING;
  
  // Activity / Leisure
  if (cls === 'leisure' && ['park', 'garden', 'playground', 'sports_centre', 'swimming_pool', 'beach_resort', 'nature_reserve'].includes(type)) {
    return ActivityType.ACTIVITY;
  }
  
  return ActivityType.SIGHTSEEING; // default for places
}

/**
 * Activity-level place search — returns results suitable for the inline add bar.
 * Searches near the trip's destination for maximum relevance.
 */
export interface ActivityPlaceResult {
  id: string;
  name: string;
  displayName: string;
  address: string;
  lat: number;
  lng: number;
  type: ActivityType;
  osmType: string;
  osmClass: string;
  osmId: number;
}

export async function searchPlacesForActivity(
  query: string,
  viewbox?: { lat: number; lng: number; radius?: number }
): Promise<ActivityPlaceResult[]> {
  if (!query.trim() || query.length < 2) return [];

  const params = new URLSearchParams({
    q: query,
    format: 'json',
    limit: '8',
    addressdetails: '1',
    namedetails: '1',
    'accept-language': 'en',
    dedupe: '1',
  });
  
  // Bias results toward the trip destination
  if (viewbox) {
    const r = viewbox.radius || 0.5; // degrees (~55km)
    params.set('viewbox', `${viewbox.lng - r},${viewbox.lat + r},${viewbox.lng + r},${viewbox.lat - r}`);
    params.set('bounded', '0'); // prefer but don't restrict
  }

  const response = await fetch(`${NOMINATIM_BASE_URL}/search?${params}`, {
    headers: { 'User-Agent': 'Tinerari/1.0 (trip planning app)' }
  });

  if (!response.ok) return [];

  const data: NominatimResult[] = await response.json();

  return data.map(r => {
    const primaryName = r.namedetails?.name || r.display_name.split(',')[0];
    return {
      id: `osm-${r.osm_id}`,
      name: primaryName,
      displayName: r.display_name,
      address: r.display_name,
      lat: parseFloat(r.lat),
      lng: parseFloat(r.lon),
      type: inferActivityType(r),
      osmType: r.osm_type,
      osmClass: r.class,
      osmId: r.osm_id,
    };
  });
}




export async function searchPlaces(query: string, limit: number = 10): Promise<NominatimResult[]> {
  if (!query.trim()) return [];
  
  const params = new URLSearchParams({
    q: query,
    format: 'json',
    limit: limit.toString(),
    addressdetails: '1',
    extratags: '1',
    namedetails: '1'
  });
  
  const response = await fetch(`${NOMINATIM_BASE_URL}/search?${params}`, {
    headers: {
      'User-Agent': 'Tinerari/1.0 (trip planning app)'
    }
  });
  
  if (!response.ok) {
    throw new Error('Failed to search places');
  }
  
  return response.json();
}

export async function reverseGeocode(lat: number, lng: number): Promise<NominatimResult | null> {
  const params = new URLSearchParams({
    lat: lat.toString(),
    lon: lng.toString(),
    format: 'json',
    addressdetails: '1'
  });
  
  const response = await fetch(`${NOMINATIM_BASE_URL}/reverse?${params}`, {
    headers: {
      'User-Agent': 'Tinerari/1.0 (trip planning app)'
    }
  });
  
  if (!response.ok) {
    throw new Error('Failed to reverse geocode');
  }
  
  return response.json();
}

export function nominatimToPlace(result: NominatimResult): Place {
  return {
    id: `osm-${result.osm_id}`,
    name: result.namedetails?.name || result.display_name.split(',')[0],
    address: result.display_name,
    lat: parseFloat(result.lat),
    lng: parseFloat(result.lon),
    osmId: `${result.osm_type}-${result.osm_id}`,
    type: result.type
  };
}

export function getPlacePhotoUrl(result: NominatimResult): string | undefined {
  // Wikimedia Commons images if available
  if (result.extratags?.wikimedia_commons) {
    return `https://commons.wikimedia.org/wiki/Special:FilePath/${result.extratags.wikimedia_commons}`;
  }
  return undefined;
}

/**
 * City/region-level autocomplete for the trip creation "destination" field.
 * Returns simplified results suitable for a dropdown.
 */
export interface DestinationResult {
  id: string;
  name: string;          // e.g. "Tokyo"
  displayName: string;   // e.g. "Tokyo, Japan"
  country: string;
  lat: number;
  lng: number;
  type: string;          // city, country, state, etc.
}

export async function searchDestinations(query: string): Promise<DestinationResult[]> {
  if (!query.trim() || query.length < 2) return [];

  const params = new URLSearchParams({
    q: query,
    format: 'json',
    limit: '6',
    addressdetails: '1',
    'accept-language': 'en',
    dedupe: '1',
  });

  const response = await fetch(`${NOMINATIM_BASE_URL}/search?${params}`, {
    headers: {
      'User-Agent': 'Tinerari/1.0 (trip planning app)'
    }
  });

  if (!response.ok) return [];

  const data: NominatimResult[] = await response.json();
  
  // Filter to places that make sense as trip destinations
  // (cities, towns, countries, islands, states — NOT individual buildings/roads)
  const destinationTypes = new Set([
    'city', 'town', 'village', 'hamlet', 'municipality',
    'country', 'state', 'county', 'island', 'archipelago',
    'administrative', 'suburb', 'borough', 'quarter', 'neighbourhood',
  ]);

  return data
    .filter(r => destinationTypes.has(r.type) || r.class === 'boundary' || r.class === 'place')
    .map(r => {
      const city = r.address?.city || r.address?.town || r.address?.village || '';
      const country = r.address?.country || '';
      const primaryName = city || r.display_name.split(',')[0];
      
      return {
        id: `osm-${r.osm_id}`,
        name: primaryName,
        displayName: country ? `${primaryName}, ${country}` : primaryName,
        country,
        lat: parseFloat(r.lat),
        lng: parseFloat(r.lon),
        type: r.type,
      };
    });
}

