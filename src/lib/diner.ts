import type { Diner } from "@/modules/bill";
import { currentCustomer } from "./customer-session";
import { currentTable } from "./table-session";

/** Taken only from signed cookies, so nobody can ask for someone else's bill. */
export async function currentDiner(tenantId: string): Promise<Diner> {
  const [table, customer] = await Promise.all([currentTable(tenantId), currentCustomer(tenantId)]);
  return { visit: table?.visit ?? null, customerId: customer?.id ?? null };
}
