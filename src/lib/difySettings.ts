const DIFY_ANON_USER_PREFIX = 'andrenna_dify_anon_user_v1';

/**
 * Generates or retrieves a persistent anonymous local identifier for Dify `user` parameter,
 * isolated per local/Clerk profile when accountId is provided.
 */
export function getOrCreateDifyUserId(accountId?: string): string {
  if (typeof window === 'undefined') return 'andrenna-anon-ssr';
  const storageKey = accountId
    ? `${DIFY_ANON_USER_PREFIX}_${accountId}`
    : DIFY_ANON_USER_PREFIX;
  try {
    const existing = (window.localStorage.getItem(storageKey) || '').trim();
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `andrenna-${crypto.randomUUID()}`
        : `andrenna-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(storageKey, generated);
    return generated;
  } catch {
    return `andrenna-${Math.random().toString(36).slice(2, 10)}`;
  }
}
