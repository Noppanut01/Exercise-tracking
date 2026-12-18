import { json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** Health check (api.healthCheck). */
export function GET() {
  return json({
    status: "healthy",
    service: "Workout Logger API",
    version: "2.0.0",
    features: [
      "Exercise library with categories",
      "Custom workout set builder",
      "Daily workout logging",
      "Rest day tracking",
      "Workout streaks",
      "Timer support (rest between exercises/sets)",
    ],
  });
}
