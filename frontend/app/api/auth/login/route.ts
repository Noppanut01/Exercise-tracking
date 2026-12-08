import { authEnabled, createSessionToken, passwordMatches, sessionCookie } from "@/lib/auth";
import { body, json, route, str } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** POST { password } → sets the 30-day session cookie. */
export const POST = route(async (req: Request) => {
  if (!authEnabled()) return json({ ok: true });
  const password = str(await body(req), "password") ?? "";
  if (!(await passwordMatches(password))) {
    // Slow down guessing.
    await new Promise((r) => setTimeout(r, 800));
    return json({ detail: "That password didn't work. Try again." }, 401);
  }
  const res = json({ ok: true });
  res.headers.append("Set-Cookie", sessionCookie(await createSessionToken()));
  return res;
});
