import { json, route } from "@/lib/server/http";
import { getMedia, MEDIA_TYPES } from "@/lib/server/media";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ name: string }> };

/** Serve a stored picture. Names are content-unique, so the browser may cache them for good. */
export const GET = route(async (_req: Request, { params }: Ctx) => {
  const { name } = await params;
  const data = await getMedia(name);
  if (!data) return json({ detail: "Not found" }, 404);
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": MEDIA_TYPES[name.split(".")[1]] ?? "application/octet-stream",
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
});
