import { supabase } from './supabase';
import type { Lang } from '../i18n/locale';

export type NewsletterReceipt = {
  id: string;
  email: string;
  replay: boolean;
};

export async function subscribeNewsletter(input: {
  email: string;
  lang: Lang;
  source?: string;
  consent: boolean;
}): Promise<NewsletterReceipt> {
  if (!supabase) throw new Error('Connexion absente');
  const email = input.email.trim();
  if (!email || !email.includes('@')) throw new Error('invalid_email');
  if (!input.consent) throw new Error('consent_required');

  const { data, error } = await supabase.rpc('subscribe_newsletter', {
    payload: {
      email,
      locale: input.lang,
      source: input.source || 'maison',
      consent: true,
    },
  });

  if (error) throw new Error(error.message);
  if (!data || typeof data !== 'object') throw new Error('Réponse vide');
  return data as NewsletterReceipt;
}
