-- Miroir MCP: hedonia_catalogue_media_seo_2026
-- Collections + product_media + bucket public hedonia-media (SEO 2026).

create table if not exists hedonia.collections (
  id text primary key,
  name text not null,
  name_en text,
  nav text,
  nav_en text,
  body text,
  body_en text,
  sort_order integer not null default 0,
  og_image_url text,
  seo_title text,
  seo_title_en text,
  seo_description text,
  seo_description_en text,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists hedonia.product_media (
  id bigserial primary key,
  product_id text references hedonia.products (id) on delete cascade,
  role text not null,
  format text not null,
  storage_path text not null,
  public_url text not null,
  width integer,
  height integer,
  bytes bigint,
  alt text,
  alt_en text,
  content_type text,
  created_at timestamptz not null default now(),
  constraint product_media_role_chk check (role in ('primary', 'gallery', 'og', 'variant')),
  constraint product_media_format_chk check (format in ('png', 'jpg', 'jpeg', 'webp', 'avif')),
  constraint product_media_path_uq unique (storage_path)
);

create index if not exists product_media_product_idx
  on hedonia.product_media (product_id, role, format);

alter table hedonia.products
  add column if not exists seo_slug text,
  add column if not exists og_image_url text,
  add column if not exists image_png text,
  add column if not exists image_jpg text,
  add column if not exists image_webp text,
  add column if not exists image_avif text,
  add column if not exists image_variants jsonb not null default '{}'::jsonb;

create index if not exists products_collection_active_idx
  on hedonia.products (collection_id, active, sort_order);

create index if not exists products_seo_slug_idx
  on hedonia.products (seo_slug);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'hedonia-media',
  'hedonia-media',
  true,
  52428800,
  array['image/png', 'image/jpeg', 'image/webp', 'image/avif']::text[]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

alter table hedonia.products enable row level security;
alter table hedonia.price_levels enable row level security;
alter table hedonia.collections enable row level security;
alter table hedonia.product_media enable row level security;

drop policy if exists hedonia_products_public_read on hedonia.products;
create policy hedonia_products_public_read
  on hedonia.products for select
  to anon, authenticated
  using (active = true);

drop policy if exists hedonia_price_levels_public_read on hedonia.price_levels;
create policy hedonia_price_levels_public_read
  on hedonia.price_levels for select
  to anon, authenticated
  using (
    exists (
      select 1 from hedonia.products p
      where p.id = product_id and p.active = true
    )
  );

drop policy if exists hedonia_collections_public_read on hedonia.collections;
create policy hedonia_collections_public_read
  on hedonia.collections for select
  to anon, authenticated
  using (active = true);

drop policy if exists hedonia_product_media_public_read on hedonia.product_media;
create policy hedonia_product_media_public_read
  on hedonia.product_media for select
  to anon, authenticated
  using (true);

drop policy if exists hedonia_media_public_read on storage.objects;
create policy hedonia_media_public_read
  on storage.objects for select
  to public
  using (bucket_id = 'hedonia-media');

drop policy if exists hedonia_media_service_write on storage.objects;
create policy hedonia_media_service_write
  on storage.objects for insert
  to authenticated, service_role
  with check (bucket_id = 'hedonia-media');

drop policy if exists hedonia_media_service_update on storage.objects;
create policy hedonia_media_service_update
  on storage.objects for update
  to authenticated, service_role
  using (bucket_id = 'hedonia-media')
  with check (bucket_id = 'hedonia-media');

drop policy if exists hedonia_media_service_delete on storage.objects;
create policy hedonia_media_service_delete
  on storage.objects for delete
  to authenticated, service_role
  using (bucket_id = 'hedonia-media');

grant usage on schema hedonia to anon, authenticated, service_role;
grant select on hedonia.products to anon, authenticated, service_role;
grant select on hedonia.price_levels to anon, authenticated, service_role;
grant select on hedonia.collections to anon, authenticated, service_role;
grant select on hedonia.product_media to anon, authenticated, service_role;
grant all on hedonia.products to service_role;
grant all on hedonia.price_levels to service_role;
grant all on hedonia.collections to service_role;
grant all on hedonia.product_media to service_role;
grant usage, select on sequence hedonia.product_media_id_seq to service_role;
