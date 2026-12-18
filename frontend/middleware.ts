/**
 * Sign-in gate (single user, one account made with `npm run create-user`).
 * Optimistic only: it checks the session cookie exists. Every API route re-checks the session
 * against the database (lib/server/http.ts `route`), and the login page bounces signed-in users.
 */
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/session-cookie";

export function middleware(req: NextRequest) {
  if (req.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  if (req.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ detail: "Sign in to continue." }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/login", req.url));
}

export const config = {
  // Everything except the login page and its API, Next's own static files, fonts and the health checks.
  matcher: ["/((?!login|api/auth|api/health|healthz|_next/static|_next/image|favicon.ico|fonts/).*)"],
};
