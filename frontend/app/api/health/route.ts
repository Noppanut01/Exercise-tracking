import { one } from "@/lib/server/db";
import { json, route } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  await one(`SELECT 1`);
  return json({ status: "ok", database: "connected" });
}, { public: true });
