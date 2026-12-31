/** Promotions, reviews and analytics. */
import { withTenant } from "@/db/client";
import { AppError, notFound } from "@/lib/errors";
import { audit, readSettings } from "./settings";

export interface PromoRow {
  id: string; code: string; title: string; kind: string; value: number; minSubtotal: number; usedCount: number;
  active: boolean; banner: boolean; endsAt: string | null;
}
export const listPromos = (tenantId: string, publicOnly = false) =>
  withTenant(tenantId, (db) => db.query<PromoRow>(
    `select id, code, title, kind, value, min_subtotal as "minSubtotal", used_count as "usedCount", active, banner, ends_at as "endsAt"
     from promotions ${publicOnly ? "where active and banner and (ends_at is null or ends_at > now())" : ""} order by active desc, code`));

export function createPromo(tenantId: string, userId: string, p: {
  code: string; title: string; kind: string; value: number; itemId: string | null; minSubtotal: number; endsAt: string | null; banner: boolean;
}) {
  return withTenant(tenantId, async (db) => {
    const [row] = await db.query<{ id: string }>(
      `insert into promotions (tenant_id, code, title, kind, value, item_id, min_subtotal, ends_at, banner)
       values ($1,$2,$3,$4,$5,$6,$7,($8::date + 1),$9) on conflict (tenant_id, code) do nothing returning id`,
      [tenantId, p.code, p.title, p.kind, p.value, p.itemId, p.minSubtotal, p.endsAt, p.banner]);
    if (!row) throw new AppError("code_exists", "That code already exists.", 409);
    await audit(db, tenantId, userId, "promotion.create", "promotion", row.id, { code: p.code });
  });
}
export function setPromoActive(tenantId: string, userId: string, id: string, active: boolean) {
  return withTenant(tenantId, async (db) => {
    const rows = await db.query("update promotions set active=$2 where id=$1 returning id", [id, active]);
    if (!rows.length) throw notFound("Promotion");
    await audit(db, tenantId, userId, "promotion.toggle", "promotion", id, { active });
  });
}

export const listReviews = (tenantId: string) =>
  withTenant(tenantId, (db) => db.query<{ author: string; rating: number; body: string }>(
    "select author, rating, body from reviews where published order by created_at desc limit 6"));

export function getAnalytics(tenantId: string, days: number) {
  return withTenant(tenantId, async (db) => {
    const { timezone, currency } = await readSettings(db);
    // Revenue counts orders the restaurant accepted and did not later cancel.
    const sold = `status not in ('pending','rejected','cancelled')`;
    const daily = await db.query<{ day: string; orders: number; revenue: number }>(
      `select to_char(d::date,'YYYY-MM-DD') as day, count(o.id)::int as orders, coalesce(sum(o.total),0)::int as revenue
       from generate_series((now() at time zone $1)::date - ($2::int - 1), (now() at time zone $1)::date, interval '1 day') d
       left join orders o on (o.created_at at time zone $1)::date = d::date and o.${sold}
       group by d order by d`, [timezone, days]);
    const since = `(o.created_at at time zone $1)::date > (now() at time zone $1)::date - $2::int and o.${sold}`;
    const dishes = await db.query<{ name: string; quantity: number; revenue: number }>(
      `select i.name, sum(i.quantity)::int as quantity, sum(i.line_total)::int as revenue from order_items i
       join orders o on o.id=i.order_id where ${since} group by i.name order by quantity desc limit 8`, [timezone, days]);
    const categories = await db.query<{ name: string; revenue: number }>(
      `select i.category_name as name, sum(i.line_total)::int as revenue from order_items i
       join orders o on o.id=i.order_id where ${since} group by 1 order by 2 desc`, [timezone, days]);
    const revenue = daily.reduce((s, d) => s + d.revenue, 0);
    const orders = daily.reduce((s, d) => s + d.orders, 0);
    return { currency, daily, dishes, categories, revenue, orders, average: orders ? Math.round(revenue / orders) : 0 };
  });
}

export function getOverview(tenantId: string) {
  return withTenant(tenantId, async (db) => {
    const { timezone, currency } = await readSettings(db);
    const [today] = await db.query<{ total: number; revenue: number; average: number; completed: number }>(
      `select count(*)::int as total,
        coalesce(sum(total) filter (where status not in ('pending','rejected','cancelled')),0)::int as revenue,
        coalesce(round(avg(total) filter (where status not in ('pending','rejected','cancelled'))),0)::int as average,
        count(*) filter (where status='completed')::int as completed
       from orders where (created_at at time zone $1)::date = (now() at time zone $1)::date`, [timezone]);
    const [open] = await db.query<{ pending: number; confirmed: number; preparing: number; occupied: number; tables: number }>(
      `select count(*) filter (where status='pending')::int as pending,
        count(*) filter (where status='confirmed')::int as confirmed,
        count(*) filter (where status='preparing')::int as preparing,
        count(distinct table_id) filter (where status in ('pending','confirmed','preparing','ready','served'))::int as occupied,
        (select count(*)::int from dining_tables where not archived) as tables
       from orders where status in ('pending','confirmed','preparing','ready','served')`);
    const popular = await db.query<{ name: string; quantity: number }>(
      `select i.name, sum(i.quantity)::int as quantity from order_items i join orders o on o.id=i.order_id
       where o.created_at > now() - interval '30 days' and o.status not in ('pending','rejected','cancelled')
       group by i.name order by 2 desc limit 5`);
    return { currency, today, open, popular };
  });
}
