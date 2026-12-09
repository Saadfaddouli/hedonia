-- Devis personnalisation logo-sur-boîte (écriture via RPC security definer).

create table if not exists hedonia.personalize_quotes (
  id uuid primary key default gen_random_uuid(),
  product_id text not null,
  product_name text not null,
  phone text not null,
  phone_norm text generated always as (
    regexp_replace(phone, '[^0-9+]', '', 'g')
  ) stored,
  contact_name text not null,
  company text,
  locale text not null default 'fr',
  preview_path text,
  created_at timestamptz not null default now(),
  constraint personalize_phone_chk check (length(phone_norm) >= 8),
  constraint personalize_locale_chk check (locale in ('fr', 'en')),
  constraint personalize_name_chk check (char_length(trim(contact_name)) >= 2)
);

create index if not exists personalize_quotes_created_idx
  on hedonia.personalize_quotes (created_at desc);

create index if not exists personalize_quotes_product_idx
  on hedonia.personalize_quotes (product_id, created_at desc);

alter table hedonia.personalize_quotes enable row level security;

revoke all on table hedonia.personalize_quotes from public, anon, authenticated;
grant all on table hedonia.personalize_quotes to service_role;

create or replace function hedonia.submit_personalize_quote(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = hedonia, public
as $$
declare
  v_phone text := trim(coalesce(payload->>'phone', ''));
  v_phone_norm text;
  v_name text := trim(coalesce(payload->>'contact_name', ''));
  v_company text := nullif(trim(coalesce(payload->>'company', '')), '');
  v_locale text := coalesce(nullif(trim(payload->>'locale'), ''), 'fr');
  v_product_id text := trim(coalesce(payload->>'product_id', ''));
  v_product_name text := trim(coalesce(payload->>'product_name', ''));
  v_id uuid;
begin
  if v_product_id = '' or v_product_name = '' then
    raise exception 'invalid_product';
  end if;
  if char_length(v_name) < 2 then
    raise exception 'invalid_name';
  end if;

  v_phone_norm := regexp_replace(v_phone, '[^0-9+]', '', 'g');
  if length(v_phone_norm) < 8 then
    raise exception 'invalid_phone';
  end if;
  if v_locale not in ('fr', 'en') then
    v_locale := 'fr';
  end if;

  insert into hedonia.personalize_quotes (
    product_id, product_name, phone, contact_name, company, locale
  ) values (
    v_product_id, v_product_name, v_phone, v_name, v_company, v_locale
  )
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'replay', false);
end;
$$;

revoke all on function hedonia.submit_personalize_quote(jsonb) from public;
grant execute on function hedonia.submit_personalize_quote(jsonb) to anon, authenticated, service_role;
