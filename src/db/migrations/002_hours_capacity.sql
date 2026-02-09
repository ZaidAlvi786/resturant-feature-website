-- Structured opening hours and reservation capacity. A null schedule means "not configured": nothing is blocked.
alter table restaurant_settings
  add column schedule jsonb,
  add column closed_dates jsonb not null default '[]',
  add column last_order_minutes int not null default 0 check (last_order_minutes between 0 and 180),
  add column slot_minutes int not null default 30 check (slot_minutes in (15, 30, 60)),
