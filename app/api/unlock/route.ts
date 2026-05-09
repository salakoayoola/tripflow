import { NextResponse, type NextRequest } from "next/server";

const COOKIE_NAME = "tinerari-demo";
const COOKIE_MAX_AGE = 60 * 60 * 24; // 24 hours

/**
 * POST /api/unlock — validates the demo password and sets the unlock cookie.
 * DELETE /api/unlock — clears the cookie (sign-out).
 *
 * If DEMO_PASSWORD is unset on the server, POST is a no-op success and the
 * gate is effectively disabled. Useful for local dev without the env var.
 */

interface UnlockBody {
  password?: unknown;
}

export async function POST(request: NextRequest) {
  const expected = process.env.DEMO_PASSWORD;
  if (!expected) {
    // Gate disabled — accept anything, no cookie needed.
    return NextResponse.json({ ok: true });
  }

  let body: UnlockBody = {};
  try {
    body = (await request.json()) as UnlockBody;
  } catch {
    body = {};
  }

  if (typeof body.password !== "string" || body.password !== expected) {
    return NextResponse.json(
      { ok: false, error: "Wrong password" },
      { status: 401 }
    );
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE_NAME, "unlocked", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(COOKIE_NAME);
  return response;
}
