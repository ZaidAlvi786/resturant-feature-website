/** "Something changed" signals. With Supabase they go out through Realtime Broadcast; otherwise through
 *  Postgres NOTIFY to the server's own SSE clients. Either way browsers refetch through authorised endpoints. */
import { createHmac } from "node:crypto";
import { getDriver, type Db } from "@/db/client";
import { appSecret } from "@/lib/crypto";
import { supabase, supabaseRequest } from "@/lib/supabase";

export interface AppEvent { tenantId: string; orderId?: string; kind: "order.created" | "order.updated" | "reservation.created" | "table.request" }
type Listener = (e: AppEvent) => void;

const hub = globalThis as unknown as { __events?: { listeners: Set<Listener>; ready: Promise<void> | null } };
hub.__events ??= { listeners: new Set(), ready: null };
const state = hub.__events;

/** Channel names are unguessable and only handed out by endpoints that check who is asking. */
const channel = (scope: string) => `live-${createHmac("sha256", appSecret()).update(`channel:${scope}`).digest("base64url")}`;

/** What a browser needs to listen over Supabase Realtime, or null when this server streams events itself. */
export function realtimeFor(scope: { tenantId: string } | { orderId: string }) {
  const config = supabase();
  if (!config?.publishableKey) return null;
  return { url: config.url, key: config.publishableKey, topic: channel("tenantId" in scope ? `staff:${scope.tenantId}` : `order:${scope.orderId}`) };
}

async function broadcast(event: AppEvent) {
  const topics = [channel(`staff:${event.tenantId}`), ...(event.orderId ? [channel(`order:${event.orderId}`)] : [])];
  try {
    const res = await supabaseRequest("/realtime/v1/api/broadcast", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: topics.map((topic) => ({ topic, event: "change", payload: { kind: event.kind } })) }),
    });
    if (!res.ok) throw new Error(`responded ${res.status}`);
  } catch (error) {
    // The order is already saved, and screens also refresh on a timer.
    console.error(JSON.stringify({ level: "error", event: "broadcast_failed", error: String(error) }));
  }
}

/** Delivered only if the surrounding transaction commits. */
export async function publish(db: Db, event: AppEvent) {
  if (realtimeFor(event)) db.afterCommit?.(() => broadcast(event));
  else await db.query("select pg_notify('app_events', $1)", [JSON.stringify(event)]);
}

export async function subscribe(listener: Listener): Promise<() => void> {
  state.ready ??= getDriver()
    .then((d) => d.listen("app_events", (payload) => {
      const event = JSON.parse(payload) as AppEvent;
      for (const l of state.listeners) l(event);
    }))
    .catch((error) => {
      state.ready = null;
      throw error;
    });
  await state.ready;
  state.listeners.add(listener);
  return () => void state.listeners.delete(listener);
}
