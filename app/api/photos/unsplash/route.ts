import { NextRequest, NextResponse } from "next/server";
import {
  fetchUnsplashPhotoFromProvider,
  isUnsplashEnabledOnServer,
} from "@/app/lib/server/unsplash";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("query")?.trim() || "";
  if (!query) return NextResponse.json({ url: null }, { status: 400 });
  if (!isUnsplashEnabledOnServer()) return NextResponse.json({ url: null });

  const url = await fetchUnsplashPhotoFromProvider(query);
  return NextResponse.json(
    { url },
    {
      headers: { "Cache-Control": "public, max-age=600, stale-while-revalidate=86400" },
    }
  );
}
