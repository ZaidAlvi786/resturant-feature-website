import Link from "next/link";
import { Fragment } from "react";
import { DishArt, DishImage } from "@/components/art/DishArt";
import { DishCard } from "@/components/menu/DishCard";
import { HeroDish, Reveal } from "@/components/site/Reveal";
import { pageTenant } from "@/lib/page";
import { listPromos, listReviews } from "@/modules/business";
import { getMenu } from "@/modules/menu";
import { summarise } from "@/modules/hours";
import { getSettings } from "@/modules/settings";
import type { MenuItem } from "@/modules/types";

export default async function Home() {
  const tenant = await pageTenant();
  const [settings, menu, promos, reviews] = await Promise.all([
    getSettings(tenant.id), getMenu(tenant.id), listPromos(tenant.id, true), listReviews(tenant.id),
  ]);
  const dishes = menu.items.filter((i) => !i.builder && i.available);
