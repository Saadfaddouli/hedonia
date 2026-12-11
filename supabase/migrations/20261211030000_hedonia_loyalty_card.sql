-- Carte fidélité Hédonia : 10 tampons = 1 coffret signature offert.
-- Tampon posé seulement quand l'équipe marque la commande payée (ou en boutique via QR).
-- Règles : achat >= 500 MAD ; coffret = moyenne des 10 achats, plafonné à 1 000 MAD ;
-- double tampon pour les achats jusqu'au 13/12/2026 inclus.
-- Clé textbee : Vault `hedonia_textbee_api_key`, `hedonia_textbee_device_id`, `hedonia_textbee_sim`.

alter table hedonia.orders add column if not exists paid_at timestamptz;

create table if not exists hedonia.loyalty_cards (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  phone_norm text not null unique,
  contact_name text,
  locale text not null default 'fr',
  token uuid not null unique default gen_random_uuid(),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists hedonia.loyalty_otps (
  phone_norm text primary key,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0,
  sent_count integer not null default 1,
  window_start timestamptz not null default now(),
  last_sent_at timestamptz not null default now()
);

create table if not exists hedonia.staff_accounts (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  email_norm text not null unique,
  password_hash text not null,
  name text,
  active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists hedonia.staff_sessions (
  token uuid primary key default gen_random_uuid(),
  account_id uuid not null references hedonia.staff_accounts (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '12 hours',
  created_at timestamptz not null default now()
);

create table if not exists hedonia.loyalty_stamps (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references hedonia.loyalty_cards (id) on delete cascade,
  order_id uuid unique references hedonia.orders (id) on delete set null,
  amount_mad numeric(12, 2) not null,
  stamps integer not null default 1,
  source text not null,
  staff_id uuid references hedonia.staff_accounts (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint loyalty_stamps_n_chk check (stamps between 1 and 2),
  constraint loyalty_stamps_source_chk check (source in ('order', 'boutique'))
);

create index if not exists loyalty_stamps_card_idx
  on hedonia.loyalty_stamps (card_id, created_at, id);

create table if not exists hedonia.loyalty_rewards (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references hedonia.loyalty_cards (id) on delete cascade,
  cycle integer not null,
  value_mad numeric(12, 2) not null,
  created_at timestamptz not null default now(),
  redeemed_at timestamptz,
  redeemed_by uuid references hedonia.staff_accounts (id) on delete set null,
  unique (card_id, cycle)
);

alter table hedonia.loyalty_cards enable row level security;
alter table hedonia.loyalty_otps enable row level security;
alter table hedonia.staff_accounts enable row level security;
alter table hedonia.staff_sessions enable row level security;
alter table hedonia.loyalty_stamps enable row level security;
alter table hedonia.loyalty_rewards enable row level security;

revoke all on table hedonia.loyalty_cards, hedonia.loyalty_otps, hedonia.staff_accounts,
  hedonia.staff_sessions, hedonia.loyalty_stamps, hedonia.loyalty_rewards
  from public, anon, authenticated;
grant all on table hedonia.loyalty_cards, hedonia.loyalty_otps, hedonia.staff_accounts,
  hedonia.staff_sessions, hedonia.loyalty_stamps, hedonia.loyalty_rewards
  to service_role;

-- ---------------------------------------------------------------- helpers

create or replace function hedonia._phone_ma(p text)
returns text
language sql
immutable
as $$
  select case
    when d is null or d = '' then null
    when d like '+%' then d
    when d like '00%' then '+' || substr(d, 3)
    when d like '212%' then '+' || d
    when d like '0%' and length(d) = 10 then '+212' || substr(d, 2)
    else '+' || d
  end
  from (select regexp_replace(coalesce(p, ''), '[^0-9+]', '', 'g') as d) s;
$$;

create or replace function hedonia._mask_phone(p text)
returns text
language sql
immutable
as $$
  select case when length(p) > 6
    then left(p, 4) || repeat('•', greatest(length(p) - 7, 1)) || right(p, 3)
    else p end;
$$;

create or replace function hedonia._staff(p_token text)
returns uuid
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $$
declare
  v_id uuid;
begin
  select s.account_id into v_id
  from hedonia.staff_sessions s
  join hedonia.staff_accounts a on a.id = s.account_id and a.active
  where s.token = nullif(trim(coalesce(p_token, '')), '')::uuid
    and s.expires_at > now();
  if v_id is null then
    raise exception 'staff_session_invalid';
  end if;
  return v_id;
exception
  when invalid_text_representation then
    raise exception 'staff_session_invalid';
end;
$$;

-- Pose les tampons d'un achat et ouvre les coffrets des cycles complets.
create or replace function hedonia._loyalty_award(
  p_card uuid,
  p_amount numeric,
  p_order uuid,
  p_source text,
  p_staff uuid,
  p_at timestamptz
)
returns integer
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $$
declare
  c_min constant numeric := 500;
  c_cap constant numeric := 1000;
  c_every constant integer := 10;
  c_double_until constant timestamptz := '2026-12-13T23:59:59+01:00';
  v_n integer;
  v_total integer;
  v_cycle integer;
  v_value numeric;
begin
  if p_card is null or coalesce(p_amount, 0) < c_min then
    return 0;
  end if;
  if p_order is not null and exists (select 1 from hedonia.loyalty_stamps where order_id = p_order) then
    return 0;
  end if;

  v_n := case when p_at <= c_double_until then 2 else 1 end;

  insert into hedonia.loyalty_stamps (card_id, order_id, amount_mad, stamps, source, staff_id, created_at)
  values (p_card, p_order, round(p_amount, 2), v_n, p_source, p_staff, coalesce(p_at, now()));

  select coalesce(sum(stamps), 0) into v_total from hedonia.loyalty_stamps where card_id = p_card;

  for v_cycle in 1 .. (v_total / c_every) loop
    if not exists (select 1 from hedonia.loyalty_rewards where card_id = p_card and cycle = v_cycle) then
      select avg(u.amount_mad) into v_value
      from (
        select s.amount_mad,
               row_number() over (order by s.created_at, s.id, g) as pos
        from hedonia.loyalty_stamps s
        cross join generate_series(1, s.stamps) g
        where s.card_id = p_card
      ) u
      where u.pos > (v_cycle - 1) * c_every and u.pos <= v_cycle * c_every;

      insert into hedonia.loyalty_rewards (card_id, cycle, value_mad)
      values (p_card, v_cycle, least(c_cap, round(v_value)));
    end if;
  end loop;

  return v_n;
end;
$$;

create or replace function hedonia._loyalty_view(p_card uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $$
declare
  v_card hedonia.loyalty_cards%rowtype;
  v_total integer;
  v_slots jsonb;
  v_rewards jsonb;
  v_pending integer;
begin
  select * into v_card from hedonia.loyalty_cards where id = p_card;
  if v_card.id is null then
    raise exception 'card_not_found';
  end if;

  select coalesce(sum(stamps), 0) into v_total from hedonia.loyalty_stamps where card_id = p_card;

  -- Cases du cycle en cours (dates des tampons).
  select coalesce(jsonb_agg(to_char(u.created_at at time zone 'Africa/Casablanca', 'DD/MM') order by u.pos), '[]'::jsonb)
  into v_slots
  from (
    select s.created_at,
           row_number() over (order by s.created_at, s.id, g) as pos
    from hedonia.loyalty_stamps s
    cross join generate_series(1, s.stamps) g
    where s.card_id = p_card
  ) u
  where u.pos > (v_total / 10) * 10;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', r.id, 'cycle', r.cycle, 'value_mad', r.value_mad
  ) order by r.cycle), '[]'::jsonb)
  into v_rewards
  from hedonia.loyalty_rewards r
  where r.card_id = p_card and r.redeemed_at is null;

  select count(*) into v_pending
  from hedonia.orders o
  where hedonia._phone_ma(o.phone) = v_card.phone_norm
    and o.paid_at is null
    and o.total_mad >= 500
    and o.created_at > now() - interval '60 days';

  return jsonb_build_object(
    'name', v_card.contact_name,
    'phone', hedonia._mask_phone(v_card.phone_norm),
    'card_token', v_card.token,
    'total', v_total,
    'slots', v_slots,
    'rewards', v_rewards,
    'pending', v_pending,
    'since', to_char(v_card.created_at at time zone 'Africa/Casablanca', 'MM/YYYY')
  );
end;
$$;

-- ---------------------------------------------------------------- client

create or replace function hedonia.loyalty_send_otp(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'hedonia', 'extensions', 'public'
as $$
declare
  v_phone text := hedonia._phone_ma(payload->>'phone');
  v_locale text := coalesce(nullif(trim(payload->>'locale'), ''), 'fr');
  v_row hedonia.loyalty_otps%rowtype;
  v_code text;
  v_key text;
  v_device text;
  v_sim text;
  v_msg text;
  v_body jsonb;
begin
  if v_phone is null or length(v_phone) < 10 or length(v_phone) > 16 then
    raise exception 'invalid_phone';
  end if;

  if (select count(*) from hedonia.loyalty_otps where last_sent_at > now() - interval '1 hour') >= 60 then
    raise exception 'otp_busy';
  end if;

  select * into v_row from hedonia.loyalty_otps where phone_norm = v_phone;
  if v_row.phone_norm is not null then
    if v_row.last_sent_at > now() - interval '45 seconds' then
      raise exception 'otp_wait';
    end if;
    if v_row.window_start > now() - interval '1 hour' and v_row.sent_count >= 4 then
      raise exception 'otp_too_many';
    end if;
  end if;

  select decrypted_secret into v_key from vault.decrypted_secrets where name = 'hedonia_textbee_api_key';
  select decrypted_secret into v_device from vault.decrypted_secrets where name = 'hedonia_textbee_device_id';
  select decrypted_secret into v_sim from vault.decrypted_secrets where name = 'hedonia_textbee_sim';
  if v_key is null or v_device is null then
    raise exception 'sms_unavailable';
  end if;

  v_code := lpad(((('x' || encode(gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 1000000)::text, 6, '0');

  insert into hedonia.loyalty_otps (phone_norm, code_hash, expires_at, attempts, sent_count, window_start, last_sent_at)
  values (v_phone, crypt(v_code, gen_salt('bf')), now() + interval '10 minutes', 0, 1, now(), now())
  on conflict (phone_norm) do update
  set code_hash = excluded.code_hash,
      expires_at = excluded.expires_at,
      attempts = 0,
      sent_count = case when hedonia.loyalty_otps.window_start > now() - interval '1 hour'
                        then hedonia.loyalty_otps.sent_count + 1 else 1 end,
      window_start = case when hedonia.loyalty_otps.window_start > now() - interval '1 hour'
                          then hedonia.loyalty_otps.window_start else now() end,
      last_sent_at = now();

  v_msg := case v_locale
    when 'en' then 'Hedonia - your card code: ' || v_code
    when 'es' then 'Hedonia - su codigo de tarjeta: ' || v_code
    else 'Hedonia - votre code carte : ' || v_code
  end;

  v_body := jsonb_build_object('recipients', jsonb_build_array(v_phone), 'message', v_msg, 'deviceId', v_device);
  if v_sim ~ '^[0-9]+$' then
    v_body := v_body || jsonb_build_object('simSubscriptionId', v_sim::int);
  end if;

  perform net.http_post(
    url := 'https://api.textbee.dev/api/v1/gateway/send-sms',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-api-key', v_key),
    body := v_body
  );

  return jsonb_build_object('sent', true, 'phone', hedonia._mask_phone(v_phone));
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
  v_new boolean := false;
  o record;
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

  select id into v_card from hedonia.loyalty_cards where phone_norm = v_phone;
  if v_card is null then
    insert into hedonia.loyalty_cards (phone, phone_norm, contact_name, locale, verified_at)
    values (v_phone, v_phone, v_name, v_locale, now())
    returning id into v_card;
    v_new := true;
  else
    update hedonia.loyalty_cards
    set verified_at = coalesce(verified_at, now()),
        contact_name = coalesce(v_name, contact_name),
        locale = v_locale
    where id = v_card;
  end if;

  -- Commandes déjà payées avant l'activation : on les tamponne.
  if v_new then
    for o in
      select id, total_mad, created_at from hedonia.orders
      where hedonia._phone_ma(phone) = v_phone
        and paid_at is not null
        and created_at > now() - interval '12 months'
      order by created_at
    loop
      perform hedonia._loyalty_award(v_card, o.total_mad, o.id, 'order', null, o.created_at);
    end loop;
  end if;

  return jsonb_build_object('token', (select token from hedonia.loyalty_cards where id = v_card))
    || hedonia._loyalty_view(v_card);
end;
$$;

create or replace function hedonia.loyalty_card(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $$
declare
  v_card uuid;
begin
  select id into v_card from hedonia.loyalty_cards
  where token = nullif(trim(coalesce(payload->>'token', '')), '')::uuid;
  if v_card is null then
    raise exception 'card_not_found';
  end if;
  return hedonia._loyalty_view(v_card);
exception
  when invalid_text_representation then
    raise exception 'card_not_found';
end;
$$;

-- ---------------------------------------------------------------- équipe

create or replace function hedonia.staff_login(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'hedonia', 'extensions', 'public'
as $$
declare
  v_email text := lower(trim(coalesce(payload->>'email', '')));
  v_password text := coalesce(payload->>'password', '');
  v_account hedonia.staff_accounts%rowtype;
  v_token uuid;
begin
  select * into v_account from hedonia.staff_accounts where email_norm = v_email and active;
  if v_account.id is null or v_account.password_hash <> crypt(v_password, v_account.password_hash) then
    perform pg_sleep(0.6);
    raise exception 'invalid_credentials';
  end if;

  delete from hedonia.staff_sessions where expires_at < now();
  insert into hedonia.staff_sessions (account_id) values (v_account.id) returning token into v_token;
  update hedonia.staff_accounts set last_login_at = now() where id = v_account.id;

  return jsonb_build_object('token', v_token, 'name', coalesce(v_account.name, v_account.email));
end;
$$;

create or replace function hedonia.staff_orders(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $$
declare
  v_staff uuid := hedonia._staff(payload->>'token');
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', o.id,
      'ref', upper(left(replace(o.id::text, '-', ''), 8)),
      'name', coalesce(nullif(o.company_name, ''), o.contact_name),
      'phone', o.phone,
      'total_mad', o.total_mad,
      'payment', o.payment_method,
      'created_at', o.created_at,
      'paid_at', o.paid_at,
      'has_card', c.id is not null,
      'stamped', s.id is not null
    ) order by o.created_at desc)
    from (select * from hedonia.orders order by created_at desc limit 80) o
    left join hedonia.loyalty_cards c on c.phone_norm = hedonia._phone_ma(o.phone)
    left join hedonia.loyalty_stamps s on s.order_id = o.id
  ), '[]'::jsonb);
end;
$$;

create or replace function hedonia.staff_mark_paid(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $$
declare
  v_staff uuid := hedonia._staff(payload->>'token');
  v_order hedonia.orders%rowtype;
  v_card uuid;
  v_n integer := 0;
begin
  select * into v_order from hedonia.orders
  where id = (payload->>'order_id')::uuid
  for update;
  if v_order.id is null then
    raise exception 'order_not_found';
  end if;

  if v_order.paid_at is null then
    update hedonia.orders set paid_at = now() where id = v_order.id;
  end if;

  select id into v_card from hedonia.loyalty_cards where phone_norm = hedonia._phone_ma(v_order.phone);
  if v_card is not null then
    v_n := hedonia._loyalty_award(v_card, v_order.total_mad, v_order.id, 'order', v_staff, v_order.created_at);
  end if;

  return jsonb_build_object('paid', true, 'stamps', v_n, 'has_card', v_card is not null);
end;
$$;

create or replace function hedonia.staff_card(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $$
declare
  v_staff uuid := hedonia._staff(payload->>'token');
  v_card uuid;
  v_key text := trim(coalesce(payload->>'card', ''));
begin
  if v_key ~* '^[0-9a-f-]{36}$' then
    select id into v_card from hedonia.loyalty_cards where token = v_key::uuid;
  else
    select id into v_card from hedonia.loyalty_cards where phone_norm = hedonia._phone_ma(v_key);
  end if;
  if v_card is null then
    raise exception 'card_not_found';
  end if;
  return jsonb_build_object('card_id', v_card) || hedonia._loyalty_view(v_card);
end;
$$;

create or replace function hedonia.staff_stamp(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $$
declare
  v_staff uuid := hedonia._staff(payload->>'token');
  v_card uuid := (payload->>'card_id')::uuid;
  v_amount numeric := (payload->>'amount_mad')::numeric;
  v_n integer;
begin
  if not exists (select 1 from hedonia.loyalty_cards where id = v_card) then
    raise exception 'card_not_found';
  end if;
  if v_amount is null or v_amount < 500 then
    raise exception 'below_minimum';
  end if;
  if v_amount > 200000 then
    raise exception 'amount_invalid';
  end if;
  v_n := hedonia._loyalty_award(v_card, v_amount, null, 'boutique', v_staff, now());
  return jsonb_build_object('stamps', v_n) || hedonia._loyalty_view(v_card);
end;
$$;

create or replace function hedonia.staff_redeem(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $$
declare
  v_staff uuid := hedonia._staff(payload->>'token');
  v_reward hedonia.loyalty_rewards%rowtype;
begin
  update hedonia.loyalty_rewards
  set redeemed_at = now(), redeemed_by = v_staff
  where id = (payload->>'reward_id')::uuid and redeemed_at is null
  returning * into v_reward;
  if v_reward.id is null then
    raise exception 'reward_not_found';
  end if;
  return hedonia._loyalty_view(v_reward.card_id);
end;
$$;

-- Pose la clé textbee dans Vault (service_role uniquement, appelé par script).
create or replace function hedonia.set_textbee_secrets(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $$
declare
  k text;
  v text;
begin
  foreach k in array array['hedonia_textbee_api_key', 'hedonia_textbee_device_id', 'hedonia_textbee_sim'] loop
    v := nullif(trim(coalesce(payload->>k, '')), '');
    continue when v is null;
    if exists (select 1 from vault.secrets where name = k) then
      perform vault.update_secret((select id from vault.secrets where name = k), v);
    else
      perform vault.create_secret(v, k);
    end if;
  end loop;
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function hedonia._phone_ma(text), hedonia._mask_phone(text), hedonia._staff(text),
  hedonia._loyalty_award(uuid, numeric, uuid, text, uuid, timestamptz), hedonia._loyalty_view(uuid),
  hedonia.set_textbee_secrets(jsonb)
  from public, anon, authenticated;
grant execute on function hedonia.set_textbee_secrets(jsonb) to service_role;

revoke all on function hedonia.loyalty_send_otp(jsonb), hedonia.loyalty_verify_otp(jsonb),
  hedonia.loyalty_card(jsonb), hedonia.staff_login(jsonb), hedonia.staff_orders(jsonb),
  hedonia.staff_mark_paid(jsonb), hedonia.staff_card(jsonb), hedonia.staff_stamp(jsonb),
  hedonia.staff_redeem(jsonb)
  from public;
grant execute on function hedonia.loyalty_send_otp(jsonb), hedonia.loyalty_verify_otp(jsonb),
  hedonia.loyalty_card(jsonb), hedonia.staff_login(jsonb), hedonia.staff_orders(jsonb),
  hedonia.staff_mark_paid(jsonb), hedonia.staff_card(jsonb), hedonia.staff_stamp(jsonb),
  hedonia.staff_redeem(jsonb)
  to anon, authenticated, service_role;
