-- Fix: PostgREST DELETE/UPSERT need SELECT visibility under RLS.
-- + RPC sync atomique pour éviter 23505 cart_lines_session_id_client_line_id_key.

drop policy if exists hedonia_cart_lines_select on hedonia.cart_lines;
create policy hedonia_cart_lines_select on hedonia.cart_lines
  for select to anon, authenticated
  using (true);

drop policy if exists hedonia_cart_sessions_select on hedonia.cart_sessions;
create policy hedonia_cart_sessions_select on hedonia.cart_sessions
  for select to anon, authenticated
  using (true);

create or replace function hedonia.sync_cart_lines(
  p_session_id uuid,
  p_lines jsonb
) returns void
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $fn$
declare
  el jsonb;
  seen text[] := array[]::text[];
  cid text;
begin
  if p_session_id is null then
    raise exception 'session invalide';
  end if;

  insert into hedonia.cart_sessions (id, updated_at)
  values (p_session_id, now())
  on conflict (id) do update
    set updated_at = excluded.updated_at;

  delete from hedonia.cart_lines where session_id = p_session_id;

  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    return;
  end if;

  for el in select value from jsonb_array_elements(p_lines)
  loop
    cid := nullif(btrim(coalesce(el->>'client_line_id', '')), '');
    if cid is null then
      continue;
    end if;
    if cid = any(seen) then
      continue;
    end if;
    seen := array_append(seen, cid);

    insert into hedonia.cart_lines (
      session_id,
      client_line_id,
      product_id,
      price_level_id,
      quantity,
      unit_price_mad,
      label,
      package_label,
      metadata,
      updated_at
    ) values (
      p_session_id,
      cid,
      coalesce(nullif(btrim(el->>'product_id'), ''), 'unknown'),
      nullif(el->>'price_level_id', '')::bigint,
      greatest(1, least(99, coalesce((el->>'quantity')::int, 1))),
      coalesce((el->>'unit_price_mad')::numeric, 0),
      coalesce(nullif(btrim(el->>'label'), ''), 'Article'),
      coalesce(nullif(btrim(el->>'package_label'), ''), ''),
      coalesce(el->'metadata', '{}'::jsonb),
      now()
    );
  end loop;
end;
$fn$;

revoke all on function hedonia.sync_cart_lines(uuid, jsonb) from public;
grant execute on function hedonia.sync_cart_lines(uuid, jsonb) to anon, authenticated, service_role;
