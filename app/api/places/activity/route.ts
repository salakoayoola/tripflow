import { NextRequest, NextResponse } from "next/server";
import { getOrSetCachedAsync } from "@/app/lib/server/cache";
import {
  ActivityPlaceResult,
  searchPlacesForActivityFromProviders,
} from "@/app/lib/server/geocoding";

const cache = new Map<string, { expiresAt: number; value: ActivityPlaceResult[] }>();
const inFlight = new Map<string, Promise<ActivityPlaceResult[]>>();
const CACHE_TTL_MS = 2 * 60 * 1000;

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("query")?.trim() || "";
  if (!query || query.length < 2) {
    return NextResponse.json([]);
  }

  const latParam = request.nextUrl.searchParams.get("lat");
  const lngParam = request.nextUrl.searchParams.get("lng");
  const radiusParam = request.nextUrl.searchParams.get("radius");

  const lat = latParam ? Number(latParam) : null;
  const lng = lngParam ? Number(lngParam) : null;
  const radius = radiusParam ? Number(radiusParam) : undefined;
  const viewbox =
    Number.isFinite(lat) && Number.isFinite(lng)
      ? {
          lat: lat as number,
          lng: lng as number,
          ...(Number.isFinite(radius) ? { radius } : {}),
        }
      : undefined;

  const cacheKey = `${query}|${viewbox?.lat ?? ""}|${viewbox?.lng ?? ""}|${viewbox?.radius ?? ""}`;

  const data = await getOrSetCachedAsync(
    cache,
    inFlight,
    cacheKey,
    CACHE_TTL_MS,
    () => searchPlacesForActivityFromProviders(query, viewbox)
  );

  return NextResponse.json(data, {
    headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=120" },
  });
}
