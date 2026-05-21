import { cookies } from "next/headers";
import { everyone, staffRoute } from "@/lib/api";
import { eventStream } from "@/lib/sse";
import { SESSION_COOKIE, staffFromToken } from "@/modules/auth";

export const dynamic = "force-dynamic";
export const GET = staffRoute(everyone, async ({ req, tenant }) => {
