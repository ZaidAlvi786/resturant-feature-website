import { body, publicRoute, rateLimit } from "@/lib/api";
import { currentDiner } from "@/lib/diner";
import { AppError } from "@/lib/errors";
import { currentTable } from "@/lib/table-session";
import { requestService } from "@/modules/extras";
import { serviceInput } from "@/modules/schemas";

export const POST = publicRoute(async ({ req, tenant }) => {
  await rateLimit(req, "table-request", 6, 60);
  // The table comes from the signed QR cookie, never from the request body.
  const table = await currentTable(tenant.id);
  if (!table) throw new AppError("no_table", "Scan the QR code on your table first.", 403);
  const { kind, note } = await body(req, serviceInput);
  await requestService(tenant.id, table, kind, note, await currentDiner(tenant.id));
});
