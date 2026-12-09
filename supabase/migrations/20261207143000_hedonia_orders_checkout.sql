-- Miroir de la migration MCP hedonia_orders_checkout.
-- Table orders : écriture uniquement via hedonia.submit_order (security definer).
-- anon ne lit pas les commandes (nom, téléphone, adresse).

alter table hedonia.cart_sessions
  add column if not exists status text not null default 'open',
  add column if not exists submitted_at timestamptz;

alter table hedonia.cart_sessions
  drop constraint if exists cart_sessions_status_chk;

alter table hedonia.cart_sessions
  add constraint cart_sessions_status_chk check (status in ('open', 'submitted'));

create table if not exists hedonia.orders (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references hedonia.cart_sessions (id) on delete restrict,
  fulfillment text not null,
  party text not null,
  contact_name text not null,
  company_name text,
  phone text not null,
  place_mode text not null,
  address_line text,
  city text,
  lat double precision,
  lng double precision,
  place_label text,
  subtotal_mad numeric(12,2) not null,
  delivery_fee_mad numeric(12,2) not null default 0,
  fee_pending boolean not null default false,
  total_mad numeric(12,2) not null,
  lines jsonb not null,
  status text not null default 'received',
  created_at timestamptz not null default now(),
  constraint orders_fulfillment_chk check (fulfillment in ('courier', 'pickup', 'parcel')),
  constraint orders_party_chk check (party in ('person', 'company')),
  constraint orders_place_chk check (place_mode in ('address', 'geo', 'shop')),
  constraint orders_status_chk check (status in ('received'))
);

create index if not exists orders_session_created_idx
  on hedonia.orders (session_id, created_at desc);

alter table hedonia.orders enable row level security;

revoke all on table hedonia.orders from public, anon, authenticated;
grant all on table hedonia.orders to service_role;
