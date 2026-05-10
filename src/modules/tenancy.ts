import { platformQuery } from "@/db/client";

export interface Tenant { id: string; slug: string }

/** Tenant comes from the host name only, never from anything the client can put in a body or query string. */
export async function resolveTenant(host: string | null): Promise<Tenant | null> {
  if (!host) return null;
  const domain = host.toLowerCase().replace(/:\d+$/, "");
  const [match] = await platformQuery<Tenant>(
    "select t.id, t.slug from tenant_domains d join tenants t on t.id=d.tenant_id where d.domain=$1 and t.active", [domain]);
  if (match) return match;
  if (process.env.NODE_ENV !== "production" && (domain === "localhost" || domain === "127.0.0.1")) {
    const [fallback] = await platformQuery<Tenant>("select id, slug from tenants where slug=$1 and active",
      [process.env.DEFAULT_TENANT_SLUG || "forno"]);
    return fallback ?? null;
  }
  return null;
}
