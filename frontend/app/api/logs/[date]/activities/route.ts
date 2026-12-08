import { body, int, json, num, route, str } from "@/lib/server/http";
import { checkDate } from "@/lib/server/log-input";
import { addActivity } from "@/lib/server/logs";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ date: string }> };

/** Log a run, a game, etc. Creates the day's log if needed; a rest day becomes a workout day. */
export const POST = route(async (req: Request, { params }: Ctx) => {
  const date = checkDate((await params).date);
  const b = await body(req);
  const log = await addActivity(date, {
    exercise_id: str(b, "exercise_id", { required: true })!,
    duration_minutes: int(b, "duration_minutes", { required: true, min: 1, max: 1440 })!,
    distance_km: num(b, "distance_km", { gt: 0, max: 1000 }) ?? null,
    notes: str(b, "notes") ?? null,
  });
  return json(log, 201);
});
