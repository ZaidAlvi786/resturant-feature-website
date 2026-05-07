import { platformQuery, withTenant, type Db } from "@/db/client";
import { AppError, notFound } from "@/lib/errors";
import { randomToken } from "@/lib/crypto";
import { audit } from "./settings";

export interface TableRow { id: string; number: number; seats: number; token: string; active: boolean; openOrders: number }

export function listTables(tenantId: string) {
  return withTenant(tenantId, (db) => db.query<TableRow>(
    `select t.id, t.number, t.seats, q.token, q.active,
