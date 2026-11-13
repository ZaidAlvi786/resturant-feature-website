import { NextResponse } from "next/server";
import { rateLimit, publicRoute } from "@/lib/api";
import { sign } from "@/lib/crypto";
import { TABLE_COOKIE, TABLE_TTL } from "@/lib/table-session";
import { resolveQr } from "@/modules/tables";

/** Target of every table QR code. */
export const GET = publicRoute(async ({ req, tenant, params }) => {
  await rateLimit(req, "qr", 60, 60);
  const table = await resolveQr(tenant.id, params.token);
  const location = table ? "/menu" : "/menu?qr=invalid";
  // Relative redirect keeps the visitor on the host they scanned.
  const res = new NextResponse(null, { status: 303, headers: { Location: location } });
  if (table)
