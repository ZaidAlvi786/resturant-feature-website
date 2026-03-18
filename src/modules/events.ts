/** Order events travel through Postgres NOTIFY so every server instance can push them to its own SSE clients. */
import { getDriver, type Db } from "@/db/client";

export interface AppEvent { tenantId: string; orderId?: string; kind: "order.created" | "order.updated" | "reservation.created" }
type Listener = (e: AppEvent) => void;

const hub = globalThis as unknown as { __events?: { listeners: Set<Listener>; ready: Promise<void> | null } };
hub.__events ??= { listeners: new Set(), ready: null };
const state = hub.__events;

