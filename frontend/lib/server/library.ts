import "server-only";
import type { LibraryExercise } from "@/types";
import { fail } from "./http";
import { MAX_BYTES, saveMedia, sniff } from "./media";

/** free-exercise-db (Unlicense / public domain): https://github.com/yuhonas/free-exercise-db */
const LIBRARY_BASE = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main";

type Entry = { id: string; name: string; category?: string; equipment?: string | null; images?: string[] };
let cache: Entry[] | null = null;

async function load(): Promise<Entry[]> {
  if (cache) return cache;
  try {
    const res = await fetch(`${LIBRARY_BASE}/dist/exercises.json`, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(String(res.status));
    cache = (await res.json()) as Entry[];
    return cache;
  } catch {
    return fail(502, "The picture library can't be reached right now.");
  }
}

/** Name search. Image URLs point at GitHub, for previews only. */
export async function searchLibrary(query: string, limit = 12): Promise<LibraryExercise[]> {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const starts = (e: Entry) => (e.name.toLowerCase().startsWith(words[0]) ? 0 : 1);
  const hits = (await load()).filter((e) => e.images?.length && words.every((w) => e.name.toLowerCase().includes(w)));
  hits.sort((a, b) => starts(a) - starts(b) || a.name.length - b.name.length);
  return hits.slice(0, Math.max(1, Math.min(limit, 30))).map((e) => ({
    id: e.id,
    name: e.name,
    category: e.category,
    equipment: e.equipment ?? null,
    images: (e.images ?? []).map((p) => `${LIBRARY_BASE}/exercises/${p}`),
  }));
}

/** Copy a library exercise's frames into our own store (no hotlinking at run time). */
export async function copyLibraryFrames(libraryId: string): Promise<string[]> {
  const entry = (await load()).find((e) => e.id === libraryId);
  if (!entry?.images?.length) fail(404, "That library exercise has no pictures.");
  const saved: string[] = [];
  for (const p of entry!.images!) {
    let bytes: Uint8Array;
    try {
      const res = await fetch(`${LIBRARY_BASE}/exercises/${p}`, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error(String(res.status));
      bytes = new Uint8Array(await res.arrayBuffer());
    } catch {
      return fail(502, "The picture library can't be reached right now.");
    }
    if (bytes.length > MAX_BYTES) fail(413, "That picture is too large.");
    const ext = sniff(bytes);
    if (!ext) fail(502, "The library sent a file that isn't a picture.");
    saved.push(await saveMedia(bytes, ext!));
  }
  return saved;
}
