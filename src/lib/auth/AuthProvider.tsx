import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import {
  GOOGLE_OAUTH_QUERY_PARAMS,
  GOOGLE_OAUTH_SCOPES,
  resolveAuthCallbackOrigin,
  sanitizeOAuthNextPath,
} from './oauth';

type AuthApi = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, name?: string) => Promise<{ error: Error | null }>;
  signInWithGoogle: (options?: { redirectTo?: string }) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthApi | undefined>(undefined);

/** SDK Supabase (~230 Ko) hors bundle initial : chargé après le premier rendu. */
const client = () => import('../supabase').then((m) => m.supabase);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    let unsubscribe: (() => void) | undefined;
    const idle = (fn: () => void) =>
      typeof window.requestIdleCallback === 'function'
        ? window.requestIdleCallback(fn, { timeout: 2500 })
        : setTimeout(fn, 1200);
    idle(() => void client().then((supabase) => {
      if (!alive) return;
      if (!supabase) {
        setLoading(false);
        return;
      }
      void supabase.auth.getSession().then(({ data }) => {
        if (!alive) return;
        setSession(data.session);
        setUser(data.session?.user ?? null);
        setLoading(false);
      });
      const { data } = supabase.auth.onAuthStateChange((_event, next) => {
        setSession(next);
        setUser(next?.user ?? null);
      });
      unsubscribe = () => data.subscription.unsubscribe();
    }));
    return () => {
      alive = false;
      unsubscribe?.();
    };
  }, []);

  const api = useMemo<AuthApi>(
    () => ({
      user,
      session,
      loading,
      signIn: async (email, password) => {
        const supabase = await client();
        if (!supabase) return { error: new Error('Connexion absente') };
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        return { error: error ?? null };
      },
      signUp: async (email, password, name) => {
        const supabase = await client();
        if (!supabase) return { error: new Error('Connexion absente') };
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: name ? { data: { full_name: name } } : undefined,
        });
        return { error: error ?? null };
      },
      signInWithGoogle: async (opts) => {
        const supabase = await client();
        if (!supabase) return { error: new Error('Connexion absente') };
        const nextPath = opts?.redirectTo ? sanitizeOAuthNextPath(opts.redirectTo) : '/commande';
        const next = `?next=${encodeURIComponent(nextPath)}`;
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: `${resolveAuthCallbackOrigin()}/auth/callback${next}`,
            scopes: GOOGLE_OAUTH_SCOPES,
            queryParams: { ...GOOGLE_OAUTH_QUERY_PARAMS },
          },
        });
        return { error: error ?? null };
      },
      signOut: async () => {
        const supabase = await client();
        if (!supabase) return;
        await supabase.auth.signOut();
      },
    }),
    [user, session, loading],
  );

  return <AuthContext.Provider value={api}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthApi {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    return {
      user: null,
      session: null,
      loading: false,
      signIn: async () => ({ error: new Error('AuthProvider manquant') }),
      signUp: async () => ({ error: new Error('AuthProvider manquant') }),
      signInWithGoogle: async () => ({ error: new Error('AuthProvider manquant') }),
      signOut: async () => {},
    };
  }
  return ctx;
}
