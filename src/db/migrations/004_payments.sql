-- How an order is to be paid and whether the money has arrived. Card numbers are never stored here:
-- online cards are typed on the payment provider's own page, and we keep only its reference.
alter table orders add column payment_method text not null default 'cash' check (payment_method in ('cash', 'card', 'online'));
alter table orders add column payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'paid'));
alter table orders add column paid_at timestamptz;
alter table orders add column paid_by uuid;
alter table orders add column payment_reference text;
