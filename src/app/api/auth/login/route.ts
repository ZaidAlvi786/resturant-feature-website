import { NextResponse } from "next/server";
import { body, publicRoute, rateLimit } from "@/lib/api";
import { SESSION_COOKIE, SESSION_TTL, signIn } from "@/modules/auth";
import { loginInput } from "@/modules/schemas";

export const POST = publicRoute(async ({ req, tenant }) => {
  await rateLimit(req, `login:${tenant.id}`, 10, 300);
  const { email, password } = await body(req, loginInput);
  const res = NextResponse.json({ ok: true, data: null });
  res.cookies.set(SESSION_COOKIE, await signIn(tenant.id, email, password), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: SESSION_TTL, path: "/",
  });
  return res;
});
