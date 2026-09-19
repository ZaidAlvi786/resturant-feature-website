import { Tracker } from "@/components/site/Tracker";

export const metadata = { title: "Order status", robots: { index: false } };

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  return <Tracker token={(await params).token} />;
}
