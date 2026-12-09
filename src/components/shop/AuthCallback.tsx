import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { sanitizeOAuthNextPath } from '../../lib/auth/oauth';

export default function AuthCallback() {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    async function run() {
      if (!supabase) {
        setError('Connexion absente');
        return;
      }
      const params = new URLSearchParams(window.location.search);
      const code = params.get('code');
      const next = sanitizeOAuthNextPath(params.get('next') || '/commande');
      if (!code) {
        setError('Code OAuth manquant');
        return;
      }
      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
      if (!alive) return;
      if (exchangeError) {
        setError(exchangeError.message);
        return;
      }
      window.location.replace(next);
    }
    void run();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <main className="auth-callback">
      <p>{error || 'Connexion…'}</p>
      {error ? (
        <a href="/commande">Retour au panier</a>
      ) : null}
    </main>
  );
}
