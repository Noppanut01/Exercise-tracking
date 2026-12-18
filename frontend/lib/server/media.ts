import fs from "node:fs/promises";
import path from "node:path";
import { DATABASE_DIR } from "./db";

/**
 * Exercise pictures. On Vercel they live in a private Vercel Blob store under `media/` (used when the
 * store is connected: BLOB_READ_WRITE_TOKEN or BLOB_STORE_ID). Otherwise on disk next to the database
 * ($DATABASE_DIR/media), so one folder holds all the data.
 */
export const MEDIA_DIR = path.join(DATABASE_DIR, "media");
const IN_BLOB = !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
const blob = () => import("@vercel/blob");
const key = (name: string) => `media/${name}`;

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

export async function saveMedia(bytes: Uint8Array, ext: string): Promise<string> {
  const name = `${crypto.randomUUID().replaceAll("-", "")}.${ext}`;
  if (IN_BLOB) {
    const { put } = await blob();
    await put(key(name), Buffer.from(bytes), { access: "private", addRandomSuffix: false, contentType: MEDIA_TYPES[ext] });
    return name;
  }
  await fs.mkdir(MEDIA_DIR, { recursive: true });
  await fs.writeFile(path.join(MEDIA_DIR, name), bytes);
  return name;
}

export async function getMedia(name: string): Promise<Buffer | null> {
  if (!isMediaName(name)) return null;
  if (IN_BLOB) {
    const { get } = await blob();
    const found = await get(key(name), { access: "private" });
    return found ? Buffer.from(await new Response(found.stream).arrayBuffer()) : null;
  }
  try {
    return await fs.readFile(path.join(MEDIA_DIR, name));
  } catch {
    return null;
  }
}

export async function deleteMedia(names: string[]): Promise<void> {
  if (IN_BLOB) {
    const keys = names.filter(isMediaName).map(key);
    if (keys.length) await (await blob()).del(keys);
    return;
  }
  await Promise.all(names.filter(isMediaName).map((n) => fs.rm(path.join(MEDIA_DIR, n), { force: true })));
}

export async function listMedia(): Promise<string[]> {
  if (IN_BLOB) {
    const { list } = await blob();
    const names: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: "media/", cursor });
      names.push(...page.blobs.map((b) => b.pathname.slice("media/".length)));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return names.filter(isMediaName).sort();
  }
  try {
    return (await fs.readdir(MEDIA_DIR)).filter(isMediaName).sort();
  } catch {
    return [];
  }
}
