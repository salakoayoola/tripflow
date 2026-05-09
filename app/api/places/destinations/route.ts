import { NextRequest, NextResponse } from "next/server";
import { getOrSetCachedAsync } from "@/app/lib/server/cache";
import {
  DestinationResult,
  searchDestinationsFromProviders,
} from "@/app/lib/server/geocoding";

const cache = new Map<string, { expiresAt: number; value: DestinationResult[] }>();
const inFlight = new Map<string, Promise<DestinationResult[]>>();
const CACHE_TTL_MS = 5 * 60 * 1000;

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("query")?.trim() || "";
  if (!query || query.length < 2) {
    return NextResponse.json([]);
  }

  let data: DestinationResult[] = [];
  try {
    data = await getOrSetCachedAsync(cache, inFlight, query, CACHE_TTL_MS, () =>
      searchDestinationsFromProviders(query)
    );
  } catch {
    data = [];
  }

  return NextResponse.json(data, {
    headers: { "Cache-Control": "public, max-age=120, stale-while-revalidate=300" },
  });
}
