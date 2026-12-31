import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import { platformQuery } from "@/db/client";
import { SESSION_COOKIE, staffFromToken, type StaffUser } from "@/modules/auth";
import { resolveTenant, type Tenant } from "@/modules/tenancy";
import type { Role } from "@/modules/types";
import { clearTenantCache } from "./cached";
import { sha256 } from "./crypto";
import { AppError } from "./errors";

type Params = Record<string, string>;
interface Ctx { req: Request; tenant: Tenant; params: Params }

export const managers: Role[] = ["owner", "manager"];
export const floor: Role[] = ["owner", "manager", "staff"];
export const everyone: Role[] = ["owner", "manager", "staff", "kitchen"];

function failure(error: unknown) {
  if (error instanceof AppError)
    return NextResponse.json({ ok: false, error: { code: error.code, message: error.message } }, { status: error.status });
  if (error instanceof ZodError) {
    const issue = error.issues[0];
    const message = `${issue.path.join(".") || "Request"}: ${issue.message}`;
    return NextResponse.json({ ok: false, error: { code: "invalid_input", message } }, { status: 400 });
  }
  console.error(JSON.stringify({ level: "error", at: new Date().toISOString(), error: String((error as Error)?.stack ?? error) }));
  return NextResponse.json({ ok: false, error: { code: "server_error", message: "Something went wrong. Please try again." } }, { status: 500 });
}

async function context(req: Request, params: Promise<Params> | undefined): Promise<Ctx> {
  // Cookie-authenticated mutations must come from the same site.
  if (req.method !== "GET") {
    const origin = req.headers.get("origin");
    // Sandboxed frames send "null", which is no address of ours either.
    if (origin && URL.parse(origin)?.host !== req.headers.get("host")) throw new AppError("bad_origin", "Cross-site request blocked.", 403);
  }
  const tenant = await resolveTenant(req.headers.get("host"));
  if (!tenant) throw new AppError("unknown_restaurant", "No restaurant is configured for this address.", 404);
  return { req, tenant, params: (await params) ?? {} };
}

/** API answers hold orders and staff data, so no browser or CDN may keep a copy. */
const privately = { "Cache-Control": "private, no-store" };

type Next = { params: Promise<Params> };
function wrap(fn: (ctx: Ctx) => Promise<unknown>) {
  return async (req: Request, next: Next) => {
    try {
      const result = await fn(await context(req, next?.params));
      return result instanceof Response ? result : NextResponse.json({ ok: true, data: result ?? null }, { headers: privately });
    } catch (error) {
      const response = failure(error);
      response.headers.set("Cache-Control", privately["Cache-Control"]);
      return response;
    }
  };
}

export const publicRoute = (fn: (ctx: Ctx) => Promise<unknown>) => wrap(fn);

export const staffRoute = (roles: Role[], fn: (ctx: Ctx & { staff: StaffUser }) => Promise<unknown>) =>
  wrap(async (ctx) => {
    const staff = await staffFromToken(ctx.tenant.id, (await cookies()).get(SESSION_COOKIE)?.value);
    if (!staff) throw new AppError("unauthorized", "Please sign in.", 401);
    if (!roles.includes(staff.role)) throw new AppError("forbidden", "Your role doesn't allow this.", 403);
    const result = await fn({ ...ctx, staff });
    // Menu, settings and promotion edits show on the public site straight away.
    if (ctx.req.method !== "GET") clearTenantCache(ctx.tenant.id);
    return result;
  });

export async function body<T>(req: Request, schema: ZodType<T>): Promise<T> {
  const tooLarge = new AppError("too_large", "Request is too large.", 413);
  // Refused on the declared size where there is one, so a huge upload isn't read into memory first.
  if (Number(req.headers.get("content-length")) > 100_000) throw tooLarge;
  const raw = await req.text();
  if (raw.length > 100_000) throw tooLarge;
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    throw new AppError("invalid_json", "Request body must be JSON.");
  }
  return schema.parse(json);
}

/** Fixed-window limit stored in the database so it holds across server instances.
 *  The client address is only trustworthy behind a proxy that sets x-forwarded-for. Proxies append to that
 *  header, so count from the right: anything further left was supplied by the visitor and can be faked. */
export async function rateLimit(req: Request, scope: string, limit: number, windowSeconds: number) {
  const chain = req.headers.get("x-forwarded-for")?.split(",") ?? [];
  const hops = Number(process.env.TRUSTED_PROXY_HOPS) || 1;
  const ip = chain[Math.max(0, chain.length - hops)]?.trim() || "local";
  await countHit(`${scope}:${ip}`, limit, windowSeconds);
}

/** A second limit that follows the account rather than the address, so guessing from many addresses is stopped too.
 *  Counted whether or not the account exists, which keeps it from revealing who has one. */
export const accountLimit = (scope: string, email: string, limit: number, windowSeconds: number) =>
  countHit(accountKey(scope, email), limit, windowSeconds);
export const clearAccountLimit = (scope: string, email: string) => platformQuery("delete from rate_limits where key=$1", [accountKey(scope, email)]);
const accountKey = (scope: string, email: string) => `${scope}:account:${sha256(email.toLowerCase())}`;

async function countHit(key: string, limit: number, windowSeconds: number) {
  const [{ count }] = await platformQuery<{ count: number }>(
    `insert into rate_limits (key, count) values ($1, 1) on conflict (key) do update set
       count = case when rate_limits.window_start < now() - make_interval(secs => $2) then 1 else rate_limits.count + 1 end,
       window_start = case when rate_limits.window_start < now() - make_interval(secs => $2) then now() else rate_limits.window_start end
     returning count`, [key, windowSeconds]);
  // Old windows are never read again. Clearing them now and then stops the table growing for ever.
  if (Math.random() < 0.01) await platformQuery("delete from rate_limits where window_start < now() - interval '1 day'");
  if (count > limit) throw new AppError("rate_limited", "Too many requests. Please wait a moment and try again.", 429);
}
