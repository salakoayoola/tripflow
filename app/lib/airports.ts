import airportData from "./airports.json";

export interface Airport {
  iata: string;
  icao: string;
  name: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
}

const AIRPORTS: Airport[] = airportData as Airport[];

const BY_IATA = new Map<string, Airport>(
  AIRPORTS.map((a) => [a.iata.toUpperCase(), a])
);
const BY_ICAO = new Map<string, Airport>(
  AIRPORTS.map((a) => [a.icao.toUpperCase(), a])
);

const IATA_RE = /^[A-Za-z]{3}$/;
const ICAO_RE = /^[A-Za-z]{4}$/;

/**
 * Returns the matching airport for a 3-letter IATA or 4-letter ICAO query,
 * else null. Case-insensitive.
 */
export function lookupAirportByCode(query: string): Airport | null {
  const q = query.trim().toUpperCase();
  if (IATA_RE.test(q)) return BY_IATA.get(q) ?? null;
  if (ICAO_RE.test(q)) return BY_ICAO.get(q) ?? null;
  return null;
}

/**
 * Fuzzy search across name, city, country, IATA, ICAO. Used when a search
 * query plausibly refers to an airport (contains "airport", or returns no
 * geocoder results). Returns up to `limit` matches scored by relevance.
 */
export function searchAirports(query: string, limit = 5): Airport[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];

  type Scored = { airport: Airport; score: number };
  const results: Scored[] = [];

  for (const a of AIRPORTS) {
    const iata = a.iata.toLowerCase();
    const icao = a.icao.toLowerCase();
    const name = a.name.toLowerCase();
    const city = a.city.toLowerCase();

    let score = 0;
    if (iata === q || icao === q) score = 100;
    else if (city === q) score = 90;
    else if (name === q) score = 85;
    else if (city.startsWith(q)) score = 60;
    else if (name.startsWith(q)) score = 50;
    else if (name.includes(q) || city.includes(q)) score = 30;
    else if (a.country.toLowerCase().includes(q)) score = 10;

    if (score > 0) results.push({ airport: a, score });
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit).map((r) => r.airport);
}
