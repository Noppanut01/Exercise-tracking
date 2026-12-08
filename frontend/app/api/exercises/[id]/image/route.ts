import { getExercise, replaceImages } from "@/lib/server/exercises";
import { fail, json, route } from "@/lib/server/http";
import { MAX_BYTES, saveMedia, sniff } from "@/lib/server/media";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

/** Your own picture or GIF (JPEG, PNG, GIF or WebP, up to 8 MB). */
export const POST = route(async (req: Request, { params }: Ctx) => {
  const { id } = await params;
  await getExercise(id);
  let file: FormDataEntryValue | null = null;
  try {
    file = (await req.formData()).get("file");
  } catch {
    fail(422, "Send the picture as a file.");
  }
  if (!(file instanceof Blob)) fail(422, "Send the picture as a file.");
  const bytes = new Uint8Array(await (file as Blob).arrayBuffer());
  if (bytes.length > MAX_BYTES) fail(413, "That picture is larger than 8 MB.");
  const ext = sniff(bytes);
  if (!ext) fail(415, "Use a JPEG, PNG, GIF or WebP picture.");
  return json(await replaceImages(id, [await saveMedia(bytes, ext!)], "upload"));
});

export const DELETE = route(async (_req: Request, { params }: Ctx) => json(await replaceImages((await params).id, [], null)));
