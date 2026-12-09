-- Newsletter maison : écriture via hedonia.subscribe_newsletter (security definer).
-- Resend (welcome / digests) = étape 2.

create table if not exists hedonia.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  email_norm text generated always as (lower(trim(email))) stored,
  locale text not null default 'fr',
  source text not null default 'maison',
  consent boolean not null default false,
  consent_at timestamptz,
  created_at timestamptz not null default now(),
  constraint newsletter_email_chk check (position('@' in email) > 1),
  constraint newsletter_consent_chk check (consent = true),
  constraint newsletter_locale_chk check (locale in ('fr', 'en')),
  constraint newsletter_email_norm_uid unique (email_norm)
);

create index if not exists newsletter_subscribers_created_idx
  on hedonia.newsletter_subscribers (created_at desc);

alter table hedonia.newsletter_subscribers enable row level security;

revoke all on table hedonia.newsletter_subscribers from public, anon, authenticated;
grant all on table hedonia.newsletter_subscribers to service_role;

create or replace function hedonia.subscribe_newsletter(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = hedonia, public
as $$
declare
  v_email text := lower(trim(coalesce(payload->>'email', '')));
  v_locale text := coalesce(nullif(trim(payload->>'locale'), ''), 'fr');
  v_source text := coalesce(nullif(trim(payload->>'source'), ''), 'maison');
  v_consent boolean := coalesce((payload->>'consent')::boolean, false);
  v_id uuid;
  v_replay boolean := false;
begin
  if v_email is null or position('@' in v_email) < 2 or length(v_email) > 254 then
    raise exception 'invalid_email';
  end if;
  if v_locale not in ('fr', 'en') then
    v_locale := 'fr';
  end if;
  if not v_consent then
    raise exception 'consent_required';
  end if;

  select id into v_id
  from hedonia.newsletter_subscribers
  where email_norm = v_email;

  if v_id is not null then
    update hedonia.newsletter_subscribers
    set consent = true,
        consent_at = now(),
        locale = v_locale,
        source = left(v_source, 64)
    where id = v_id;
    v_replay := true;
  else
    insert into hedonia.newsletter_subscribers (email, locale, source, consent, consent_at)
    values (v_email, v_locale, left(v_source, 64), true, now())
    returning id into v_id;
  end if;

  return jsonb_build_object(
    'id', v_id,
    'email', v_email,
    'replay', v_replay
  );
end;
$$;

revoke all on function hedonia.subscribe_newsletter(jsonb) from public;
grant execute on function hedonia.subscribe_newsletter(jsonb) to anon, authenticated, service_role;
