import { NextRequest, NextResponse } from "next/server";
import { getOrSetCachedAsync } from "@/app/lib/server/cache";
import { reverseGeocodeRaw } from "@/app/lib/server/geocoding";
import { NominatimResult } from "@/app/types";

const cache = new Map<string, { expiresAt: number; value: NominatimResult | null }>();
const inFlight = new Map<string, Promise<NominatimResult | null>>();
const CACHE_TTL_MS = 30 * 60 * 1000;

export async function GET(request: NextRequest) {
  const lat = Number(request.nextUrl.searchParams.get("lat"));
  const lng = Number(request.nextUrl.searchParams.get("lng"));

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json(null, { status: 400 });
  }

  const cacheKey = `${lat.toFixed(5)},${lng.toFixed(5)}`;
  let data: NominatimResult | null = null;
  try {
    data = await getOrSetCachedAsync(cache, inFlight, cacheKey, CACHE_TTL_MS, () =>
      reverseGeocodeRaw(lat, lng)
    );
  } catch {
    data = null;
  }

  return NextResponse.json(data, {
    headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=1800" },
  });
}
