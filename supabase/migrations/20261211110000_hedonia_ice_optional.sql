-- ICE société : demandé après la commande, plus bloquant au checkout.
do $$
declare
  def text := pg_get_functiondef('hedonia.submit_order(jsonb)'::regprocedure);
  patched text;
begin
  patched := replace(
    def,
    'if party = ''company'' and (client_ice is null or char_length(client_ice) < 8) then',
    'if party = ''company'' and client_ice is not null and char_length(client_ice) < 8 then'
  );
  if patched = def then
    raise exception 'submit_order: garde ICE introuvable';
  end if;
  execute patched;
end
$$;
