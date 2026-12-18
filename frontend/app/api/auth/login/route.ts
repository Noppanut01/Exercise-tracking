import { startSession, verifyPassword } from "@/lib/server/auth";
import { one } from "@/lib/server/db";
import { fail, json, route } from "@/lib/server/http";

export const dynamic = "force-dynamic";

// Verified against this when the username doesn't exist, so both failures take the same time.
const DUMMY_HASH = "scrypt$AAAAAAAAAAAAAAAAAAAAAA==$" + "A".repeat(86) + "==";
const WRONG = "That username and password don't match.";

export const POST = route(async (req: Request) => {
  let b: Record<string, unknown> = {};
  try {
    b = await req.json();
  } catch {}
  const username = typeof b.username === "string" ? b.username.trim() : "";
  const password = typeof b.password === "string" ? b.password : "";
  const user = await one<{ id: number; username: string; password_hash: string }>(
    `SELECT id, username, password_hash FROM users WHERE username = ?`,
    username
  );
  const ok = await verifyPassword(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !ok) fail(401, WRONG);
  await startSession(user!.id);
  return json({ user: { id: user!.id, username: user!.username } });
}, { public: true });
