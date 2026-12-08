import { SESSION_COOKIE, authEnabled, verifySessionToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Whether sign-in is on, and whether this browser is signed in. Shows no data. */
export async function GET(req: Request) {
  const cookie = req.headers.get("cookie") ?? "";
  const token = cookie
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
  return Response.json({ auth_enabled: authEnabled(), signed_in: !authEnabled() || (await verifySessionToken(token)) });
}
