import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { rateLimit, publicRoute } from "@/lib/api";
import { randomToken, sign, unsign } from "@/lib/crypto";
import { TABLE_COOKIE, TABLE_TTL, type TableSession } from "@/lib/table-session";
import { resolveQr } from "@/modules/tables";

/** Target of every table QR code. */
export const GET = publicRoute(async ({ req, tenant, params }) => {
  await rateLimit(req, "qr", 60, 60);
  const table = await resolveQr(tenant.id, params.token);
  const location = table ? "/menu" : "/menu?qr=invalid";
  // Relative redirect keeps the visitor on the host they scanned.
  const res = new NextResponse(null, { status: 303, headers: { Location: location } });
  if (table) {
    // Scanning again, or moving tables, keeps the same visit and so the same bill.
    const before = unsign<TableSession>((await cookies()).get(TABLE_COOKIE)?.value);
    const visit = (before?.tenantId === tenant.id && before.visit) || randomToken(12);
    res.cookies.set(TABLE_COOKIE, sign({ tenantId: tenant.id, tableId: table.tableId, qrId: table.qrId, visit }, TABLE_TTL), {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: TABLE_TTL, path: "/",
    });
  } else res.cookies.delete(TABLE_COOKIE);
  return res;
});
