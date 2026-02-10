-- Invitations and password resets. Only a hash of each one-time token is stored.
alter table users add column password_set_at timestamptz;
