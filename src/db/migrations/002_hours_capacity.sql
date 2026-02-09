-- Structured opening hours and reservation capacity. A null schedule means "not configured": nothing is blocked.
alter table restaurant_settings
  add column schedule jsonb,
  add column closed_dates jsonb not null default '[]',
