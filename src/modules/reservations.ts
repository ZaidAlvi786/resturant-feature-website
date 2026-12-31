import { withTenant, type Db } from "@/db/client";
import { clock } from "@/lib/clock";
import { AppError, notFound } from "@/lib/errors";
import { publish } from "./events";
import { addDays, slotsOn, toMinutes, zoned } from "./hours";
import { audit, readSettings } from "./settings";
import type { Settings } from "./types";

export interface Reservation { id: string; name: string; phone: string; date: string; time: string; guests: number; note: string | null; status: string }
export interface Slot { time: string; available: boolean }
interface Booking { start: number; guests: number }

/** Minutes on a continuous timeline, so sittings that cross midnight still overlap correctly. */
const stamp = (date: string, time: string) => Date.parse(`${date}T00:00:00Z`) / 60_000 + toMinutes(time);

/** Most guests seated at once during [start, start + length). Occupancy only rises when a booking starts. */
export function peakGuests(bookings: Booking[], start: number, length: number) {
  const points = [start, ...bookings.map((b) => b.start).filter((s) => s > start && s < start + length)];
  return Math.max(...points.map((p) => bookings.reduce((sum, b) => (b.start <= p && p < b.start + length ? sum + b.guests : sum), 0)));
}

async function capacityOf(db: Db, settings: Settings) {
  if (settings.seatCapacity) return settings.seatCapacity;
  const [{ seats }] = await db.query<{ seats: number }>("select coalesce(sum(seats),0)::int as seats from dining_tables where not archived");
  return seats;
}

async function availability(db: Db, settings: Settings, date: string, guests: number): Promise<Slot[]> {
  const now = zoned(clock.now(), settings.timezone);
  if (date < now.date || date > addDays(now.date, 180) || guests > settings.maxParty) return [];
  const capacity = await capacityOf(db, settings);
  // Requests hold their seats until staff decline them, so two parties are never promised the same chairs.
  const rows = await db.query<{ date: string; time: string; guests: number }>(
    `select to_char(date,'YYYY-MM-DD') as date, time, guests from reservations
     where status in ('requested','confirmed') and date between $1::date - 1 and $1::date + 1`, [date]);
  const bookings = rows.map((r) => ({ start: stamp(r.date, r.time), guests: r.guests }));
  return slotsOn(settings, date, settings.slotMinutes, settings.lastOrderMinutes)
    .filter((time) => date > now.date || time > now.time)
    .map((time) => ({ time, available: peakGuests(bookings, stamp(date, time), settings.diningMinutes) + guests <= capacity }));
}

async function openSettings(db: Db) {
  const settings = await readSettings(db);
  if (!settings.reservationsEnabled) throw new AppError("disabled", "Online reservations are not available.", 409);
  return settings;
}

export function getAvailability(tenantId: string, date: string, guests: number) {
  return withTenant(tenantId, async (db) => {
    const settings = await openSettings(db);
    return { slots: await availability(db, settings, date, guests), maxParty: settings.maxParty };
  });
}

export function createReservation(tenantId: string, r: Omit<Reservation, "id" | "status" | "note"> & { note?: string }) {
  return withTenant(tenantId, async (db) => {
    // Serialises bookings per restaurant so simultaneous requests can't both take the last seats.
    await db.query("select 1 from restaurant_settings for update");
    const settings = await openSettings(db);
    if (r.guests > settings.maxParty)
      throw new AppError("party_too_large", `For more than ${settings.maxParty} guests, please call us.`, 409);
    const slot = (await availability(db, settings, r.date, r.guests)).find((s) => s.time === r.time);
    if (!slot) throw new AppError("closed", "We don't take bookings at that date and time. Choose one of the listed times.", 409);
    if (!slot.available) throw new AppError("fully_booked", "That time is fully booked. Please choose another.", 409);
    // Unanswered requests hold seats, so one number can't be used to fill the room.
    const [{ waiting }] = await db.query<{ waiting: number }>(
      `select count(*)::int as waiting from reservations where status='requested' and date >= current_date
       and regexp_replace(phone, '[^0-9]', '', 'g') = regexp_replace($1, '[^0-9]', '', 'g')`, [r.phone]);
    if (waiting >= 3) throw new AppError("too_many", "You already have requests waiting for a reply. Please call us.", 409);
    const [row] = await db.query<{ id: string }>(
      "insert into reservations (tenant_id, name, phone, date, time, guests, note) values ($1,$2,$3,$4,$5,$6,$7) returning id",
      [tenantId, r.name, r.phone, r.date, r.time, r.guests, r.note || null]);
    await db.query("insert into notifications (tenant_id, kind, payload) values ($1,'reservation.created',$2)",
      [tenantId, JSON.stringify({ reservationId: row.id })]);
    await publish(db, { tenantId, kind: "reservation.created" });
    return row;
  });
}

export const listReservations = (tenantId: string) =>
  withTenant(tenantId, (db) => db.query<Reservation>(
    `select id, name, phone, to_char(date,'YYYY-MM-DD') as date, time, guests, note, status from reservations
     where date >= current_date - 1 order by date, time limit 200`));

/** A declined or cancelled booking stays that way: reviving it would skip the capacity check. */
export function setReservationStatus(tenantId: string, userId: string, id: string, status: "confirmed" | "declined" | "cancelled") {
  return withTenant(tenantId, async (db) => {
    const from = status === "cancelled" ? ["requested", "confirmed"] : ["requested"];
    const rows = await db.query("update reservations set status=$2 where id=$1 and status = any($3::text[]) returning id", [id, status, from]);
    if (!rows.length) {
      const [exists] = await db.query("select 1 from reservations where id=$1", [id]);
      if (!exists) throw notFound("Reservation");
      throw new AppError("invalid_transition", "That reservation has already been dealt with.", 409);
    }
    await audit(db, tenantId, userId, `reservation.${status}`, "reservation", id);
  });
}
