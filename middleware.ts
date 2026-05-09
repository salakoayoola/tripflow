import { NextResponse, type NextRequest } from "next/server";

/**
 * Demo-password gate.
 *
 * When `DEMO_PASSWORD` is set, the trips list, trip detail pages, and the
 * upstream-touching API routes (places, routing, photos) require a valid
 * unlock cookie. The hero (/) and the /unlock page itself stay public so
 * visitors can see the marketing surface and enter the password.
 *
 * When `DEMO_PASSWORD` is unset (e.g. local dev without configuring it),
 * the gate is a no-op — every route is public. This lets self-hosters
 * deploy without forcing auth.
 */

const COOKIE_NAME = "tinerari-demo";
const PROTECTED_PAGE_PREFIXES = ["/trips", "/trip"];
const PROTECTED_API_PREFIXES = ["/api/places", "/api/routing", "/api/photos"];

function isProtectedPath(pathname: string): "page" | "api" | null {
  if (PROTECTED_API_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return "api";
  }
  if (PROTECTED_PAGE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return "page";
  }
  return null;
}

export function middleware(request: NextRequest) {
  // Gate disabled when no password is configured. Self-hosters with no
  // DEMO_PASSWORD env var get the app fully open, same as before.
  const password = process.env.DEMO_PASSWORD;
  if (!password) return NextResponse.next();

  const { pathname } = request.nextUrl;
  const protection = isProtectedPath(pathname);
  if (!protection) return NextResponse.next();

  const cookie = request.cookies.get(COOKIE_NAME);
  if (cookie?.value === "unlocked") return NextResponse.next();

  if (protection === "api") {
    return NextResponse.json({ error: "Locked" }, { status: 401 });
  }

  // Send the user to /unlock with a `next` param so we can return them
  // to the original page after they enter the password.
  const url = request.nextUrl.clone();
  url.pathname = "/unlock";
  url.searchParams.set("next", pathname + (request.nextUrl.search || ""));
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/trips/:path*",
    "/trip/:path*",
    "/api/places/:path*",
    "/api/routing/:path*",
    "/api/photos/:path*",
  ],
};
