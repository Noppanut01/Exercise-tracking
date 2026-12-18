import { CATEGORIES, deleteExercise, getExercise, updateExercise } from "@/lib/server/exercises";
import { body, json, noContent, oneOf, route, str } from "@/lib/server/http";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export const GET = route(async (_req: Request, { params }: Ctx) => json(await getExercise((await params).id)));

export const PUT = route(async (req: Request, { params }: Ctx) => {
  const b = await body(req);
  return json(
    await updateExercise((await params).id, {
      name: str(b, "name", { min: 1, max: 200 }),
      category: oneOf(b, "category", CATEGORIES),
      // An explicit null clears the description, as before.
      description: b.description === null ? null : str(b, "description"),
    })
  );
});

export const DELETE = route(async (_req: Request, { params }: Ctx) => {
  await deleteExercise((await params).id);
  return noContent();
});
