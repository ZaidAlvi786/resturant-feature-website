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
       ingredients, allergens, diet, prep_minutes as "prepMinutes", available, featured, popular, chef_pick as "chefPick"
     from menu_items where not archived order by sort, created_at, name`);
  const images = await db.query<{ itemId: string; url: string }>(`select item_id as "itemId", url from menu_item_images order by sort`);
  const variants = await db.query<Variant & { itemId: string }>(
    `select id, item_id as "itemId", name, price_delta as "priceDelta", is_default as "isDefault" from menu_item_variants order by sort`);
  const groups = await db.query<{ id: string; itemId: string; name: string; min: number; max: number }>(
    `select id, item_id as "itemId", name, min_select as "min", max_select as "max" from add_on_groups order by sort`);
  const options = await db.query<AddOn & { groupId: string }>(
    `select id, group_id as "groupId", name, price, layer, available from add_ons order by sort`);
  return {
    categories,
    items: rows.map((item) => ({
      ...item,
      images: images.filter((i) => i.itemId === item.id).map((i) => i.url),
      variants: variants.filter((v) => v.itemId === item.id),
      groups: groups.filter((g) => g.itemId === item.id).map((g) => ({ ...g, options: options.filter((o) => o.groupId === g.id) })),
    })),
  };
}
export const getMenu = (tenantId: string) => withTenant(tenantId, readMenu);

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";

export function saveItem(tenantId: string, userId: string, input: ItemInput, id?: string) {
  return withTenant(tenantId, async (db) => {
    const values = [input.categoryId, input.name, input.description, input.price, input.discountPercent, input.art,
      input.ingredients, input.allergens, input.diet, input.prepMinutes, input.available, input.featured, input.popular,
      input.chefPick, input.builder];
    let itemId = id;
    if (id) {
      const updated = await db.query(
        `update menu_items set category_id=$1, name=$2, description=$3, price=$4, discount_percent=$5, art=$6, ingredients=$7,
         allergens=$8, diet=$9, prep_minutes=$10, available=$11, featured=$12, popular=$13, chef_pick=$14, builder=$15
         where id=$16 and not archived returning id`, [...values, id]);
      if (!updated.length) throw notFound("Menu item");
      for (const table of ["menu_item_images", "menu_item_variants", "add_on_groups"])
        await db.query(`delete from ${table} where item_id=$1`, [id]);
    } else {
      const [row] = await db.query<{ id: string }>(
        `insert into menu_items (category_id, name, description, price, discount_percent, art, ingredients, allergens, diet,
         prep_minutes, available, featured, popular, chef_pick, builder, tenant_id, slug)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) returning id`,
        [...values, tenantId, `${slugify(input.name)}-${randomToken(3).toLowerCase().replace(/_/g, "x")}`]);
      itemId = row.id;
    }
    for (const [i, url] of input.images.entries())
      await db.query("insert into menu_item_images (tenant_id, item_id, url, sort) values ($1,$2,$3,$4)", [tenantId, itemId, url, i]);
    for (const [i, v] of input.variants.entries())
      await db.query("insert into menu_item_variants (tenant_id, item_id, name, price_delta, is_default, sort) values ($1,$2,$3,$4,$5,$6)",
        [tenantId, itemId, v.name, v.priceDelta, v.isDefault, i]);
    for (const [i, g] of input.groups.entries()) {
      const [group] = await db.query<{ id: string }>(
        "insert into add_on_groups (tenant_id, item_id, name, min_select, max_select, sort) values ($1,$2,$3,$4,$5,$6) returning id",
        [tenantId, itemId, g.name, g.min, g.max, i]);
      for (const [j, o] of g.options.entries())
        await db.query("insert into add_ons (tenant_id, group_id, name, price, layer, available, sort) values ($1,$2,$3,$4,$5,$6,$7)",
          [tenantId, group.id, o.name, o.price, o.layer, o.available, j]);
    }
    await audit(db, tenantId, userId, id ? "menu_item.update" : "menu_item.create", "menu_item", itemId!, { price: input.price });
    return { id: itemId! };
  });
}

export function patchItem(tenantId: string, userId: string, id: string, patch: { available?: boolean; featured?: boolean; archived?: boolean }) {
  return withTenant(tenantId, async (db) => {
    const rows = await db.query(
      `update menu_items set available=coalesce($2,available), featured=coalesce($3,featured), archived=coalesce($4,archived)
       where id=$1 returning id`, [id, patch.available ?? null, patch.featured ?? null, patch.archived ?? null]);
    if (!rows.length) throw notFound("Menu item");
    await audit(db, tenantId, userId, "menu_item.patch", "menu_item", id, patch);
  });
}

export function createCategory(tenantId: string, userId: string, name: string) {
  return withTenant(tenantId, async (db) => {
    const [row] = await db.query<{ id: string }>(
      `insert into menu_categories (tenant_id, name, sort) values ($1,$2,(select coalesce(max(sort),0)+1 from menu_categories))
       on conflict (tenant_id, name) do update set archived=false returning id`, [tenantId, name]);
    await audit(db, tenantId, userId, "category.create", "menu_category", row.id, { name });
    return row;
  });
}
