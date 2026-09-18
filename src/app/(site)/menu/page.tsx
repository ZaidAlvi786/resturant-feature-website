import { MenuBrowser } from "@/components/menu/MenuBrowser";
import { pageTenant } from "@/lib/page";
import { currentTable } from "@/lib/table-session";
import { getMenu } from "@/modules/menu";
import { getSettings } from "@/modules/settings";

export const metadata = { title: "Menu" };

export default async function MenuPage({ searchParams }: { searchParams: Promise<{ item?: string; category?: string; qr?: string }> }) {
  const tenant = await pageTenant();
