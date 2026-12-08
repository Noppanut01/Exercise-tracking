import { body, bool, json, route, str } from "@/lib/server/http";
import { checkDate, parseCompletedSets } from "@/lib/server/log-input";
import { createLog, listLogs } from "@/lib/server/logs";

export const dynamic = "force-dynamic";

export const GET = route(async (req: Request) => {
  const p = new URL(req.url).searchParams;
  const start = p.get("start_date");
  const end = p.get("end_date");
  const limit = Number(p.get("limit") ?? 30);
  return json(
    await listLogs({
      start: start ? checkDate(start, "start_date") : undefined,
      end: end ? checkDate(end, "end_date") : undefined,
      limit: Number.isInteger(limit) && limit > 0 ? Math.min(limit, 10000) : 30,
    })
  );
});

export const POST = route(async (req: Request) => {
  const b = await body(req);
  const log = await createLog({
    date: checkDate(str(b, "date", { required: true })),
    is_rest_day: bool(b, "is_rest_day") ?? false,
    rest_day_note: str(b, "rest_day_note") ?? null,
    completed_sets: parseCompletedSets(b.completed_sets) ?? [],
  });
  return json(log, 201);
});
