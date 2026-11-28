/** Largest edge for uploaded photos; keeps phone pictures small on the server. */
const MAX_EDGE = 1200;
const MAX_GIF_BYTES = 8 * 1024 * 1024;

/**
 * Get a picked file ready to upload. GIFs stay as they are (shrinking would drop
 * the animation); other pictures are scaled down and re-encoded as JPEG.
 */
export async function prepareUpload(file: File): Promise<{ blob: Blob; name: string }> {
  if (file.type === "image/gif") {
    if (file.size > MAX_GIF_BYTES) throw new Error("That GIF is larger than 8 MB.");
    return { blob: file, name: file.name };
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This picture can't be opened here. Try a JPEG, PNG or GIF.");
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
  if (!blob) throw new Error("This picture can't be opened here. Try a JPEG, PNG or GIF.");
  return { blob, name: "picture.jpg" };
}
