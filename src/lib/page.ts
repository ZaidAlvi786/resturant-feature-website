import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { resolveTenant } from "@/modules/tenancy";

/** Tenant for the page being rendered. Reading headers also keeps these pages dynamic. */
export const pageTenant = cache(async () => {
  const tenant = await resolveTenant((await headers()).get("host"));
  if (!tenant) notFound();
  return tenant;
});
