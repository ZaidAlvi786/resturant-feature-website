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
