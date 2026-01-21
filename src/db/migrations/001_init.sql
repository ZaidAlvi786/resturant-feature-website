-- Role used for every tenant-scoped query. Row level security applies to it.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'app_user') then create role app_user nologin; end if;
end $$;
grant app_user to current_user;

create table tenants (
  id uuid primary key default gen_random_uuid(),
