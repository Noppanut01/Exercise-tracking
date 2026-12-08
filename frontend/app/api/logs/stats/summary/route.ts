import { json, route } from "@/lib/server/http";
import { getStats } from "@/lib/server/logs";

export const dynamic = "force-dynamic";

export const GET = route(async () => json(await getStats()));
