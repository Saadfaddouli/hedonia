-- Accès entreprises partenaires (studio personnalisation) + demandes d'accès.
-- Comptes seedés hors migration (mots de passe jamais commités) :
--   insert into hedonia.partner_accounts (email, password_hash, company)
--   values ('x@y.ma', extensions.crypt('…', extensions.gen_salt('bf')), 'Société');

create table if not exists hedonia.partner_accounts (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  email_norm text generated always as (lower(trim(email))) stored,
  password_hash text not null,
  company text,
  active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  constraint partner_accounts_email_uid unique (email_norm)
);

create table if not exists hedonia.partner_sessions (
  token uuid primary key default gen_random_uuid(),
  account_id uuid not null references hedonia.partner_accounts (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '12 hours',
  created_at timestamptz not null default now()
);

create index if not exists partner_sessions_account_idx
  on hedonia.partner_sessions (account_id, expires_at desc);

create table if not exists hedonia.partner_requests (
  id uuid primary key default gen_random_uuid(),
  company text not null,
  contact_name text not null,
  position text not null,
  phone text not null,
  phone_norm text generated always as (regexp_replace(phone, '[^0-9+]', '', 'g')) stored,
  ice text not null,
  locale text not null default 'fr',
  source text,
  status text not null default 'new',
  created_at timestamptz not null default now(),
  constraint partner_requests_phone_chk check (length(phone_norm) >= 8),
  constraint partner_requests_ice_chk check (ice ~ '^[0-9]{15}$'),
  constraint partner_requests_status_chk check (status in ('new', 'contacted', 'approved', 'rejected'))
);

create index if not exists partner_requests_created_idx
  on hedonia.partner_requests (created_at desc);

alter table hedonia.partner_accounts enable row level security;
alter table hedonia.partner_sessions enable row level security;
alter table hedonia.partner_requests enable row level security;

revoke all on table hedonia.partner_accounts, hedonia.partner_sessions, hedonia.partner_requests
  from public, anon, authenticated;
grant all on table hedonia.partner_accounts, hedonia.partner_sessions, hedonia.partner_requests
  to service_role;

create or replace function hedonia.partner_login(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = hedonia, extensions, public
as $$
declare
  v_email text := lower(trim(coalesce(payload->>'email', '')));
  v_password text := coalesce(payload->>'password', '');
  v_account hedonia.partner_accounts%rowtype;
  v_token uuid;
  v_expires timestamptz;
begin
  select * into v_account
  from hedonia.partner_accounts
  where email_norm = v_email and active;

  if v_account.id is null or v_account.password_hash <> crypt(v_password, v_account.password_hash) then
    perform pg_sleep(0.6);
    raise exception 'invalid_credentials';
  end if;

  delete from hedonia.partner_sessions where expires_at < now();

  insert into hedonia.partner_sessions (account_id)
  values (v_account.id)
  returning token, expires_at into v_token, v_expires;

  update hedonia.partner_accounts set last_login_at = now() where id = v_account.id;

  return jsonb_build_object(
    'token', v_token,
    'company', v_account.company,
    'expires_at', v_expires
  );
end;
$$;

create or replace function hedonia.partner_session_check(p_token uuid)
returns boolean
language sql
stable
security definer
set search_path = hedonia, public
as $$
  select exists (
    select 1
    from hedonia.partner_sessions s
    join hedonia.partner_accounts a on a.id = s.account_id
    where s.token = p_token and s.expires_at > now() and a.active
  );
$$;

create or replace function hedonia.submit_partner_request(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = hedonia, public
as $$
declare
  v_company text := trim(coalesce(payload->>'company', ''));
  v_name text := trim(coalesce(payload->>'contact_name', ''));
  v_position text := trim(coalesce(payload->>'position', ''));
  v_phone text := trim(coalesce(payload->>'phone', ''));
  v_ice text := regexp_replace(coalesce(payload->>'ice', ''), '\s', '', 'g');
  v_locale text := coalesce(nullif(trim(payload->>'locale'), ''), 'fr');
  v_source text := left(nullif(trim(coalesce(payload->>'source', '')), ''), 128);
  v_id uuid;
begin
  if char_length(v_company) < 2 then raise exception 'invalid_company'; end if;
  if char_length(v_name) < 2 then raise exception 'invalid_name'; end if;
  if char_length(v_position) < 2 then raise exception 'invalid_position'; end if;
  if length(regexp_replace(v_phone, '[^0-9+]', '', 'g')) < 8 then raise exception 'invalid_phone'; end if;
  if v_ice !~ '^[0-9]{15}$' then raise exception 'invalid_ice'; end if;
  if v_locale not in ('fr', 'en') then v_locale := 'fr'; end if;

  insert into hedonia.partner_requests (company, contact_name, position, phone, ice, locale, source)
  values (left(v_company, 160), left(v_name, 120), left(v_position, 120), left(v_phone, 32), v_ice, v_locale, v_source)
  returning id into v_id;

  return jsonb_build_object('id', v_id);
end;
$$;

revoke all on function hedonia.partner_login(jsonb) from public;
revoke all on function hedonia.partner_session_check(uuid) from public;
revoke all on function hedonia.submit_partner_request(jsonb) from public;
grant execute on function hedonia.partner_login(jsonb) to anon, authenticated, service_role;
grant execute on function hedonia.partner_session_check(uuid) to anon, authenticated, service_role;
grant execute on function hedonia.submit_partner_request(jsonb) to anon, authenticated, service_role;
