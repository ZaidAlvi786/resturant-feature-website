import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cachedTenant } from "./cached";

/** Tenant for the page being rendered. Reading headers also keeps these pages dynamic. */
export const pageTenant = async () => {
  const tenant = await cachedTenant((await headers()).get("host"));
  if (!tenant) notFound();
  return tenant;
};
