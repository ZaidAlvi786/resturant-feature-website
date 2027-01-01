-- Customers confirm their email address by clicking a link. Ordering never depends on it.
alter table customers add column email_verified_at timestamptz;
alter table customer_tokens add column purpose text not null default 'reset' check (purpose in ('reset', 'confirm'));
