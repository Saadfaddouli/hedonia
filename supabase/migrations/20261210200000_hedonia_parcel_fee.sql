-- Colis tout le Maroc : 50 DH sous 3 kg, au-delà 50 DH + complément confirmé (fee_pending).
-- Poids facturable par ligne = max(réel estimé, volumétrique L×l×h / 5000), × quantité.

alter table hedonia.orders add column if not exists parcel_weight_g integer;

create or replace function hedonia.quote_parcel(items jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = hedonia, public
as $$
declare
  it jsonb;
  pid text;
  lvl_id bigint;
  lvl integer;
  qty integer;
  dims numeric[];
  vol numeric;
  contents numeric;
  kind text;
  total_g numeric := 0;
  n integer := 0;
begin
  if items is null or jsonb_typeof(items) <> 'array' then
    return jsonb_build_object('weight_g', 0, 'fee_mad', 50, 'pending', true);
  end if;

  for it in select value from jsonb_array_elements(items) limit 200 loop
    pid := nullif(btrim(coalesce(it->>'product_id', '')), '');
    continue when pid is null;

    begin
      lvl_id := nullif(it->>'price_level_id', '')::bigint;
    exception when others then
      lvl_id := null;
    end;
    begin
      lvl := nullif(it->>'price_level', '')::integer;
    exception when others then
      lvl := null;
    end;
    begin
      qty := greatest(1, least(999, coalesce((it->>'quantity')::integer, 1)));
    exception when others then
      qty := 1;
    end;

    select array_agg(least(200, greatest(1, replace(m.v[1], ',', '.')::numeric)) order by m.ord)
    into dims
    from hedonia.products p
    cross join lateral regexp_matches(coalesce(p.dimensions, ''), '(\d+(?:[.,]\d+)?)', 'g')
      with ordinality as m(v, ord)
    where p.id = pid;

    vol := coalesce(dims[1], 25) * coalesce(dims[2], dims[1], 25) * coalesce(dims[3], 8);

    select pl.weight_g, pl.package_kind
    into contents, kind
    from hedonia.price_levels pl
    where pl.product_id = pid
      and (lvl_id is null or pl.id = lvl_id)
      and (lvl is null or lvl_id is not null or pl.price_level = lvl)
    order by pl.price_level, pl.weight_g desc nulls last
    limit 1;

    if contents is null then
      contents := case
        when kind = 'flat' then 0
        when kind = 'epicerie_fine_fill' then 2000
        else 1000
      end;
    end if;

    total_g := total_g + greatest(contents + 250 + vol * 0.04, vol / 5.0) * qty;
    n := n + 1;
  end loop;

  if n = 0 then
    return jsonb_build_object('weight_g', 0, 'fee_mad', 50, 'pending', true);
  end if;

  return jsonb_build_object(
    'weight_g', round(total_g)::integer,
    'fee_mad', 50,
    'pending', total_g >= 3000
  );
end;
$$;

revoke all on function hedonia.quote_parcel(jsonb) from public;
grant execute on function hedonia.quote_parcel(jsonb) to anon, authenticated, service_role;

create or replace function hedonia.submit_order(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $function$
declare
  sess uuid;
  existing uuid;
  fulfillment text;
  party text;
  place_mode text;
  contact_name text;
  company_name text;
  phone text;
  address_line text;
  city text;
  lat double precision;
  lng double precision;
  place_label text;
  payment_method text;
  client_ice text;
  want_invoice boolean;
  card_message text;
  purchase_order_path text;
  subtotal numeric(12,2);
  fee numeric(12,2);
  pending boolean;
  weight_g integer;
  est jsonb;
  total numeric(12,2);
  snap jsonb;
  new_id uuid;
  phone_digits text;
begin
  if payload is null or jsonb_typeof(payload) <> 'object' then
    raise exception 'commande invalide';
  end if;

  begin
    sess := (payload->>'session_id')::uuid;
  exception when others then
    raise exception 'session invalide';
  end;

  if not exists (select 1 from hedonia.cart_sessions where id = sess) then
    raise exception 'session inconnue';
  end if;

  select o.id into existing
  from hedonia.orders o
  where o.session_id = sess
    and o.created_at > now() - interval '2 minutes'
  order by o.created_at desc
  limit 1;

  if existing is not null then
    return jsonb_build_object('id', existing, 'status', 'received', 'replay', true);
  end if;

  fulfillment := payload->>'fulfillment';
  party := payload->>'party';
  place_mode := payload->>'place_mode';
  contact_name := btrim(coalesce(payload->>'contact_name', ''));
  company_name := nullif(btrim(coalesce(payload->>'company_name', '')), '');
  phone := btrim(coalesce(payload->>'phone', ''));
  address_line := nullif(btrim(coalesce(payload->>'address_line', '')), '');
  city := nullif(btrim(coalesce(payload->>'city', '')), '');
  place_label := nullif(btrim(coalesce(payload->>'place_label', '')), '');
  payment_method := nullif(btrim(coalesce(payload->>'payment_method', '')), '');
  client_ice := nullif(btrim(coalesce(payload->>'client_ice', '')), '');
  want_invoice := coalesce((payload->>'want_invoice')::boolean, false);
  card_message := nullif(btrim(coalesce(payload->>'card_message', '')), '');
  purchase_order_path := nullif(btrim(coalesce(payload->>'purchase_order_path', '')), '');

  if fulfillment not in ('courier', 'pickup', 'parcel') then
    raise exception 'mode de réception invalide';
  end if;
  if party not in ('person', 'company') then
    raise exception 'destinataire invalide';
  end if;
  if payment_method is null or payment_method not in ('onsite', 'cheque', 'transfer') then
    raise exception 'mode de paiement requis';
  end if;
  if char_length(contact_name) < 2 or char_length(contact_name) > 120 then
    raise exception 'nom requis';
  end if;
  if party = 'company' and (company_name is null or char_length(company_name) > 160) then
    raise exception 'société requise';
  end if;
  if party = 'company' and (client_ice is null or char_length(client_ice) < 8) then
    raise exception 'ICE société requis';
  end if;
  if party = 'person' then
    company_name := null;
    client_ice := null;
  end if;

  phone_digits := regexp_replace(phone, '\D', '', 'g');
  if char_length(phone_digits) < 8 or char_length(phone_digits) > 15 then
    raise exception 'téléphone requis';
  end if;

  if fulfillment = 'pickup' then
    place_mode := 'shop';
    address_line := '29, rue de l’Imam El Aloussi';
    city := 'Casablanca';
    lat := 33.594178;
    lng := -7.640814;
    place_label := coalesce(place_label, 'Hédonia Épicerie Fine');
    fee := 0;
    pending := false;
  else
    if place_mode not in ('address', 'geo') then
      raise exception 'lieu requis';
    end if;
    if place_mode = 'address' then
      if address_line is null or char_length(address_line) > 240 then
        raise exception 'adresse requise';
      end if;
      if city is not null and char_length(city) > 80 then
        raise exception 'ville invalide';
      end if;
      lat := null;
      lng := null;
    else
      begin
        lat := (payload->>'lat')::double precision;
        lng := (payload->>'lng')::double precision;
      exception when others then
        raise exception 'localisation requise';
      end;
      if lat is null or lng is null or lat < -90 or lat > 90 or lng < -180 or lng > 180 then
        raise exception 'localisation requise';
      end if;
      address_line := null;
      city := null;
      if place_label is null then
        place_label := 'Ma localisation';
      end if;
    end if;
    if fulfillment = 'courier' then
      fee := 0;
      pending := false;
    else
      select hedonia.quote_parcel(coalesce(jsonb_agg(jsonb_build_object(
        'product_id', product_id,
        'price_level_id', price_level_id,
        'price_level', metadata->>'price_level',
        'quantity', quantity
      )), '[]'::jsonb))
      into est
      from hedonia.cart_lines
      where session_id = sess;
      fee := coalesce((est->>'fee_mad')::numeric, 50);
      pending := coalesce((est->>'pending')::boolean, true);
      weight_g := (est->>'weight_g')::integer;
    end if;
  end if;

  select coalesce(sum(quantity * unit_price_mad), 0)::numeric(12,2)
  into subtotal
  from hedonia.cart_lines
  where session_id = sess;

  if subtotal is null or subtotal <= 0 then
    raise exception 'panier vide';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'client_line_id', client_line_id,
    'product_id', product_id,
    'price_level_id', price_level_id,
    'quantity', quantity,
    'unit_price_mad', unit_price_mad,
    'label', label,
    'package_label', package_label,
    'metadata', metadata
  ) order by updated_at), '[]'::jsonb)
  into snap
  from hedonia.cart_lines
  where session_id = sess;

  total := subtotal + fee;

  insert into hedonia.orders (
    session_id, fulfillment, party, contact_name, company_name, phone,
    place_mode, address_line, city, lat, lng, place_label,
    payment_method, client_ice, want_invoice, card_message, purchase_order_path,
    subtotal_mad, delivery_fee_mad, fee_pending, total_mad, lines, parcel_weight_g
  ) values (
    sess, fulfillment, party, contact_name, company_name, phone,
    place_mode, address_line, city, lat, lng, place_label,
    payment_method, client_ice, want_invoice, card_message, purchase_order_path,
    subtotal, fee, pending, total, snap, weight_g
  )
  returning id into new_id;

  update hedonia.cart_sessions
  set status = 'submitted',
      submitted_at = now(),
      updated_at = now()
  where id = sess;

  return jsonb_build_object(
    'id', new_id,
    'status', 'received',
    'subtotal_mad', subtotal,
    'delivery_fee_mad', fee,
    'fee_pending', pending,
    'parcel_weight_g', weight_g,
    'total_mad', total,
    'replay', false
  );
end;
$function$;

-- Backfill : commandes colis existantes recalculées depuis leur snapshot de lignes.
update hedonia.orders o
set parcel_weight_g = (q.est->>'weight_g')::integer,
    delivery_fee_mad = (q.est->>'fee_mad')::numeric,
    fee_pending = (q.est->>'pending')::boolean,
    total_mad = o.subtotal_mad + (q.est->>'fee_mad')::numeric
from (
  select o2.id,
         hedonia.quote_parcel(coalesce((
           select jsonb_agg(jsonb_build_object(
             'product_id', l->>'product_id',
             'price_level_id', l->>'price_level_id',
             'price_level', l->'metadata'->>'price_level',
             'quantity', l->>'quantity'
           ))
           from jsonb_array_elements(coalesce(o2.lines, '[]'::jsonb)) l
         ), '[]'::jsonb)) as est
  from hedonia.orders o2
  where o2.fulfillment = 'parcel'
) q
where o.id = q.id;
