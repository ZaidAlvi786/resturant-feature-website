import { cookies } from "next/headers";
import { cache } from "react";
import { CUSTOMER_COOKIE, customerFromToken } from "@/modules/customers";

export const customerToken = async () => (await cookies()).get(CUSTOMER_COOKIE)?.value;
/** The signed-in guest, if any. */
export const currentCustomer = cache(async (tenantId: string) => customerFromToken(tenantId, await customerToken()));
