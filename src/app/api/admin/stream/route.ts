import { cookies } from "next/headers";
import { everyone, staffRoute } from "@/lib/api";
import { eventStream } from "@/lib/sse";
import { SESSION_COOKIE, staffFromToken } from "@/modules/auth";
import { realtimeFor } from "@/modules/events";

export const dynamic = "force-dynamic";
export const GET = staffRoute(everyone, async ({ req, tenant }) => {
  if (new URL(req.url).searchParams.has("config")) return { realtime: realtimeFor({ tenantId: tenant.id }) };
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  // Re-checked on every heartbeat so a signed-out or removed user stops receiving events.
  return eventStream(req, (e) => e.tenantId === tenant.id, async () => !!(await staffFromToken(tenant.id, token)));
});
