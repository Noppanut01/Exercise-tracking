import "server-only";
import { isISODate } from "./clock";
import { fail, str } from "./http";

/** A date in the URL or body: YYYY-MM-DD. */
export function checkDate(s: string | null | undefined, field = "date"): string {
  if (!s || !isISODate(s)) fail(422, `${field} must be a date like 2026-12-08.`);
  return s!;
}

/** completed_sets: [{ set_id, notes? }] */
export function parseCompletedSets(v: unknown): { set_id: string; notes: string | null }[] | undefined {
  if (v === undefined || v === null) return undefined;
  if (!Array.isArray(v)) fail(422, "completed_sets must be a list.");
  return (v as Record<string, unknown>[]).map((o) => ({
    set_id: str(o, "set_id", { required: true })!,
    notes: str(o, "notes") ?? null,
  }));
}
