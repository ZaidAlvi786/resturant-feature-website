-- Invitations and password resets. Only a hash of each one-time token is stored.
alter table users add column password_set_at timestamptz;
update users set password_set_at = created_at;

create table password_tokens (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  -- Set when a restaurant manager generated the link; null when it was sent to the account's own email.
  issuer_tenant_id uuid references tenants(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index password_tokens_user on password_tokens (user_id);
alter table password_tokens enable row level security;
