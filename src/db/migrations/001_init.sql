-- Role used for every tenant-scoped query. Row level security applies to it.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'app_user') then create role app_user nologin; end if;
end $$;
grant app_user to current_user;

create table tenants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table tenant_domains (
  domain text primary key check (domain = lower(domain)),
  tenant_id uuid not null references tenants(id) on delete cascade,
  is_primary boolean not null default false
);
create table users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  name text not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);
create table memberships (
  user_id uuid not null references users(id) on delete cascade,
  tenant_id uuid not null references tenants(id) on delete cascade,
  role text not null check (role in ('owner','manager','staff','kitchen')),
  primary key (user_id, tenant_id)
);
create table sessions (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null
);
create table rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  count int not null default 0
);

create table restaurant_settings (
  tenant_id uuid primary key references tenants(id) on delete cascade,
  name text not null,
  tagline text not null default '',
  story text not null default '',
  chef_note text not null default '',
  address text not null default '',
  phone text not null default '',
  email text not null default '',
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  timezone text not null default 'UTC',
  tax_bps int not null default 0 check (tax_bps between 0 and 5000),
  service_bps int not null default 0 check (service_bps between 0 and 5000),
  delivery_fee int not null default 0 check (delivery_fee >= 0),
  dine_in_enabled boolean not null default true,
  takeaway_enabled boolean not null default true,
  delivery_enabled boolean not null default false,
  reservations_enabled boolean not null default true,
  ordering_paused boolean not null default false,
  hours jsonb not null default '[]',
  socials jsonb not null default '{}',
  theme jsonb not null default '{}',
  logo_url text,
  cover_url text,
  updated_at timestamptz not null default now()
);

create table menu_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  sort int not null default 0,
  station text not null default 'main',
  archived boolean not null default false,
  unique (tenant_id, id),
  unique (tenant_id, name)
);
create table menu_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  category_id uuid not null,
  slug text not null,
  name text not null,
  description text not null default '',
  price int not null check (price >= 0),
  discount_percent int not null default 0 check (discount_percent between 0 and 90),
  art text not null default 'plate',
  builder boolean not null default false,
  ingredients text[] not null default '{}',
  allergens text[] not null default '{}',
  diet text[] not null default '{}',
  prep_minutes int check (prep_minutes between 1 and 240),
  available boolean not null default true,
  featured boolean not null default false,
  popular boolean not null default false,
  chef_pick boolean not null default false,
  archived boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  unique (tenant_id, id),
  unique (tenant_id, slug),
  foreign key (tenant_id, category_id) references menu_categories(tenant_id, id)
);
create index menu_items_category on menu_items (tenant_id, category_id) where not archived;
create table menu_item_images (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  item_id uuid not null,
  url text not null,
  sort int not null default 0,
  foreign key (tenant_id, item_id) references menu_items(tenant_id, id) on delete cascade
);
create table menu_item_variants (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  item_id uuid not null,
  name text not null,
  price_delta int not null default 0,
  is_default boolean not null default false,
  sort int not null default 0,
  foreign key (tenant_id, item_id) references menu_items(tenant_id, id) on delete cascade
);
create table add_on_groups (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  item_id uuid not null,
  name text not null,
  min_select int not null default 0 check (min_select >= 0),
  max_select int not null default 1 check (max_select >= 1),
  sort int not null default 0,
  check (min_select <= max_select),
  unique (tenant_id, id),
  foreign key (tenant_id, item_id) references menu_items(tenant_id, id) on delete cascade
);
create table add_ons (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  group_id uuid not null,
  name text not null,
  price int not null default 0 check (price >= 0),
  layer text,
  available boolean not null default true,
  sort int not null default 0,
  foreign key (tenant_id, group_id) references add_on_groups(tenant_id, id) on delete cascade
);

create table dining_tables (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  number int not null check (number > 0),
  seats int not null default 2 check (seats between 1 and 40),
  archived boolean not null default false,
  unique (tenant_id, id),
  unique (tenant_id, number)
);
create table table_qr_codes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  table_id uuid not null,
  token text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  foreign key (tenant_id, table_id) references dining_tables(tenant_id, id) on delete cascade
);
create unique index one_live_qr_per_table on table_qr_codes (table_id) where revoked_at is null;

create table customers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  phone text,
  email text,
  created_at timestamptz not null default now(),
  unique (tenant_id, id),
  unique (tenant_id, phone)
);
create table promotions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  code text not null check (code = upper(code)),
  title text not null,
  kind text not null check (kind in ('percent','fixed','bogo')),
  value int not null default 0 check (value >= 0),
  item_id uuid,
  min_subtotal int not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  max_uses int,
  used_count int not null default 0,
  banner boolean not null default false,
  active boolean not null default true,
  unique (tenant_id, code),
  check (kind <> 'percent' or value <= 100),
  check (kind <> 'bogo' or item_id is not null),
  foreign key (tenant_id, item_id) references menu_items(tenant_id, id)
);

create table order_counters (
  tenant_id uuid primary key references tenants(id) on delete cascade,
  last_number int not null default 1000
);
create table orders (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  number int not null,
  type text not null check (type in ('dine_in','takeaway','delivery')),
  status text not null default 'pending'
    check (status in ('pending','confirmed','preparing','ready','served','completed','rejected','cancelled')),
  table_id uuid,
  table_number int,
  customer_id uuid,
  customer_name text,
  customer_phone text,
  delivery_address text,
  notes text,
  currency text not null,
  subtotal int not null check (subtotal >= 0),
  discount int not null default 0 check (discount >= 0),
  service_charge int not null default 0,
  tax int not null default 0,
  delivery_fee int not null default 0,
  total int not null check (total >= 0),
  promo_code text,
  estimated_minutes int,
  status_reason text,
  tracking_token text not null unique,
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, id),
  unique (tenant_id, number),
  unique (tenant_id, idempotency_key),
  check (type <> 'dine_in' or table_id is not null),
  foreign key (tenant_id, table_id) references dining_tables(tenant_id, id),
  foreign key (tenant_id, customer_id) references customers(tenant_id, id)
);
create index orders_recent on orders (tenant_id, created_at desc);
create index orders_open on orders (tenant_id, status) where status not in ('completed','rejected','cancelled');
create table order_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  order_id uuid not null,
  item_id uuid,
  name text not null,
  category_name text not null default '',
  variant_name text,
  unit_price int not null,
  quantity int not null check (quantity between 1 and 50),
  line_total int not null,
  notes text,
  sort int not null default 0,
  unique (tenant_id, id),
  foreign key (tenant_id, order_id) references orders(tenant_id, id) on delete cascade
);
create index order_items_order on order_items (order_id);
create table order_item_modifiers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  order_item_id uuid not null,
  group_name text not null,
  name text not null,
  price int not null,
  foreign key (tenant_id, order_item_id) references order_items(tenant_id, id) on delete cascade
);
create index order_item_modifiers_item on order_item_modifiers (order_item_id);
create table order_status_history (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  order_id uuid not null,
  status text not null,
  actor_user_id uuid,
  note text,
  created_at timestamptz not null default clock_timestamp(),
  foreign key (tenant_id, order_id) references orders(tenant_id, id) on delete cascade
);
create index order_history_order on order_status_history (order_id);

create table reservations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  phone text not null,
  date date not null,
  time text not null,
  guests int not null check (guests between 1 and 30),
  note text,
  status text not null default 'requested' check (status in ('requested','confirmed','declined','cancelled')),
  created_at timestamptz not null default now()
);
create index reservations_day on reservations (tenant_id, date);
create table reviews (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  author text not null,
  rating int not null check (rating between 1 and 5),
  body text not null,
  published boolean not null default false
);
create table payments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  order_id uuid not null,
  provider text not null,
  provider_ref text,
  amount int not null,
  status text not null check (status in ('pending','paid','failed','refunded')),
  created_at timestamptz not null default now(),
  foreign key (tenant_id, order_id) references orders(tenant_id, id)
);
create table notifications (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  kind text not null,
  payload jsonb not null default '{}',
  channel text not null default 'dashboard',
  delivered_at timestamptz,
  created_at timestamptz not null default now()
);
create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  actor_user_id uuid,
  action text not null,
  entity text not null,
  entity_id text,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- Tenant isolation. app_user sees only rows of the tenant set for the transaction.
grant usage on schema public to app_user;
do $$
declare t text;
begin
  foreach t in array array['restaurant_settings','menu_categories','menu_items','menu_item_images','menu_item_variants',
    'add_on_groups','add_ons','dining_tables','table_qr_codes','customers','promotions','order_counters','orders',
    'order_items','order_item_modifiers','order_status_history','reservations','reviews','payments','notifications','audit_logs']
  loop
    execute format('alter table %I enable row level security', t);
    execute format($p$create policy tenant_isolation on %I for all to app_user
      using (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
      with check (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)$p$, t);
    execute format('grant select, insert, update, delete on %I to app_user', t);
  end loop;
  -- Platform tables: no policy and no grant, so app_user and public API roles cannot read them.
  foreach t in array array['tenants','tenant_domains','users','memberships','sessions','rate_limits']
  loop execute format('alter table %I enable row level security', t); end loop;
end $$;
revoke update, delete on audit_logs, order_status_history from app_user;
