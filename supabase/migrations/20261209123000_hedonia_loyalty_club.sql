-- Club fidélité Hédonia : inscription par téléphone (security definer).

create table if not exists hedonia.loyalty_members (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  phone_norm text generated always as (
    regexp_replace(phone, '[^0-9+]', '', 'g')
  ) stored,
  contact_name text,
  locale text not null default 'fr',
  source text not null default 'checkout',
  offer_id text not null default 'double-points-2026-12',
  order_id uuid references hedonia.orders (id) on delete set null,
  consent boolean not null default false,
  consent_at timestamptz,
  created_at timestamptz not null default now(),
  constraint loyalty_phone_chk check (length(phone_norm) >= 8),
  constraint loyalty_consent_chk check (consent = true),
  constraint loyalty_locale_chk check (locale in ('fr', 'en')),
  constraint loyalty_phone_offer_uid unique (phone_norm, offer_id)
);

create index if not exists loyalty_members_created_idx
  on hedonia.loyalty_members (created_at desc);

create index if not exists loyalty_members_offer_idx
  on hedonia.loyalty_members (offer_id, created_at desc);

alter table hedonia.loyalty_members enable row level security;

revoke all on table hedonia.loyalty_members from public, anon, authenticated;
grant all on table hedonia.loyalty_members to service_role;

create or replace function hedonia.join_loyalty_club(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = hedonia, public
as $$
declare
  v_phone text := trim(coalesce(payload->>'phone', ''));
  v_phone_norm text;
  v_name text := nullif(trim(coalesce(payload->>'contact_name', '')), '');
  v_locale text := coalesce(nullif(trim(payload->>'locale'), ''), 'fr');
  v_source text := coalesce(nullif(trim(payload->>'source'), ''), 'checkout');
  v_offer text := coalesce(nullif(trim(payload->>'offer_id'), ''), 'double-points-2026-12');
  v_order uuid := nullif(trim(coalesce(payload->>'order_id', '')), '')::uuid;
  v_consent boolean := coalesce((payload->>'consent')::boolean, false);
  v_id uuid;
  v_replay boolean := false;
begin
  v_phone_norm := regexp_replace(v_phone, '[^0-9+]', '', 'g');
  if v_phone_norm is null or length(v_phone_norm) < 8 or length(v_phone_norm) > 20 then
    raise exception 'invalid_phone';
  end if;
  if v_locale not in ('fr', 'en') then
    v_locale := 'fr';
  end if;
  if not v_consent then
    raise exception 'consent_required';
  end if;

  select id into v_id
  from hedonia.loyalty_members
  where phone_norm = v_phone_norm
    and offer_id = v_offer;

  if v_id is not null then
    update hedonia.loyalty_members
    set consent = true,
        consent_at = now(),
        locale = v_locale,
        source = left(v_source, 64),
        contact_name = coalesce(v_name, contact_name),
        order_id = coalesce(v_order, order_id)
    where id = v_id;
    v_replay := true;
  else
    insert into hedonia.loyalty_members (
      phone, contact_name, locale, source, offer_id, order_id, consent, consent_at
    )
    values (
      v_phone, v_name, v_locale, left(v_source, 64), v_offer, v_order, true, now()
    )
    returning id into v_id;
  end if;

  return jsonb_build_object(
    'id', v_id,
    'phone', v_phone,
    'offer_id', v_offer,
    'replay', v_replay
  );
end;
$$;

revoke all on function hedonia.join_loyalty_club(jsonb) from public;
grant execute on function hedonia.join_loyalty_club(jsonb) to anon, authenticated, service_role;
