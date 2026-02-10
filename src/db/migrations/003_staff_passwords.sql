-- Invitations and password resets. Only a hash of each one-time token is stored.
alter table users add column password_set_at timestamptz;
update users set password_set_at = created_at;

create table password_tokens (
  token_hash text primary key,
