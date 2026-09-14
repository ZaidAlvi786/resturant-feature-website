import { notFound } from "next/navigation";
import { Builder } from "@/components/menu/Builder";
import { pageTenant } from "@/lib/page";
import { getMenu } from "@/modules/menu";
import { getSettings } from "@/modules/settings";

export default async function BuildPage({ params }: { params: Promise<{ slug: string }> }) {
  const tenant = await pageTenant();
  const [menu, settings, { slug }] = await Promise.all([getMenu(tenant.id), getSettings(tenant.id), params]);
  const item = menu.items.find((i) => i.slug === slug && i.builder && i.groups.length);
  if (!item) notFound();
  return <Builder item={item} currency={settings.currency} />;
}
