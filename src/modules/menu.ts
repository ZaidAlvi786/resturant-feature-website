import { withTenant, type Db } from "@/db/client";
import { notFound } from "@/lib/errors";
import { randomToken } from "@/lib/crypto";
import { audit } from "./settings";
import type { ItemInput } from "./schemas";
import type { AddOn, Menu, MenuItem, Variant } from "./types";

export async function readMenu(db: Db): Promise<Menu> {
  const categories = await db.query<{ id: string; name: string }>(
    "select id, name from menu_categories where not archived order by sort, name");
  const rows = await db.query<Omit<MenuItem, "variants" | "groups" | "images">>(
    `select id, category_id as "categoryId", slug, name, description, price, discount_percent as "discountPercent", art, builder,
