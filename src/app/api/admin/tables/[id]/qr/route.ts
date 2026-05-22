import QRCode from "qrcode";
import { floor, staffRoute } from "@/lib/api";
import { notFound } from "@/lib/errors";
import { listTables } from "@/modules/tables";

export const GET = staffRoute(floor, async ({ req, tenant, params }) => {
  const table = (await listTables(tenant.id)).find((t) => t.id === params.id);
  if (!table) throw notFound("Table");
