/**
 * One password for the whole app (single user, no accounts).
 * Set APP_PASSWORD in production; when it's unset (local dev) nothing is asked.
 * The browser shows its own sign-in prompt; any username works.
 */
import { NextResponse, type NextRequest } from "next/server";

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function middleware(req: NextRequest) {
  const password = process.env.APP_PASSWORD;
  if (!password) return NextResponse.next();

  const header = req.headers.get("authorization") ?? "";
  if (header.startsWith("Basic ")) {
    try {
      const decoded = atob(header.slice(6));
      const given = decoded.slice(decoded.indexOf(":") + 1);
      if (safeEqual(given, password)) return NextResponse.next();
    } catch {}
  }

  return new NextResponse("Sign in to open Workout Logger.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Workout Logger", charset="UTF-8"' },
  });
}

export const config = {
  // Everything except Next's own static files and the health check.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|healthz).*)"],
};
