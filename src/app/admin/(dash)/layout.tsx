import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/Shell";
import { pageTenant } from "@/lib/page";
import { SESSION_COOKIE, staffFromToken } from "@/modules/auth";
import { getSettings } from "@/modules/settings";

export const metadata = { title: "Dashboard", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const tenant = await pageTenant();
  const staff = await staffFromToken(tenant.id, (await cookies()).get(SESSION_COOKIE)?.value);
  if (!staff) redirect("/admin/login");
  const { name, currency } = await getSettings(tenant.id);
  return <AdminShell restaurant={name} currency={currency} staff={{ name: staff.name, role: staff.role }}>{children}</AdminShell>;
}
