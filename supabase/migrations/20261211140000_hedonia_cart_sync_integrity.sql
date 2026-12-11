-- Lignes service (hors catalogue) + sync panier tolérante aux références périmées.

insert into hedonia.products (id, name, collection, ref, has_sku, sort_order, active)
values ('PERSO-SETUP', 'Création & BAT', 'Service', 'PERSO-SETUP', false, 9999, false)
on conflict (id) do update
  set name = excluded.name,
      collection = excluded.collection,
      active = false;

drop function if exists hedonia.sync_cart_lines(uuid, jsonb);

create function hedonia.sync_cart_lines(
  p_session_id uuid,
  p_lines jsonb
) returns jsonb
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $fn$
declare
  el jsonb;
  seen text[] := array[]::text[];
  skipped text[] := array[]::text[];
  cid text;
  pid text;
  lvl bigint;
begin
  if p_session_id is null then
    raise exception 'session invalide';
  end if;

  insert into hedonia.cart_sessions (id, updated_at)
  values (p_session_id, now())
  on conflict (id) do update
    set updated_at = excluded.updated_at;

  delete from hedonia.cart_lines where session_id = p_session_id;

  if p_lines is null or jsonb_typeof(p_lines) <> 'array' then
    return jsonb_build_object('skipped', '[]'::jsonb);
  end if;

  for el in select value from jsonb_array_elements(p_lines)
  loop
    cid := nullif(btrim(coalesce(el->>'client_line_id', '')), '');
    continue when cid is null or cid = any(seen);
    seen := array_append(seen, cid);

    pid := nullif(btrim(coalesce(el->>'product_id', '')), '');
    if pid is null or not exists (select 1 from hedonia.products p where p.id = pid) then
      skipped := array_append(skipped, cid);
      continue;
    end if;

    begin
      lvl := nullif(el->>'price_level_id', '')::bigint;
    exception when others then
      lvl := null;
    end;
    if lvl is not null and not exists (
      select 1 from hedonia.price_levels pl where pl.id = lvl and pl.product_id = pid
    ) then
      lvl := null;
    end if;

    insert into hedonia.cart_lines (
      session_id, client_line_id, product_id, price_level_id, quantity,
      unit_price_mad, label, package_label, metadata, updated_at
    ) values (
      p_session_id,
      cid,
      pid,
      lvl,
      greatest(1, least(99, coalesce((el->>'quantity')::int, 1))),
      greatest(0, coalesce((el->>'unit_price_mad')::numeric, 0)),
      coalesce(nullif(btrim(el->>'label'), ''), 'Article'),
      coalesce(nullif(btrim(el->>'package_label'), ''), ''),
      coalesce(el->'metadata', '{}'::jsonb),
      now()
    );
  end loop;

  return jsonb_build_object('skipped', to_jsonb(skipped));
end;
$fn$;

revoke all on function hedonia.sync_cart_lines(uuid, jsonb) from public;
grant execute on function hedonia.sync_cart_lines(uuid, jsonb) to anon, authenticated, service_role;
