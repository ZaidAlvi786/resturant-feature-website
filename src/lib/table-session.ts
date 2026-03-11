import { cookies } from "next/headers";
import { resolveQr } from "@/modules/tables";
import { platformQuery } from "@/db/client";
import { unsign } from "./crypto";

export const TABLE_COOKIE = "table_session";
export const TABLE_TTL = 60 * 60 * 4;
export interface TableSession { tenantId: string; tableId: string; qrId: string }

