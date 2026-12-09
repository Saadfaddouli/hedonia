-- Profils + adresses livraison (checkout Hédonia)
create table if not exists hedonia.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists hedonia.shipping_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references hedonia.profiles (id) on delete cascade,
  label text not null default 'default',
  contact_name text,
  phone text,
  company_name text,
  ice text,
  address_line text not null,
  city text not null default 'Casablanca',
  is_default boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists shipping_addresses_user_idx
  on hedonia.shipping_addresses (user_id, is_default desc);

alter table hedonia.profiles enable row level security;
alter table hedonia.shipping_addresses enable row level security;

drop policy if exists profiles_own on hedonia.profiles;
create policy profiles_own on hedonia.profiles
  for all to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists shipping_own on hedonia.shipping_addresses;
create policy shipping_own on hedonia.shipping_addresses
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

grant select, insert, update, delete on hedonia.profiles to authenticated;
grant select, insert, update, delete on hedonia.shipping_addresses to authenticated;

create or replace function hedonia.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = hedonia, public
as $$
begin
  insert into hedonia.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_hedonia on auth.users;
create trigger on_auth_user_created_hedonia
  after insert on auth.users
  for each row execute function hedonia.handle_new_user();
