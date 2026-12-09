const DIFY_ANON_USER_STORAGE = 'andrenna_dify_anon_user_v1';

/**
 * Generates or retrieves a persistent anonymous local identifier for Dify `user` parameter.
 */
export function getOrCreateDifyUserId(): string {
  if (typeof window === 'undefined') return 'andrenna-anon-ssr';
  try {
    const existing = (window.localStorage.getItem(DIFY_ANON_USER_STORAGE) || '').trim();
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `andrenna-${crypto.randomUUID()}`
        : `andrenna-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(DIFY_ANON_USER_STORAGE, generated);
    return generated;
  } catch {
    return `andrenna-${Math.random().toString(36).slice(2, 10)}`;
  }
}
