import { SITE } from '../entity';

/** Canon prod : apex hedonia.ma */
export function resolveAuthCallbackOrigin(origin = window.location.origin): string {
  if (origin === 'https://www.hedonia.ma' || origin === SITE) return SITE;
  return origin;
}

export function sanitizeOAuthNextPath(path: string): string {
  const trimmed = path.trim();
  if (!trimmed.startsWith('/')) return '/commande';
  return trimmed.split('#')[0] || '/commande';
}

export const GOOGLE_OAUTH_QUERY_PARAMS = {
  prompt: 'select_account',
  access_type: 'online',
} as const;

export const GOOGLE_OAUTH_SCOPES = 'openid email profile';
