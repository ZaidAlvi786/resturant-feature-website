-- Structured opening hours and reservation capacity. A null schedule means "not configured": nothing is blocked.
alter table restaurant_settings
  add column schedule jsonb,
  add column closed_dates jsonb not null default '[]',
  add column last_order_minutes int not null default 0 check (last_order_minutes between 0 and 180),
  add column slot_minutes int not null default 30 check (slot_minutes in (15, 30, 60)),
  add column dining_minutes int not null default 90 check (dining_minutes between 30 and 300),
  add column seat_capacity int check (seat_capacity between 1 and 2000),
  add column max_party int not null default 12 check (max_party between 1 and 30);

-- Carry over the hours the demo data shipped with. Other free-text hours stay on display until re-entered.
update restaurant_settings set schedule =
  '[[{"open":"12:00","close":"22:00"}],[{"open":"12:00","close":"22:00"}],[{"open":"12:00","close":"22:00"}],[{"open":"12:00","close":"22:00"}],
    [{"open":"12:00","close":"23:30"}],[{"open":"12:00","close":"23:30"}],[{"open":"13:00","close":"21:00"}]]'
where hours = '[{"day":"Monday - Thursday","open":"12:00 - 22:00"},{"day":"Friday - Saturday","open":"12:00 - 23:30"},{"day":"Sunday","open":"13:00 - 21:00"}]'::jsonb;
