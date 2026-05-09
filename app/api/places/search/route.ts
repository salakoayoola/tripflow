import { NextRequest, NextResponse } from "next/server";
import { getOrSetCachedAsync } from "@/app/lib/server/cache";
import { searchPlacesRaw } from "@/app/lib/server/geocoding";
import { NominatimResult } from "@/app/types";

const cache = new Map<string, { expiresAt: number; value: NominatimResult[] }>();
const inFlight = new Map<string, Promise<NominatimResult[]>>();
const CACHE_TTL_MS = 2 * 60 * 1000;

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("query")?.trim() || "";
  const limit = Number(request.nextUrl.searchParams.get("limit") || "10");
  if (!query) {
    return NextResponse.json([]);
  }

  const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.min(20, limit)) : 10;
  const cacheKey = `${query}|${safeLimit}`;

  let data: NominatimResult[] = [];
  try {
    data = await getOrSetCachedAsync(cache, inFlight, cacheKey, CACHE_TTL_MS, () =>
      searchPlacesRaw(query, safeLimit)
    );
  } catch {
    data = [];
  }

  return NextResponse.json(data, {
    headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=120" },
  });
}
