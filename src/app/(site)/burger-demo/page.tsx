import type { Metadata } from "next";
import { BurgerStack } from "@/components/art/BurgerStack";

export const metadata: Metadata = { title: "Burger animation test", robots: { index: false } };

export default function BurgerDemoPage() {
  return <BurgerStack builderHref="/build/build-your-burger" />;
}
