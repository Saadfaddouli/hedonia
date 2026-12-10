import { supabase } from './supabase';
import type { Lang } from '../i18n/locale';

const KEY = 'hedonia.partner';

type Stored = { token: string; company: string | null; expires_at: string };

function read(): Stored | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Stored;
    if (!s.token || new Date(s.expires_at).getTime() < Date.now()) {
      localStorage.removeItem(KEY);
      return null;
    }
    return s;
  } catch {
    return null;
  }
}

export async function partnerLogin(email: string, password: string): Promise<Stored> {
  if (!supabase) throw new Error('offline');
  const { data, error } = await supabase.rpc('partner_login', {
    payload: { email: email.trim(), password },
  });
  if (error) throw new Error(error.message.includes('invalid_credentials') ? 'invalid_credentials' : 'offline');
  const s = data as Stored;
  localStorage.setItem(KEY, JSON.stringify(s));
  return s;
}

export async function partnerSessionValid(): Promise<boolean> {
  const s = read();
  if (!s || !supabase) return false;
  const { data, error } = await supabase.rpc('partner_session_check', { p_token: s.token });
  if (error || data !== true) {
    localStorage.removeItem(KEY);
    return false;
  }
  return true;
}

export async function submitPartnerRequest(input: {
  company: string;
  contact_name: string;
  position: string;
  phone: string;
  ice: string;
  lang: Lang;
  source?: string;
}): Promise<void> {
  if (!supabase) throw new Error('offline');
  const { error } = await supabase.rpc('submit_partner_request', {
    payload: { ...input, locale: input.lang },
  });
  if (error) {
    const code = error.message.match(/invalid_[a-z]+/)?.[0];
    throw new Error(code || 'offline');
  }
}
