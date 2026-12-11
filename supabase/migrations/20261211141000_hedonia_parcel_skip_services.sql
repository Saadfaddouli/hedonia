-- Les lignes service (Création & BAT…) n'ont pas de poids colis.

create or replace function hedonia.quote_parcel(items jsonb)
returns jsonb
language plpgsql
stable security definer
set search_path to 'hedonia', 'public'
as $function$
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
    continue when exists (select 1 from hedonia.products p where p.id = pid and p.collection = 'Service');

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

    contents := null;
    kind := null;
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
$function$;
