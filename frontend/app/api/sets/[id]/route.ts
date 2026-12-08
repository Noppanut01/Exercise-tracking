import { body, fail, json, noContent, route, str } from "@/lib/server/http";
import { deleteSet, getSet, parseSetExercise, updateSet } from "@/lib/server/sets";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export const GET = route(async (_req: Request, { params }: Ctx) => json(await getSet((await params).id)));

export const PUT = route(async (req: Request, { params }: Ctx) => {
  const b = await body(req);
  if (b.exercises !== undefined && b.exercises !== null && !Array.isArray(b.exercises)) fail(422, "exercises must be a list.");
  return json(
    await updateSet((await params).id, {
      name: str(b, "name", { min: 1, max: 200 }),
      description: str(b, "description"),
      exercises: Array.isArray(b.exercises) ? (b.exercises as Record<string, unknown>[]).map(parseSetExercise) : undefined,
    })
  );
});

export const DELETE = route(async (_req: Request, { params }: Ctx) => {
  await deleteSet((await params).id);
  return noContent();
});
