import { exportBackup, restoreBackup, type Backup } from "@/lib/server/backup";
import { body, json, route } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** Download everything (tables + pictures) as one JSON file. */
export const GET = route(async () => {
  const { filename, data } = await exportBackup();
  return new Response(JSON.stringify(data), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
});

/** Restore a backup file. Only into an empty app, so it can't overwrite anything. */
export const POST = route(async (req: Request) => json(await restoreBackup(await body<Backup>(req))));
