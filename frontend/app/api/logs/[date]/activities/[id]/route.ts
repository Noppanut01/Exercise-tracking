import { json, route } from "@/lib/server/http";
import { checkDate } from "@/lib/server/log-input";
import { removeActivity } from "@/lib/server/logs";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ date: string; id: string }> };

/** Returns the day's log, or null when the day was left empty and its log removed. */
export const DELETE = route(async (_req: Request, { params }: Ctx) => {
  const { date, id } = await params;
  return json(await removeActivity(checkDate(date), id));
});
