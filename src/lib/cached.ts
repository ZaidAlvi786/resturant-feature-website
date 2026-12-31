/** Restaurant content that every visitor sees, cached between requests so a page view costs no database round trips.
 *  Any staff change clears it (see `staffRoute`); the short lifetime covers changes made by scripts.
 *  Pricing, ordering, tables and sign-in never read from here. */
import { revalidateTag, unstable_cache } from "next/cache";
import { cache } from "react";
import { listPromos, listReviews } from "@/modules/business";
import { getMenu } from "@/modules/menu";
import { getSettings } from "@/modules/settings";
import { resolveTenant } from "@/modules/tenancy";

const SECONDS = 60;
const tag = (tenantId: string) => `tenant:${tenantId}`;

/** `cache` also shares one lookup between the layout, the metadata and the page of a single request. */
const perTenant = <T,>(name: string, read: (tenantId: string) => Promise<T>) =>
  cache((tenantId: string) => unstable_cache(() => read(tenantId), [name, tenantId], { tags: [tag(tenantId)], revalidate: SECONDS })());

export const cachedSettings = perTenant("settings", getSettings);
export const cachedMenu = perTenant("menu", getMenu);
export const cachedPromos = perTenant("promos", (id) => listPromos(id, true));
export const cachedReviews = perTenant("reviews", listReviews);
export const cachedTenant = cache((host: string | null) => unstable_cache(() => resolveTenant(host), ["tenant", host ?? ""], { revalidate: SECONDS })());

export const clearTenantCache = (tenantId: string) => revalidateTag(tag(tenantId), { expire: 0 });
