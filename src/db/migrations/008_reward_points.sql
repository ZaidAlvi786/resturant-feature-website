-- Points earned on what a signed-in customer spends, spent as money off a later order. Off until the owner sets a rate.
alter table restaurant_settings
  add column points_per_unit int not null default 0 check (points_per_unit between 0 and 100),
  add column points_worth int not null default 500 check (points_worth between 1 and 100000), -- minor units per 100 points
  add column points_min int not null default 100 check (points_min between 1 and 100000);
alter table orders
  add column points_earned int not null default 0,
  add column points_used int not null default 0;
