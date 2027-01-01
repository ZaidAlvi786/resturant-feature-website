/** Reward points. The balance is worked out from the orders themselves, so it can't drift: points count once an order is
 *  completed, and points spent come back if that order is rejected or cancelled. */
import type { Db } from "@/db/client";
import type { Settings } from "./types";

export async function pointsBalance(db: Db, customerId: string) {
  const [row] = await db.query<{ balance: number }>(
    `select (coalesce(sum(points_earned) filter (where status='completed'), 0)
       - coalesce(sum(points_used) filter (where status not in ('rejected','cancelled')), 0))::int as balance
     from orders where customer_id=$1`, [customerId]);
  return Math.max(0, row.balance);
}

/** Earned on the food itself, after any money off: never on tax, service or delivery. */
export const pointsFor = (spent: number, perUnit: number) => Math.floor(spent / 100) * perUnit;

/** As many points as are useful, up to the balance, against `room` minor units. */
export function redeem(balance: number, room: number, { pointsWorth, pointsMin }: Pick<Settings, "pointsWorth" | "pointsMin">) {
  if (balance < pointsMin || room <= 0) return { points: 0, amount: 0 };
  const points = Math.min(balance, Math.ceil((room * 100) / pointsWorth));
  return { points, amount: Math.min(room, Math.floor((points * pointsWorth) / 100)) };
}
