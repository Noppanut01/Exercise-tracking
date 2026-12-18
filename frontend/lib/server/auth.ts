/**
 * Sign-in sessions, as in Kept: one account in `users` (created with `npm run create-user`), and a
 * random cookie token whose SHA-256 is the `sessions` row id, so a leaked database can't be replayed.
 */
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "../session-cookie";
import { one, run } from "./db";

export { verifyPassword } from "./password";

const SESSION_DAYS = 30;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function startSession(userId: number): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  await run(`DELETE FROM sessions WHERE expires_at < ?`, Date.now());
  await run(`INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)`, hashToken(token), userId, expiresAt);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expiresAt),
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await run(`DELETE FROM sessions WHERE id = ?`, hashToken(token));
  store.delete(SESSION_COOKIE);
}

export type CurrentUser = { id: number; username: string };

/** The signed-in user, or null. This is the real check; the middleware only does an optimistic redirect. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = await one<CurrentUser>(
    `SELECT u.id, u.username FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND s.expires_at > ?`,
    hashToken(token),
    Date.now()
  );
  return row ?? null;
}
