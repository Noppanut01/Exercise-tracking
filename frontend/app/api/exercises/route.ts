import { createExercise, listExercises, CATEGORIES } from "@/lib/server/exercises";
import { body, fail, json, oneOf, route, str } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async (req: Request) => {
  const category = new URL(req.url).searchParams.get("category") ?? undefined;
  if (category && !(CATEGORIES as readonly string[]).includes(category)) fail(422, "category must be one of strength, cardio, flexibility, sports, other.");
  return json(await listExercises(category));
});

export const POST = route(async (req: Request) => {
  const b = await body(req);
  const ex = await createExercise({
    name: str(b, "name", { required: true, min: 1, max: 200 })!,
    category: oneOf(b, "category", CATEGORIES, "other")!,
    description: str(b, "description") ?? null,
  });
  return json(ex, 201);
});
