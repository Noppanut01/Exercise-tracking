import { body, bool, json, noContent, route, str } from "@/lib/server/http";
import { checkDate, parseCompletedSets } from "@/lib/server/log-input";
import { deleteLog, getLog, updateLog } from "@/lib/server/logs";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ date: string }> };

export const GET = route(async (_req: Request, { params }: Ctx) => json(await getLog(checkDate((await params).date))));

/** Partial update. completed_sets replaces the whole list; is_rest_day: true also clears activities. */
export const PUT = route(async (req: Request, { params }: Ctx) => {
  const date = checkDate((await params).date);
  const b = await body(req);
  return json(
    await updateLog(date, {
      is_rest_day: bool(b, "is_rest_day"),
      rest_day_note: str(b, "rest_day_note"),
      completed_sets: parseCompletedSets(b.completed_sets),
    })
  );
});

export const DELETE = route(async (_req: Request, { params }: Ctx) => {
  await deleteLog(checkDate((await params).date));
  return noContent();
});
