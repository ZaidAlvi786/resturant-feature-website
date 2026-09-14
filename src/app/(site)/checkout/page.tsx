import { Checkout } from "@/components/site/Checkout";
import { pageTenant } from "@/lib/page";
import { getSettings } from "@/modules/settings";

export const metadata = { title: "Your order" };

export default async function CheckoutPage() {
  const s = await getSettings((await pageTenant()).id);
  return <Checkout enabled={{ dine_in: s.dineInEnabled, takeaway: s.takeawayEnabled, delivery: s.deliveryEnabled }} />;
}
