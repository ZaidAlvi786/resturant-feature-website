-- One running bill per dine-in guest: every order from the same visit is paid together.
alter table orders add column visit_id text;
create index orders_visit on orders (tenant_id, visit_id) where visit_id is not null;
create index orders_payment_reference on orders (tenant_id, payment_reference) where payment_reference is not null;

-- Each guest at a table asks for their own bill.
alter table table_requests add column visit_id text;
alter table table_requests add column customer_id uuid;
drop index one_open_request;
create unique index one_open_request on table_requests (table_id, kind, (coalesce(visit_id, ''))) where resolved_at is null;
