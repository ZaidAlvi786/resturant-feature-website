import { withTenant, type Db } from "@/db/client";
import { notFound } from "@/lib/errors";
import { randomToken } from "@/lib/crypto";
import { audit } from "./settings";
import type { ItemInput } from "./schemas";
import type { AddOn, Menu, MenuItem, Variant } from "./types";

export async function readMenu(db: Db): Promise<Menu> {
  const categories = await db.query<{ id: string; name: string }>(
    "select id, name from menu_categories where not archived order by sort, name");
