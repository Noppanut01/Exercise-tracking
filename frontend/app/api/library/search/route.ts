import { json, route } from "@/lib/server/http";
import { searchLibrary } from "@/lib/server/library";

export const dynamic = "force-dynamic";

export const GET = route(async (req: Request) => {
  const p = new URL(req.url).searchParams;
  const limit = Number(p.get("limit") ?? 12);
  return json(await searchLibrary(p.get("q") ?? "", Number.isInteger(limit) ? limit : 12));
});
