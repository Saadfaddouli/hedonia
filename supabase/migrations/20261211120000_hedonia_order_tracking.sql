-- Suivi commande : statuts, numéro lisible, historique, kanban équipe, notifications realtime.

alter table hedonia.orders drop constraint if exists orders_status_chk;
alter table hedonia.orders
  add constraint orders_status_chk
  check (status in ('received', 'preparing', 'ready', 'delivered', 'cancelled'));

alter table hedonia.orders
  add column if not exists ref text,
  add column if not exists status_history jsonb not null default '[]'::jsonb,
  add column if not exists updated_at timestamptz not null default now();

create sequence if not exists hedonia.order_ref_seq;

with x as (
  select id, created_at, row_number() over (order by created_at) as n
  from hedonia.orders
  where ref is null
)
update hedonia.orders o
set ref = 'H' || to_char(x.created_at at time zone 'Africa/Casablanca', 'YYMM') || '-' || lpad(x.n::text, 3, '0')
from x
where o.id = x.id;

update hedonia.orders
set status_history = jsonb_build_array(jsonb_build_object('status', status, 'at', created_at))
where status_history = '[]'::jsonb;

select setval(
  'hedonia.order_ref_seq',
  greatest((select count(*) from hedonia.orders), 1),
  (select count(*) from hedonia.orders) > 0
);

create unique index if not exists orders_ref_key on hedonia.orders (ref);

create or replace function hedonia._order_before_insert()
returns trigger
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $$
begin
  if new.ref is null then
    new.ref := 'H' || to_char(now() at time zone 'Africa/Casablanca', 'YYMM') || '-'
      || lpad(nextval('hedonia.order_ref_seq')::text, 3, '0');
  end if;
  if new.status_history is null or new.status_history = '[]'::jsonb then
    new.status_history := jsonb_build_array(jsonb_build_object('status', new.status, 'at', now()));
  end if;
  return new;
end;
$$;

drop trigger if exists orders_before_insert on hedonia.orders;
create trigger orders_before_insert
  before insert on hedonia.orders
  for each row execute function hedonia._order_before_insert();

-- Payload sans donnée personnelle : les clients rechargent via RPC.
create or replace function hedonia._order_broadcast()
returns trigger
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $$
begin
  begin
    perform realtime.send(
      jsonb_build_object('kind', lower(tg_op), 'status', new.status),
      'order', 'hedonia-staff', false
    );
    perform realtime.send(
      jsonb_build_object('status', new.status),
      'status', 'hedonia-order-' || new.id::text, false
    );
  exception when others then
    null;
  end;
  return new;
end;
$$;

drop trigger if exists orders_broadcast on hedonia.orders;
create trigger orders_broadcast
  after insert or update on hedonia.orders
  for each row execute function hedonia._order_broadcast();

create or replace function hedonia._order_json(o hedonia.orders)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'id', o.id,
    'ref', o.ref,
    'status', o.status,
    'status_history', o.status_history,
    'fulfillment', o.fulfillment,
    'payment', o.payment_method,
    'total_mad', o.total_mad,
    'subtotal_mad', o.subtotal_mad,
    'delivery_fee_mad', o.delivery_fee_mad,
    'fee_pending', o.fee_pending,
    'created_at', o.created_at,
    'lines', coalesce((
      select jsonb_agg(jsonb_build_object(
        'label', l->>'label',
        'quantity', (l->>'quantity')::int,
        'removed', coalesce((l->>'removed')::boolean, false)
      ) order by i)
      from jsonb_array_elements(o.lines) with ordinality as t(l, i)
    ), '[]'::jsonb)
  );
$$;

-- Suivi client : l'uuid de la commande fait office de clé.
create or replace function hedonia.order_track(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $$
declare
  o hedonia.orders;
begin
  select * into o from hedonia.orders where id = (payload->>'id')::uuid;
  if not found then
    raise exception 'order_not_found';
  end if;
  return hedonia._order_json(o);
exception
  when invalid_text_representation then
    raise exception 'order_not_found';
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
    select jsonb_agg(hedonia._order_json(o) || jsonb_build_object(
      'name', o.contact_name,
      'company', o.company_name,
      'phone', o.phone,
      'address', nullif(concat_ws(', ', nullif(o.address_line, ''), nullif(o.city, '')), ''),
      'place_label', o.place_label,
      'staff_lines', o.lines,
      'card_message', o.card_message,
      'is_gift', o.is_gift,
      'recipient_name', o.recipient_name,
      'recipient_phone', o.recipient_phone,
      'hide_prices', o.hide_prices,
      'want_invoice', o.want_invoice,
      'client_ice', o.client_ice,
      'purchase_order_path', o.purchase_order_path,
      'paid_at', o.paid_at,
      'has_card', c.id is not null,
      'stamped', s.id is not null
    ) order by o.created_at desc)
    from (
      select * from hedonia.orders
      where status not in ('delivered', 'cancelled') or updated_at > now() - interval '14 days'
      order by created_at desc
      limit 200
    ) o
    left join hedonia.loyalty_cards c on c.phone_norm = hedonia._phone_ma(o.phone)
    left join hedonia.loyalty_stamps s on s.order_id = o.id
  ), '[]'::jsonb);
end;
$$;

create or replace function hedonia.staff_set_status(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $$
declare
  v_staff uuid := hedonia._staff(payload->>'token');
  v_status text := payload->>'status';
  o hedonia.orders;
begin
  if v_status not in ('received', 'preparing', 'ready', 'delivered', 'cancelled') then
    raise exception 'status_invalid';
  end if;
  update hedonia.orders
  set status = v_status,
      updated_at = now(),
      status_history = status_history || jsonb_build_array(
        jsonb_build_object('status', v_status, 'at', now(), 'by', (select split_part(email, '@', 1) from hedonia.partner_accounts where id = v_staff))
      )
  where id = (payload->>'order_id')::uuid and status <> v_status
  returning * into o;
  if not found then
    select * into o from hedonia.orders where id = (payload->>'order_id')::uuid;
    if not found then
      raise exception 'order_not_found';
    end if;
  end if;
  return hedonia._order_json(o);
end;
$$;

create or replace function hedonia.staff_edit_line(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $$
declare
  v_staff uuid := hedonia._staff(payload->>'token');
  v_idx int := (payload->>'index')::int;
  o hedonia.orders;
  v_line jsonb;
  v_lines jsonb;
  v_sub numeric(12,2);
begin
  select * into o from hedonia.orders where id = (payload->>'order_id')::uuid for update;
  if not found then
    raise exception 'order_not_found';
  end if;
  if o.status in ('delivered', 'cancelled') then
    raise exception 'order_locked';
  end if;
  v_line := o.lines -> v_idx;
  if v_line is null then
    raise exception 'line_not_found';
  end if;
  if payload ? 'quantity' then
    v_line := jsonb_set(v_line, '{quantity}', to_jsonb(greatest(1, least(999, (payload->>'quantity')::int))));
  end if;
  if payload ? 'removed' then
    v_line := jsonb_set(v_line, '{removed}', to_jsonb(coalesce((payload->>'removed')::boolean, false)));
  end if;
  v_lines := jsonb_set(o.lines, array[v_idx::text], v_line);

  select coalesce(sum((l->>'quantity')::numeric * (l->>'unit_price_mad')::numeric), 0)::numeric(12,2)
  into v_sub
  from jsonb_array_elements(v_lines) l
  where not coalesce((l->>'removed')::boolean, false);

  update hedonia.orders
  set lines = v_lines,
      subtotal_mad = v_sub,
      total_mad = v_sub + coalesce(delivery_fee_mad, 0),
      updated_at = now()
  where id = o.id
  returning * into o;
  return hedonia._order_json(o) || jsonb_build_object('staff_lines', o.lines);
end;
$$;

revoke all on function hedonia.order_track(jsonb) from public;
revoke all on function hedonia.staff_set_status(jsonb) from public;
revoke all on function hedonia.staff_edit_line(jsonb) from public;
grant execute on function hedonia.order_track(jsonb) to anon, authenticated, service_role;
grant execute on function hedonia.staff_orders(jsonb) to anon, authenticated, service_role;
grant execute on function hedonia.staff_set_status(jsonb) to anon, authenticated, service_role;
grant execute on function hedonia.staff_edit_line(jsonb) to anon, authenticated, service_role;

create or replace function hedonia.staff_check(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $$
declare
  v_staff uuid := hedonia._staff(payload->>'token');
begin
  return (
    select jsonb_build_object('ok', true, 'id', a.id, 'who', split_part(a.email, '@', 1))
    from hedonia.partner_accounts a
    where a.id = v_staff
  );
end;
$$;
