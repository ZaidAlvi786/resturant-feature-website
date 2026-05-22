import QRCode from "qrcode";
import { floor, staffRoute } from "@/lib/api";
import { notFound } from "@/lib/errors";
import { listTables } from "@/modules/tables";

export const GET = staffRoute(floor, async ({ req, tenant, params }) => {
  const table = (await listTables(tenant.id)).find((t) => t.id === params.id);
  if (!table) throw notFound("Table");
  const url = new URL(req.url);
  const proto = req.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  const target = `${proto}://${req.headers.get("host")}/t/${table.token}`;
  const png = url.searchParams.get("format") === "png";
  const data = png
