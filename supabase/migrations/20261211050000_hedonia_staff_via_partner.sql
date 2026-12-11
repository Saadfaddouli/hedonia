-- Équipe = comptes partenaires marqués is_staff (même accès que le Studio 3D).

alter table hedonia.partner_accounts add column if not exists is_staff boolean not null default false;
update hedonia.partner_accounts set is_staff = true where company = 'Hédonia';

update hedonia.loyalty_stamps set staff_id = null;
update hedonia.loyalty_rewards set redeemed_by = null;

alter table hedonia.loyalty_stamps drop constraint if exists loyalty_stamps_staff_id_fkey;
alter table hedonia.loyalty_rewards drop constraint if exists loyalty_rewards_redeemed_by_fkey;
alter table hedonia.loyalty_stamps
  add constraint loyalty_stamps_staff_id_fkey foreign key (staff_id)
  references hedonia.partner_accounts (id) on delete set null;
alter table hedonia.loyalty_rewards
  add constraint loyalty_rewards_redeemed_by_fkey foreign key (redeemed_by)
  references hedonia.partner_accounts (id) on delete set null;

drop function if exists hedonia.staff_login(jsonb);
drop table if exists hedonia.staff_sessions;
drop table if exists hedonia.staff_accounts;

create or replace function hedonia._staff(p_token text)
returns uuid
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $$
declare
  v_id uuid;
begin
  select a.id into v_id
  from hedonia.partner_sessions s
  join hedonia.partner_accounts a on a.id = s.account_id and a.active and a.is_staff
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

create or replace function hedonia.staff_check(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $$
declare
  v_staff uuid := hedonia._staff(payload->>'token');
begin
  return jsonb_build_object('ok', true);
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
      'name', o.contact_name,
      'company', o.company_name,
      'phone', o.phone,
      'total_mad', o.total_mad,
      'delivery_fee_mad', o.delivery_fee_mad,
      'fee_pending', o.fee_pending,
      'payment', o.payment_method,
      'fulfillment', o.fulfillment,
      'address', nullif(concat_ws(', ', nullif(o.address_line, ''), nullif(o.city, '')), ''),
      'place_label', o.place_label,
      'lines', o.lines,
      'card_message', o.card_message,
      'is_gift', o.is_gift,
      'recipient_name', o.recipient_name,
      'recipient_phone', o.recipient_phone,
      'hide_prices', o.hide_prices,
      'want_invoice', o.want_invoice,
      'client_ice', o.client_ice,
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

revoke all on function hedonia.staff_check(jsonb) from public;
grant execute on function hedonia.staff_check(jsonb) to anon, authenticated, service_role;
