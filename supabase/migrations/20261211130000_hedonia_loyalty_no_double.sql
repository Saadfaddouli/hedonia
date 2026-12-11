-- Tampon ×2 non validé : un achat = un tampon.
do $$
declare
  def text := pg_get_functiondef('hedonia._loyalty_award(uuid,numeric,uuid,text,uuid,timestamptz)'::regprocedure);
  patched text;
begin
  patched := replace(def, 'v_n := case when p_at <= c_double_until then 2 else 1 end;', 'v_n := 1;');
  if patched = def then
    raise exception '_loyalty_award: ligne double introuvable';
  end if;
  execute patched;
end $$;
