import { MenuBrowser } from "@/components/menu/MenuBrowser";
import { pageTenant } from "@/lib/page";
import { currentTable } from "@/lib/table-session";
import { getMenu } from "@/modules/menu";
import { getSettings } from "@/modules/settings";

export const metadata = { title: "Menu" };

export default async function MenuPage({ searchParams }: { searchParams: Promise<{ item?: string; category?: string; qr?: string }> }) {
  const tenant = await pageTenant();
  const [menu, settings, table, params] = await Promise.all([getMenu(tenant.id), getSettings(tenant.id), currentTable(tenant.id), searchParams]);
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8">
      {params.qr === "invalid" && <p role="alert" className="card mb-4 border-accent p-4 text-sm">That table code isn’t active. You can still browse, and a member of staff can give you a fresh code.</p>}
      <p className="eyebrow">{table ? `Dining in · Table ${table.number}` : settings.name}</p>
      <h1 className="h-display mb-5 mt-1 text-4xl sm:text-5xl">The menu</h1>
      <MenuBrowser menu={menu} currency={settings.currency} initialItem={params.item} initialCategory={params.category} />
    </div>
  );
}
