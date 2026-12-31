import { NextResponse } from "next/server";
import { publicRoute } from "@/lib/api";
import { customerToken } from "@/lib/customer-session";
import { CUSTOMER_COOKIE, signOutCustomer } from "@/modules/customers";

export const POST = publicRoute(async ({ tenant }) => {
  const token = await customerToken();
  if (token) await signOutCustomer(tenant.id, token);
  const res = NextResponse.json({ ok: true, data: null });
  res.cookies.delete(CUSTOMER_COOKIE);
  return res;
});
