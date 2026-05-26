import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { publicRoute } from "@/lib/api";
import { SESSION_COOKIE, signOut } from "@/modules/auth";

export const POST = publicRoute(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) await signOut(token);
  const res = NextResponse.json({ ok: true, data: null });
  res.cookies.delete(SESSION_COOKIE);
  return res;
});
