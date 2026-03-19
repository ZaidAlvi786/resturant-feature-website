/** Order events travel through Postgres NOTIFY so every server instance can push them to its own SSE clients. */
import { getDriver, type Db } from "@/db/client";

export interface AppEvent { tenantId: string; orderId?: string; kind: "order.created" | "order.updated" | "reservation.created" }
type Listener = (e: AppEvent) => void;

const hub = globalThis as unknown as { __events?: { listeners: Set<Listener>; ready: Promise<void> | null } };
hub.__events ??= { listeners: new Set(), ready: null };
const state = hub.__events;

/** NOTIFY is transactional: listeners hear it only if the surrounding transaction commits. */
export async function publish(db: Db, event: AppEvent) {
  await db.query("select pg_notify('app_events', $1)", [JSON.stringify(event)]);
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
