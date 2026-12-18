import { getExercise, replaceImages } from "@/lib/server/exercises";
import { body, json, route, str } from "@/lib/server/http";
import { copyLibraryFrames } from "@/lib/server/library";
import { deleteMedia } from "@/lib/server/media";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

/** Copy a free-exercise-db entry's frames and use them as this exercise's picture. */
export const POST = route(async (req: Request, { params }: Ctx) => {
  const { id } = await params;
  const libraryId = str(await body(req), "library_id", { required: true, min: 1 })!;
  await getExercise(id);
  const files = await copyLibraryFrames(libraryId);
  try {
    return json(await replaceImages(id, files, `library:${libraryId}`));
  } catch (e) {
    await deleteMedia(files);
    throw e;
  }
});
