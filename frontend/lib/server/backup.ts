/** Download a backup: a consistent copy of the SQLite database plus exercise pictures, as one zip. */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { connection } from "./db";
import { listMedia, MEDIA_DIR } from "./media";

const sqlite = process.getBuiltinModule("node:sqlite") as typeof import("node:sqlite");

/** workout.db (snapshot via SQLite's backup API, safe while the app runs) + media/. */
export async function buildBackup(): Promise<Buffer> {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "workout-backup-"));
  try {
    const dbCopy = path.join(tmp, "workout.db");
    await sqlite.backup(connection(), dbCopy);
    const entries: [string, Buffer][] = [["workout.db", await fs.readFile(dbCopy)]];
    for (const name of await listMedia()) entries.push([`media/${name}`, await fs.readFile(path.join(MEDIA_DIR, name))]);
    return zip(entries);
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
}

/** A plain deflate zip (no zip64: fine below 4 GB). */
function zip(entries: [string, Buffer][]): Buffer {
  const parts: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const [name, data] of entries) {
    const fileName = Buffer.from(name, "utf8");
    const packed = zlib.deflateRawSync(data);
    const crc = zlib.crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt32LE(0, 10); // time/date
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(fileName.length, 26);
    const dir = Buffer.alloc(46);
    dir.writeUInt32LE(0x02014b50, 0);
    dir.writeUInt16LE(20, 4);
    dir.writeUInt16LE(20, 6);
    dir.writeUInt16LE(0x0800, 8);
    dir.writeUInt16LE(8, 10);
    dir.writeUInt32LE(crc, 16);
    dir.writeUInt32LE(packed.length, 20);
    dir.writeUInt32LE(data.length, 24);
    dir.writeUInt16LE(fileName.length, 28);
    dir.writeUInt32LE(offset, 42);
    parts.push(local, fileName, packed);
    central.push(dir, fileName);
    offset += local.length + fileName.length + packed.length;
  }
  const dirSize = central.reduce((n, b) => n + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(dirSize, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, ...central, end]);
}
