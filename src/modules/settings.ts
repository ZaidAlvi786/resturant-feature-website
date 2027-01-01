import { withTenant, type Db } from "@/db/client";
import { notFound } from "@/lib/errors";
import type { Settings } from "./types";

const columns = `name, tagline, story, chef_note as "chefNote", address, phone, email, currency, timezone,
  tax_bps as "taxBps", service_bps as "serviceBps", delivery_fee as "deliveryFee",
  dine_in_enabled as "dineInEnabled", takeaway_enabled as "takeawayEnabled", delivery_enabled as "deliveryEnabled",
  reservations_enabled as "reservationsEnabled", ordering_paused as "orderingPaused",
  hours, socials, theme, logo_url as "logoUrl", cover_url as "coverUrl",
  schedule, closed_dates as "closedDates", last_order_minutes as "lastOrderMinutes", slot_minutes as "slotMinutes",
  dining_minutes as "diningMinutes", seat_capacity as "seatCapacity", max_party as "maxParty",
  meal_deal_percent as "mealDealPercent", loyalty_every as "loyaltyEvery", loyalty_percent as "loyaltyPercent",
  points_per_unit as "pointsPerUnit", points_worth as "pointsWorth", points_min as "pointsMin"`;

export async function readSettings(db: Db): Promise<Settings> {
  const [row] = await db.query<Settings>(`select ${columns} from restaurant_settings`);
  if (!row) throw notFound("Restaurant");
  return row;
}
export const getSettings = (tenantId: string) => withTenant(tenantId, readSettings);

export function updateSettings(tenantId: string, userId: string, s: Settings) {
  return withTenant(tenantId, async (db) => {
    await db.query(
      `update restaurant_settings set name=$1, tagline=$2, story=$3, chef_note=$4, address=$5, phone=$6, email=$7,
       currency=$8, timezone=$9, tax_bps=$10, service_bps=$11, delivery_fee=$12, dine_in_enabled=$13,
       takeaway_enabled=$14, delivery_enabled=$15, reservations_enabled=$16, ordering_paused=$17,
       hours=$18, socials=$19, theme=$20, logo_url=$21, cover_url=$22, schedule=$23, closed_dates=$24, last_order_minutes=$25,
       slot_minutes=$26, dining_minutes=$27, seat_capacity=$28, max_party=$29,
       meal_deal_percent=$30, loyalty_every=$31, loyalty_percent=$32, points_per_unit=$33, points_worth=$34, points_min=$35, updated_at=now()`,
      [s.name, s.tagline, s.story, s.chefNote, s.address, s.phone, s.email, s.currency, s.timezone, s.taxBps,
        s.serviceBps, s.deliveryFee, s.dineInEnabled, s.takeawayEnabled, s.deliveryEnabled, s.reservationsEnabled,
        s.orderingPaused, JSON.stringify(s.hours), JSON.stringify(s.socials), JSON.stringify(s.theme), s.logoUrl, s.coverUrl,
        s.schedule && JSON.stringify(s.schedule), JSON.stringify(s.closedDates), s.lastOrderMinutes, s.slotMinutes,
        s.diningMinutes, s.seatCapacity, s.maxParty, s.mealDealPercent, s.loyaltyEvery, s.loyaltyPercent,
        s.pointsPerUnit, s.pointsWorth, s.pointsMin],
    );
    await audit(db, tenantId, userId, "settings.update", "restaurant_settings", tenantId);
  });
}

export async function audit(db: Db, tenantId: string, userId: string | null, action: string, entity: string, entityId: string, detail: object = {}) {
  await db.query("insert into audit_logs (tenant_id, actor_user_id, action, entity, entity_id, detail) values ($1,$2,$3,$4,$5,$6)",
    [tenantId, userId, action, entity, entityId, JSON.stringify(detail)]);
}
