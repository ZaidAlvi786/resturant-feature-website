import { cachedMenu, cachedSettings } from "@/lib/cached";
import { notFound } from "next/navigation";
import { Builder } from "@/components/menu/Builder";
import { pageTenant } from "@/lib/page";

export default async function BuildPage({ params }: { params: Promise<{ slug: string }> }) {
  const tenant = await pageTenant();
  const [menu, settings, { slug }] = await Promise.all([cachedMenu(tenant.id), cachedSettings(tenant.id), params]);
  const item = menu.items.find((i) => i.slug === slug && i.builder && i.groups.length);
  if (!item) notFound();
  return <Builder item={item} currency={settings.currency} />;
}
