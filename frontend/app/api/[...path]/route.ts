/**
 * Proxy: /api/<path> → BACKEND_URL/<path>.
 * In production the backend is only reachable on the private network, so the
 * browser talks to this app alone (one origin, one password, no CORS).
 * BACKEND_URL is read at request time, so it can change without a rebuild.
 */
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

const HOP_BY_HOP = ["connection", "keep-alive", "transfer-encoding", "host", "authorization", "content-length"];
// The backend is a private hop. Forwarded headers from an outer proxy (Tailscale serve, Railway)
// would make uvicorn build redirects like https://127.0.0.1:8100/... that the plain-http backend can't answer.
const FORWARDED = ["forwarded", "x-forwarded-for", "x-forwarded-proto", "x-forwarded-host", "x-forwarded-port", "x-real-ip"];

async function proxy(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const base = (process.env.BACKEND_URL || "http://localhost:8000").replace(/\/$/, "");
  const target = `${base}/${path.map(encodeURIComponent).join("/")}${req.nextUrl.search}`;

  const headers = new Headers(req.headers);
  for (const h of [...HOP_BY_HOP, ...FORWARDED]) headers.delete(h);

  const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer();

  let res: Response;
  try {
    // Follows the backend's trailing-slash 307s server-side (body is a buffer, so it can be resent).
    res = await fetch(target, { method: req.method, headers, body, redirect: "follow", cache: "no-store" });
  } catch {
    return Response.json({ detail: "The server can't be reached right now." }, { status: 502 });
  }

  const out = new Headers(res.headers);
  for (const h of ["content-encoding", "content-length", "transfer-encoding", "connection"]) out.delete(h);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: out });
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
