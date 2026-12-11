-- Activation carte au téléphone seul tant que `otp_required` = false.
-- Réactiver le code SMS : update hedonia.loyalty_settings set otp_required = true;

create table if not exists hedonia.loyalty_settings (
  id boolean primary key default true,
  otp_required boolean not null default false,
  constraint loyalty_settings_single check (id)
);

insert into hedonia.loyalty_settings (id) values (true) on conflict do nothing;

alter table hedonia.loyalty_settings enable row level security;
revoke all on table hedonia.loyalty_settings from public, anon, authenticated;
grant all on table hedonia.loyalty_settings to service_role;

create or replace function hedonia._loyalty_open(p_phone text, p_name text, p_locale text, p_verified boolean)
returns uuid
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $$
declare
  v_card uuid;
  o record;
begin
  select id into v_card from hedonia.loyalty_cards where phone_norm = p_phone;
  if v_card is not null then
    update hedonia.loyalty_cards
    set contact_name = coalesce(p_name, contact_name),
        locale = coalesce(p_locale, locale),
        verified_at = case when p_verified then coalesce(verified_at, now()) else verified_at end
    where id = v_card;
    return v_card;
  end if;

  insert into hedonia.loyalty_cards (phone, phone_norm, contact_name, locale, verified_at)
  values (p_phone, p_phone, p_name, coalesce(p_locale, 'fr'), case when p_verified then now() end)
  returning id into v_card;

  -- Commandes déjà payées avant l'activation.
  for o in
    select id, total_mad, created_at from hedonia.orders
    where hedonia._phone_ma(phone) = p_phone
      and paid_at is not null
      and created_at > now() - interval '12 months'
    order by created_at
  loop
    perform hedonia._loyalty_award(v_card, o.total_mad, o.id, 'order', null, o.created_at);
  end loop;

  return v_card;
end;
$$;

create or replace function hedonia.loyalty_activate(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $$
declare
  v_phone text := hedonia._phone_ma(payload->>'phone');
  v_name text := nullif(left(trim(coalesce(payload->>'name', '')), 120), '');
  v_locale text := coalesce(nullif(trim(payload->>'locale'), ''), 'fr');
  v_card uuid;
begin
  if coalesce((select otp_required from hedonia.loyalty_settings), false) then
    raise exception 'otp_required';
  end if;
  if v_phone is null or length(v_phone) < 10 or length(v_phone) > 16 then
    raise exception 'invalid_phone';
  end if;
  if v_locale not in ('fr', 'en', 'es') then
    v_locale := 'fr';
  end if;

  v_card := hedonia._loyalty_open(v_phone, v_name, v_locale, false);
  return jsonb_build_object('token', (select token from hedonia.loyalty_cards where id = v_card))
    || hedonia._loyalty_view(v_card);
end;
$$;

create or replace function hedonia.loyalty_verify_otp(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'hedonia', 'extensions', 'public'
as $$
declare
  v_phone text := hedonia._phone_ma(payload->>'phone');
  v_code text := regexp_replace(coalesce(payload->>'code', ''), '[^0-9]', '', 'g');
  v_name text := nullif(left(trim(coalesce(payload->>'name', '')), 120), '');
  v_locale text := coalesce(nullif(trim(payload->>'locale'), ''), 'fr');
  v_row hedonia.loyalty_otps%rowtype;
  v_card uuid;
begin
  select * into v_row from hedonia.loyalty_otps where phone_norm = v_phone for update;
  if v_row.phone_norm is null or v_row.expires_at < now() then
    raise exception 'otp_expired';
  end if;
  if v_row.attempts >= 5 then
    raise exception 'otp_locked';
  end if;

  update hedonia.loyalty_otps set attempts = attempts + 1 where phone_norm = v_phone;

  if length(v_code) <> 6 or v_row.code_hash <> crypt(v_code, v_row.code_hash) then
    raise exception 'otp_invalid';
  end if;

  delete from hedonia.loyalty_otps where phone_norm = v_phone;

  v_card := hedonia._loyalty_open(v_phone, v_name, v_locale, true);
  return jsonb_build_object('token', (select token from hedonia.loyalty_cards where id = v_card))
    || hedonia._loyalty_view(v_card);
end;
$$;

revoke all on function hedonia._loyalty_open(text, text, text, boolean) from public, anon, authenticated;
revoke all on function hedonia.loyalty_activate(jsonb) from public;
grant execute on function hedonia.loyalty_activate(jsonb) to anon, authenticated, service_role;
