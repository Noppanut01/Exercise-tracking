import { getCurrentUser } from "@/lib/server/auth";
import { json, route } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async () => json({ user: await getCurrentUser() }), { public: true });
