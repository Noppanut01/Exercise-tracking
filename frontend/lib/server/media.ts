import "server-only";
import { getStore } from "@netlify/blobs";

/**
 * Exercise pictures in Netlify Blobs (site-wide store "media").
 * The region must be the same on every call, or reads silently miss; Singapore is closest to Thailand.
 */
const store = () => getStore({ name: "media", region: "ap-southeast-1", consistency: "strong" });

export const MAX_BYTES = 8 * 1024 * 1024;
const NAME_RE = /^[0-9a-f]{32}\.(jpg|png|gif|webp)$/;
export const MEDIA_TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp" };

/** File extension from the magic bytes; never trust the uploaded name or type. */
export function sniff(b: Uint8Array): string | null {
  const a = (i: number) => b[i];
  if (a(0) === 0xff && a(1) === 0xd8 && a(2) === 0xff) return "jpg";
  if (a(0) === 0x89 && a(1) === 0x50 && a(2) === 0x4e && a(3) === 0x47 && a(4) === 0x0d && a(5) === 0x0a && a(6) === 0x1a && a(7) === 0x0a) return "png";
  const head = new TextDecoder().decode(b.subarray(0, 12));
  if (head.startsWith("GIF87a") || head.startsWith("GIF89a")) return "gif";
  if (head.startsWith("RIFF") && head.slice(8, 12) === "WEBP") return "webp";
  return null;
}

export const isMediaName = (name: string) => NAME_RE.test(name);

export async function saveMedia(bytes: Uint8Array, ext: string, name?: string): Promise<string> {
  const key = name ?? `${crypto.randomUUID().replaceAll("-", "")}.${ext}`;
  await store().set(key, bytes.slice().buffer as ArrayBuffer, { metadata: { type: MEDIA_TYPES[ext] } });
  return key;
}

export async function getMedia(name: string): Promise<ArrayBuffer | null> {
  if (!isMediaName(name)) return null;
  // Check first: in `netlify dev`, get() on a missing key never resolves; getMetadata() returns null.
  if ((await store().getMetadata(name)) === null) return null;
  return store().get(name, { type: "arrayBuffer" });
}

export async function deleteMedia(names: string[]): Promise<void> {
  await Promise.all(names.filter(isMediaName).map((n) => store().delete(n)));
}

export async function listMedia(): Promise<string[]> {
  const { blobs } = await store().list();
  return blobs.map((b) => b.key).filter(isMediaName);
}
