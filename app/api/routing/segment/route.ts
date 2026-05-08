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

  const segment = await getRouteSegmentFromProviders(
    fromLat,
    fromLng,
    toLat,
    toLng,
    overrideMode
  );

  return NextResponse.json(segment, {
    headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" },
  });
}
