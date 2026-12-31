import { NextResponse } from "next/server";
import { accountLimit, body, clearAccountLimit, publicRoute, rateLimit } from "@/lib/api";
import { SESSION_COOKIE, SESSION_TTL, signIn } from "@/modules/auth";
import { loginInput } from "@/modules/schemas";

export const POST = publicRoute(async ({ req, tenant }) => {
  await rateLimit(req, `login:${tenant.id}`, 10, 300);
  const { email, password } = await body(req, loginInput);
  await accountLimit(`login:${tenant.id}`, email, 10, 900);
  const token = await signIn(tenant.id, email, password);
  await clearAccountLimit(`login:${tenant.id}`, email);
  const res = NextResponse.json({ ok: true, data: null });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: SESSION_TTL, path: "/",
  });
  return res;
});
