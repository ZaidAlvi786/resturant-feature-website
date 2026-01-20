/** Stock photos for the two fictional restaurants (public/demo, see CREDITS.md there). Never applied to real tenants. */
import { existsSync } from "node:fs";
import path from "node:path";
import type { Db } from "./client";

/** Fills only empty slots, so a photo uploaded through the dashboard is never replaced. */
export async function addDemoPhotos(db: Db) {
  const file = (url: string) => existsSync(path.join(process.cwd(), "public", url));
  for (const tenant of await db.query<{ id: string; slug: string }>("select id, slug from tenants where slug in ('forno','kumo')")) {
    const items = await db.query<{ id: string; slug: string }>(
      "select id, slug from menu_items i where tenant_id=$1 and not exists (select 1 from menu_item_images p where p.item_id=i.id)", [tenant.id]);
    for (const item of items) {
      const url = `/demo/${tenant.slug}/${item.slug}.jpg`;
      if (file(url)) await db.query("insert into menu_item_images (tenant_id, item_id, url, sort) values ($1,$2,$3,0)", [tenant.id, item.id, url]);
    }
    const cover = `/demo/${tenant.slug}/cover.jpg`;
    if (file(cover)) await db.query("update restaurant_settings set cover_url=$2 where tenant_id=$1 and cover_url is null", [tenant.id, cover]);
  }
}
