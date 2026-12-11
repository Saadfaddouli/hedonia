-- Activation : signale une carte déjà ouverte ; le nom existant n'est jamais écrasé.

create or replace function hedonia.loyalty_activate(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'hedonia', 'public'
as $$
declare
  v_phone text := hedonia._phone_ma(payload->>'phone');
  v_name text := nullif(left(trim(coalesce(payload->>'name', '')), 120), '');
  v_locale text := coalesce(nullif(trim(payload->>'locale'), ''), 'fr');
  v_card uuid;
  v_existed boolean;
begin
  if coalesce((select otp_required from hedonia.loyalty_settings), false) then
    raise exception 'otp_required';
  end if;
  if v_phone is null or length(v_phone) < 10 or length(v_phone) > 16 then
    raise exception 'invalid_phone';
  end if;
  if v_locale not in ('fr', 'en', 'es') then
    v_locale := 'fr';
  end if;

  select id into v_card from hedonia.loyalty_cards where phone_norm = v_phone;
  v_existed := v_card is not null;

  if v_existed then
    update hedonia.loyalty_cards
    set contact_name = coalesce(contact_name, v_name)
    where id = v_card;
  else
    v_card := hedonia._loyalty_open(v_phone, v_name, v_locale, false);
  end if;

  return jsonb_build_object(
      'token', (select token from hedonia.loyalty_cards where id = v_card),
      'existed', v_existed
    )
    || hedonia._loyalty_view(v_card);
end;
$$;
