# Product requirements

## Experiences
1. **Public website**: hero, categories, featured, offers, story, chef pick, best sellers, gallery, reviews, hours, location, reservation and ordering calls to action.
2. **Ordering**: search, category and diet filters, item detail with sizes and add-ons, live dish builder, cart, pickup / delivery / dine-in.
3. **Table QR ordering**: scan, table identified automatically, order, confirmation by staff, live tracking.
4. **Operations**: overview, orders, kitchen display, menu, tables and QR, reservations, promotions, analytics, settings.

## Roles
| Role | Can |
|---|---|
| owner, manager | Everything in their restaurant |
| staff | Orders, kitchen, reservations, view menu and tables, mark items sold out |
| kitchen | Kitchen display only: start preparing and mark ready. No customer contact details |

## Order lifecycle
`pending → confirmed → preparing → ready → served → completed`, with `rejected` (from pending, reason required) and `cancelled` (up to preparing). Customers may cancel only while pending. "Order placed" and "Awaiting confirmation" are two timeline steps over the one `pending` state. "Served" reads as Collected or Delivered for those order types.

## Rules
- Prices, totals and discounts are computed by the server.
- Service charge applies to dine-in only; tax applies after discount, on top of service and delivery fees. Confirm this matches local tax law for each client.
- No invented progress: an estimated time is shown only if staff entered one.
- Payment is taken in person. No card data is handled.

## Opening hours
- Up to three periods per weekday, past-midnight service, and closed dates. Times are in the restaurant's time zone.
- All order types are refused outside hours, and from the last-order cutoff before closing. The menu stays browsable.
- With no schedule configured, nothing is blocked and Settings says so.

## Reservations
- Only bookable slots are offered. The last slot starts at least one slot (or the last-order cutoff, if longer) before closing.
- A booking holds its seats for the dining duration. Peak overlap may not exceed the seat limit (by default, all table seats).
- Requested and confirmed bookings count. Declined or cancelled ones cannot be revived.
- Parties above the online maximum are asked to call.

## Staff accounts
- Owners manage everyone but themselves; managers manage staff and kitchen accounts. A restaurant always keeps an owner.
- New people choose their own password through a one-time link (72 hours). "Forgot password" links last one hour.
- Changing a password signs the account out everywhere.
