import { cachedSettings } from "@/lib/cached";
import { Checkout } from "@/components/site/Checkout";
import { pageTenant } from "@/lib/page";
import { currentCustomer } from "@/lib/customer-session";
import { cachedMenu } from "@/lib/cached";
import { basePrice } from "@/modules/pricing";
import { onlinePayments } from "@/lib/stripe";

export const metadata = { title: "Your order" };

export default async function CheckoutPage() {
  const tenant = await pageTenant();
  const [s, menu, customer] = await Promise.all([cachedSettings(tenant.id), cachedMenu(tenant.id), currentCustomer(tenant.id)]);
  const course = new Map(menu.categories.map((c) => [c.id, c.course]));
  // Extras that can be added in one tap: nothing that needs a choice first.
  const suggestions = menu.items.filter((i) => course.get(i.categoryId) !== "main" && i.available && !i.builder && i.groups.every((g) => !g.min))
    .sort((a, b) => Number(b.popular) - Number(a.popular))
    .map((i) => {
      const size = i.variants.find((v) => v.isDefault) ?? i.variants[0];
      return { itemId: i.id, variantId: size?.id ?? null, name: i.name, size: size?.name ?? "", price: basePrice(i) + (size?.priceDelta ?? 0), art: i.art, images: i.images, course: course.get(i.categoryId)! };
    });
  return <Checkout online={onlinePayments()} mealDeal={s.mealDealPercent} suggestions={suggestions}
    courses={Object.fromEntries(menu.items.map((i) => [i.id, course.get(i.categoryId)!]))}
    account={customer && { name: customer.name, phone: customer.phone ?? "" }}
    enabled={{ dine_in: s.dineInEnabled, takeaway: s.takeawayEnabled, delivery: s.deliveryEnabled }} />;
}
