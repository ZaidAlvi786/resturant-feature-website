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
    ? new Uint8Array(await QRCode.toBuffer(target, { width: 1024, margin: 2 }))
    : await QRCode.toString(target, { type: "svg", margin: 2 });
  return new Response(data, {
    headers: {
      "Content-Type": png ? "image/png" : "image/svg+xml",
      "Cache-Control": "no-store",
      ...(url.searchParams.has("download") && { "Content-Disposition": `attachment; filename="table-${table.number}-qr.${png ? "png" : "svg"}"` }),
    },
  });
});
