import { NominatimResult, Place } from '../types';

const NOMINATIM_BASE_URL = 'https://nominatim.openstreetmap.org';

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
      'User-Agent': 'TripFlow/1.0 (trip planning app)'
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
      'User-Agent': 'TripFlow/1.0 (trip planning app)'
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
