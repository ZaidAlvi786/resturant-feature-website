# Database schema

Source of truth: `src/db/migrations/` (`001_init`, `002_hours_capacity`, `003_staff_passwords`).

| Group | Tables |
|---|---|
| Platform | tenants, tenant_domains, users, memberships, sessions, password_tokens, rate_limits |
| Restaurant | restaurant_settings, reviews |
| Menu | menu_categories, menu_items, menu_item_images, menu_item_variants, add_on_groups, add_ons |
| Floor | dining_tables, table_qr_codes |
| Orders | order_counters, orders, order_items, order_item_modifiers, order_status_history, customers, payments |
| Growth | reservations, promotions |
| Records | notifications, audit_logs |

## Conventions
- UUID keys. Money is integer minor units; rates are basis points.
- Tenant tables carry `tenant_id` with an RLS policy. Foreign keys between tenant tables include `tenant_id`, so a row cannot point into another restaurant.
- `orders` is unique on `(tenant_id, number)` and `(tenant_id, idempotency_key)`; numbers come from a locked counter.
- Order lines snapshot names and prices, so history survives menu edits. Items and tables are archived, not deleted.
- One unrevoked QR code per table (partial unique index).
- `audit_logs` and `order_status_history` are append-only for `app_user`.
- Roles are a fixed check constraint mapped to permissions in code, instead of separate `roles` and `permissions` tables. Add those only when restaurants need custom roles.

## Hours and capacity
`restaurant_settings.schedule` is a JSON array of seven days (Monday first), each a list of `{ open, close }`. `closed_dates`, `last_order_minutes`, `slot_minutes`, `dining_minutes`, `seat_capacity` and `max_party` sit beside it. The older free-text `hours` column is shown only while `schedule` is null.

## Changing the schema
Add the next numbered file, such as `004_name.sql`; never edit an applied migration. New tenant tables need `tenant_id`, RLS enabled, the `tenant_isolation` policy and grants to `app_user`.
