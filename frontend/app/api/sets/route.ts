import { body, fail, json, route, str } from "@/lib/server/http";
import { createSet, listSets, parseSetExercise } from "@/lib/server/sets";

export const dynamic = "force-dynamic";

export const GET = route(async () => json(await listSets()));

export const POST = route(async (req: Request) => {
  const b = await body(req);
  const items = b.exercises ?? [];
  if (!Array.isArray(items)) fail(422, "exercises must be a list.");
  const set = await createSet({
    name: str(b, "name", { required: true, min: 1, max: 200 })!,
    description: str(b, "description") ?? null,
    exercises: (items as Record<string, unknown>[]).map(parseSetExercise),
  });
  return json(set, 201);
});
