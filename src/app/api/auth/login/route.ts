import { NextResponse } from "next/server";
import { body, publicRoute, rateLimit } from "@/lib/api";
import { SESSION_COOKIE, SESSION_TTL, signIn } from "@/modules/auth";
import { loginInput } from "@/modules/schemas";

export const POST = publicRoute(async ({ req, tenant }) => {
