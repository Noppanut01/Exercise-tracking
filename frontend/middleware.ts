/**
 * Everything needs a signed-in session, except the sign-in page itself and a few public
 * files. Pages redirect to /login; API calls get 401 (the client then goes to /login).
 * Without APP_PASSWORD (local dev) sign-in is off.
 */
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, authEnabled, verifySessionToken } from "@/lib/auth";

const PUBLIC = ["/login", "/api/auth/login", "/api/auth/me", "/api/health", "/healthz"];

export async function middleware(req: NextRequest) {
  if (!authEnabled()) return NextResponse.next();
  const { pathname, search } = req.nextUrl;
  if (PUBLIC.includes(pathname)) return NextResponse.next();

  if (await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ detail: "Sign in first." }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except Next's own files, fonts and the favicon.
  matcher: ["/((?!_next/static|_next/image|fonts/|favicon.ico).*)"],
};
