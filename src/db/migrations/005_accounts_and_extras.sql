-- Customer accounts, meal deals, loyalty, table requests and order reviews.

-- A guest order only records a name and phone. An account is a customer row with a password; its phone is kept
-- apart, so signing up can never take over a guest record through an unverified number.
alter table customers add column password_hash text;
alter table customers add column contact_phone text;
create unique index customer_account_email on customers (tenant_id, email) where password_hash is not null;

create table customer_sessions (
  token_hash text primary key,
  tenant_id uuid not null,
  customer_id uuid not null,
  expires_at timestamptz not null,
  foreign key (tenant_id, customer_id) references customers(tenant_id, id) on delete cascade
);
create table customer_tokens (
  token_hash text primary key,
  tenant_id uuid not null,
  customer_id uuid not null,
  expires_at timestamptz not null,
  foreign key (tenant_id, customer_id) references customers(tenant_id, id) on delete cascade
);
create index orders_customer on orders (tenant_id, customer_id, created_at desc) where customer_id is not null;

-- What a category is, so upsells and meal deals know a drink from a main.
alter table menu_categories add column course text not null default 'main' check (course in ('main', 'side', 'drink', 'dessert'));
update menu_categories set course = case
  when station = 'bar' then 'drink'
  when lower(name) in ('fries', 'sides', 'salads', 'small plates') then 'side'
  when lower(name) in ('desserts', 'sweets') then 'dessert'
  else 'main' end;

-- 0 switches the offer off.
alter table restaurant_settings add column meal_deal_percent int not null default 0 check (meal_deal_percent between 0 and 50);
alter table restaurant_settings add column loyalty_every int not null default 0 check (loyalty_every between 0 and 50);
alter table restaurant_settings add column loyalty_percent int not null default 20 check (loyalty_percent between 1 and 100);

alter table orders add column discount_label text;
alter table orders add column loyalty_reward boolean not null default false;

create table table_requests (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  table_id uuid not null,
  table_number int not null,
  kind text not null check (kind in ('waiter', 'bill')),
  note text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid,
  foreign key (tenant_id, table_id) references dining_tables(tenant_id, id)
);
create unique index one_open_request on table_requests (table_id, kind) where resolved_at is null;

alter table reviews add column order_id uuid;
alter table reviews add column created_at timestamptz not null default now();
create unique index one_review_per_order on reviews (order_id) where order_id is not null;

do $$
declare t text;
begin
  foreach t in array array['customer_sessions', 'customer_tokens', 'table_requests']
  loop
    execute format('alter table %I enable row level security', t);
    execute format($p$create policy tenant_isolation on %I for all to app_user
      using (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
      with check (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)$p$, t);
    execute format('grant select, insert, update, delete on %I to app_user', t);
  end loop;
end $$;
