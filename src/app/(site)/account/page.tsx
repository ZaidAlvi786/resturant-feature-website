import { AccountPanel } from "@/components/site/AccountPanel";
import { AuthForms } from "@/components/site/AuthForms";
import { cachedSettings } from "@/lib/cached";
import { currentCustomer } from "@/lib/customer-session";
import { pageTenant } from "@/lib/page";
import { withTenant } from "@/db/client";
import { loyaltyFor } from "@/modules/customers";
import { customerOrders } from "@/modules/extras";
import { pointsBalance } from "@/modules/points";

export const metadata = { title: "Your account", robots: { index: false } };

export default async function AccountPage() {
  const tenant = await pageTenant();
  const [customer, settings] = await Promise.all([currentCustomer(tenant.id), cachedSettings(tenant.id)]);
  if (!customer) return <AuthForms restaurant={settings.name} loyaltyEvery={settings.loyaltyEvery} />;
  const [orders, loyalty, balance] = await Promise.all([
    customerOrders(tenant.id, customer.id),
    withTenant(tenant.id, (db) => loyaltyFor(db, customer.id, settings.loyaltyEvery, settings.loyaltyPercent)),
    withTenant(tenant.id, (db) => pointsBalance(db, customer.id)),
  ]);
  const points = settings.pointsPerUnit
    ? { balance, perUnit: settings.pointsPerUnit, minimum: settings.pointsMin, worth: Math.floor((balance * settings.pointsWorth) / 100), currency: settings.currency }
    : null;
  return <AccountPanel customer={customer} orders={orders} loyalty={loyalty} points={points} timeZone={settings.timezone} />;
}
