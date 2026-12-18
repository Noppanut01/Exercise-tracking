import { buildBackup } from "@/lib/server/backup";
import { today } from "@/lib/server/clock";
import { route } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** workout.db snapshot + media/ as one zip. */
export const GET = route(async () => {
  const data = await buildBackup();
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="workout-${today()}.zip"`,
    },
  });
});
