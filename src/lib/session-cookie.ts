import { NextResponse } from "next/server";
import { CUSTOMER_COOKIE, CUSTOMER_TTL } from "@/modules/customers";

export function signedInResponse(token: string) {
  const res = NextResponse.json({ ok: true, data: null }, { headers: { "Cache-Control": "private, no-store" } });
  res.cookies.set(CUSTOMER_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: CUSTOMER_TTL, path: "/" });
  return res;
}
