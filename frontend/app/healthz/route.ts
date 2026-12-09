/** Railway health check. Public (skipped by the password middleware) and shows no data. */
export const dynamic = "force-dynamic";

export function GET() {
  return new Response("ok");
}
