import { NextRequest, NextResponse } from "next/server";
import {
  getRouteSegmentFromProviders,
  TransitMode,
} from "@/app/lib/server/routing";

const ALLOWED_MODES: TransitMode[] = ["driving", "walking", "cycling", "flight"];

export async function GET(request: NextRequest) {
  const fromLat = Number(request.nextUrl.searchParams.get("fromLat"));
  const fromLng = Number(request.nextUrl.searchParams.get("fromLng"));
  const toLat = Number(request.nextUrl.searchParams.get("toLat"));
  const toLng = Number(request.nextUrl.searchParams.get("toLng"));
  const mode = request.nextUrl.searchParams.get("mode");

  if (![fromLat, fromLng, toLat, toLng].every((value) => Number.isFinite(value))) {
    return NextResponse.json({ error: "Invalid coordinates" }, { status: 400 });
  }

  const overrideMode = ALLOWED_MODES.includes(mode as TransitMode)
    ? (mode as TransitMode)
    : undefined;

  // Backstop: provider chain has internal fallbacks, but if anything still
  // throws (e.g., AbortController), serve a sentinel straight-line segment
  // so the client never sees a 500.
  let segment;
  try {
    segment = await getRouteSegmentFromProviders(
      fromLat,
      fromLng,
      toLat,
      toLng,
      overrideMode
    );
  } catch {
    segment = {
      from: { lat: fromLat, lng: fromLng },
      to: { lat: toLat, lng: toLng },
      mode: overrideMode ?? ("driving" as TransitMode),
      coords: [
        [fromLat, fromLng],
        [toLat, toLng],
      ],
      durationSeconds: 0,
      distanceKm: 0,
      fallback: true,
    };
  }

  return NextResponse.json(segment, {
    headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" },
  });
}
