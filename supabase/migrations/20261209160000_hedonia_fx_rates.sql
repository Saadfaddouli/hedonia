-- Taux simples : 1 unité de devise = mad_per_unit MAD (affichage catalogue).
create table if not exists hedonia.fx_rates (
  code text primary key check (code in ('MAD', 'EUR', 'USD')),
  mad_per_unit numeric(12, 6) not null check (mad_per_unit > 0),
  updated_at timestamptz not null default now()
);

comment on table hedonia.fx_rates is 'Index de change pour affichage panier/catalogue. Les prix source restent en MAD.';
comment on column hedonia.fx_rates.mad_per_unit is 'Combien de MAD pour 1 unité de cette devise.';

insert into hedonia.fx_rates (code, mad_per_unit) values
  ('MAD', 1),
  ('EUR', 10.850000),
  ('USD', 10.000000)
on conflict (code) do update
  set mad_per_unit = excluded.mad_per_unit,
      updated_at = now();

alter table hedonia.fx_rates enable row level security;

drop policy if exists hedonia_fx_rates_select on hedonia.fx_rates;
create policy hedonia_fx_rates_select on hedonia.fx_rates
  for select to anon, authenticated
  using (true);

grant select on hedonia.fx_rates to anon, authenticated;
