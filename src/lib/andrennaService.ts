import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  ExtendedProfileMeta,
  Intent,
  IntentMatch,
  LegalConsentRecord,
  MatchCandidate,
  Profile,
  SessionMessage,
  Signal,
} from '../types/andrenna';
import {
  CURRENT_PRIVACY_VERSION,
  CURRENT_TERMS_VERSION,
} from '../data/legalDocuments';

const LOCAL_STORE_KEY = 'andrenna_local_store_v1';
const LOCAL_SESSION_KEY = 'andrenna_local_auth_v1';
const EXTENDED_META_KEY = 'andrenna_profile_meta_v1';
const CONSENT_AUDIT_KEY = 'andrenna_consent_audit_v1';
const PENDING_CLERK_SIGNUP_KEY = 'andrenna_pending_clerk_signup_v1';
const BROADCAST_CHANNEL_NAME = 'andrenna_realtime_channel';

export interface PublicAppConfig {
  supabaseUrl: string;
  supabasePublishableKey: string;
  clerkPublishableKey: string;
}

export interface ClerkUserLike {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  imageUrl?: string;
  primaryEmailAddress?: { emailAddress?: string } | null;
  unsafeMetadata?: Record<string, unknown>;
  update?: (params: {
    firstName?: string;
    lastName?: string;
    unsafeMetadata?: Record<string, unknown>;
  }) => Promise<unknown>;
}

export interface PendingClerkSignupPayload {
  email: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  gender: string;
  avatarUrl: string;
  coverUrl: string;
  coverPosition: string;
  consentAccepted: boolean;
  termsVersion: string;
  privacyVersion: string;
  acceptedAt: string;
}

interface LocalUserAccount {
  id: string;
  email: string;
  password: string;
}

interface LocalStore {
  accounts: LocalUserAccount[];
  profiles: Profile[];
  signals: Signal[];
  intents: Intent[];
  intent_matches: IntentMatch[];
  session_messages: SessionMessage[];
}

function emptyStore(): LocalStore {
  return {
    accounts: [],
    profiles: [],
    signals: [],
    intents: [],
    intent_matches: [],
    session_messages: [],
  };
}

function loadLocalStore(): LocalStore {
  try {
    const raw = localStorage.getItem(LOCAL_STORE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Partial<LocalStore>;
    return {
      accounts: parsed.accounts ?? [],
      profiles: parsed.profiles ?? [],
      signals: parsed.signals ?? [],
      intents: parsed.intents ?? [],
      intent_matches: parsed.intent_matches ?? [],
      session_messages: parsed.session_messages ?? [],
    };
  } catch {
    return emptyStore();
  }
}

function saveLocalStore(store: LocalStore): void {
  localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(store));
}

function loadMetaMap(): Record<string, ExtendedProfileMeta> {
  try {
    const raw = localStorage.getItem(EXTENDED_META_KEY);
    return raw ? (JSON.parse(raw) as Record<string, ExtendedProfileMeta>) : {};
  } catch {
    return {};
  }
}

function saveUserMeta(userId: string, meta: ExtendedProfileMeta): ExtendedProfileMeta {
  const map = loadMetaMap();
  const merged = { ...(map[userId] || {}), ...meta };
  map[userId] = merged;
  localStorage.setItem(EXTENDED_META_KEY, JSON.stringify(map));
  return merged;
}

export interface ConsentAuditEntry extends LegalConsentRecord {
  user_id: string;
  email?: string;
}

function appendConsentAudit(entry: ConsentAuditEntry): void {
  try {
    const raw = localStorage.getItem(CONSENT_AUDIT_KEY);
    const list: ConsentAuditEntry[] = raw ? (JSON.parse(raw) as ConsentAuditEntry[]) : [];
    list.push(entry);
    localStorage.setItem(CONSENT_AUDIT_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage errors
  }
}

export function getConsentAuditLog(userId?: string): ConsentAuditEntry[] {
  try {
    const raw = localStorage.getItem(CONSENT_AUDIT_KEY);
    const list: ConsentAuditEntry[] = raw ? (JSON.parse(raw) as ConsentAuditEntry[]) : [];
    return userId ? list.filter((item) => item.user_id === userId) : list;
  } catch {
    return [];
  }
}

export function savePendingClerkSignup(payload: PendingClerkSignupPayload): void {
  try {
    sessionStorage.setItem(PENDING_CLERK_SIGNUP_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors
  }
}

export function consumePendingClerkSignup(email?: string): PendingClerkSignupPayload | null {
  try {
    const raw = sessionStorage.getItem(PENDING_CLERK_SIGNUP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingClerkSignupPayload;
    if (email && parsed.email && parsed.email.toLowerCase() !== email.toLowerCase()) {
      return null;
    }
    sessionStorage.removeItem(PENDING_CLERK_SIGNUP_KEY);
    return parsed;
  } catch {
    return null;
  }
}

function extractRemoteMeta(authMeta?: Record<string, unknown>): ExtendedProfileMeta {
  if (!authMeta) return {};
  return {
    first_name: authMeta.first_name as string | undefined,
    last_name: authMeta.last_name as string | undefined,
    birth_date: authMeta.birth_date as string | undefined,
    gender: authMeta.gender as string | undefined,
    avatar_url: authMeta.avatar_url as string | undefined,
    cover_url: authMeta.cover_url as string | undefined,
    cover_position: authMeta.cover_position as string | undefined,
    onboarding_completed:
      typeof authMeta.onboarding_completed === 'boolean'
        ? authMeta.onboarding_completed
        : undefined,
    legal_consent: authMeta.legal_consent as LegalConsentRecord | undefined,
    legal_consent_history: authMeta.legal_consent_history as
      | LegalConsentRecord[]
      | undefined,
  };
}

function pickNonEmpty(primary?: string | null, secondary?: string | null, tertiary?: string | null): string {
  if (primary && primary.trim().length > 0) return primary;
  if (secondary && secondary.trim().length > 0) return secondary;
  if (tertiary && tertiary.trim().length > 0) return tertiary;
  return '';
}

function mergeProfileWithMeta(
  profile: Profile,
  authMeta?: Record<string, unknown>
): Profile {
  const localMeta = loadMetaMap()[profile.id] || {};
  const remoteMeta = extractRemoteMeta(authMeta);

  // Supabase DB columns on `profile` are primary source of truth when present,
  // falling back to local cache and Clerk metadata only when DB columns are empty.
  const onboardingDone =
    profile.onboarding_completed === true ||
    localMeta.onboarding_completed === true ||
    remoteMeta.onboarding_completed === true;

  return {
    ...profile,
    first_name: pickNonEmpty(profile.first_name, localMeta.first_name, remoteMeta.first_name),
    last_name: pickNonEmpty(profile.last_name, localMeta.last_name, remoteMeta.last_name),
    birth_date: pickNonEmpty(profile.birth_date, localMeta.birth_date, remoteMeta.birth_date),
    gender: pickNonEmpty(profile.gender, localMeta.gender, remoteMeta.gender) || 'prefer_not_to_say',
    avatar_url: pickNonEmpty(profile.avatar_url, localMeta.avatar_url, remoteMeta.avatar_url),
    cover_url: pickNonEmpty(profile.cover_url, localMeta.cover_url, remoteMeta.cover_url),
    cover_position:
      pickNonEmpty(profile.cover_position, localMeta.cover_position, remoteMeta.cover_position) ||
      'center',
    legal_consent:
      profile.legal_consent ?? localMeta.legal_consent ?? remoteMeta.legal_consent,
    legal_consent_history:
      (profile.legal_consent_history && profile.legal_consent_history.length > 0
        ? profile.legal_consent_history
        : undefined) ??
      localMeta.legal_consent_history ??
      remoteMeta.legal_consent_history,
    onboarding_completed: onboardingDone,
  };
}

export function needsLegalReconsent(profile: Profile): boolean {
  const consent = profile.legal_consent;
  if (!consent) return true;
  return (
    consent.terms_version !== CURRENT_TERMS_VERSION ||
    consent.privacy_version !== CURRENT_PRIVACY_VERSION
  );
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function slugifyVietnameseHandle(firstName: string, lastName: string, seed?: string): string {
  const raw = `${firstName}${lastName}`.trim() || 'banmoi';
  const normalized = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  const base = (normalized || 'banmoi').slice(0, 14);
  const suffix = seed
    ? seed.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toLowerCase()
    : String(Math.floor(100 + Math.random() * 900));
  return `${base}_${suffix}`;
}

export function mapClerkError(err: unknown): string {
  const anyErr = err as {
    code?: string;
    message?: string;
    longMessage?: string;
    errors?: Array<{ code?: string; message?: string; longMessage?: string }>;
  };
  const first = anyErr?.errors?.[0];
  const code = (first?.code || anyErr?.code || '').toLowerCase();
  const rawLong = first?.longMessage || anyErr?.longMessage;
  const rawMsg = first?.message || anyErr?.message;
  const msg = (rawLong || rawMsg || '').toLowerCase();

  if (code === 'form_identifier_exists' || msg.includes('already exists') || msg.includes('is taken')) {
    return 'Email này đã được đăng ký. Bạn thử đăng nhập hoặc dùng email khác nhé.';
  }
  if (code === 'form_identifier_not_found' || msg.includes("couldn't find your account")) {
    return 'Không tìm thấy tài khoản với email này.';
  }
  if (code === 'form_password_incorrect' || msg.includes('password is incorrect')) {
    return 'Mật khẩu chưa đúng. Bạn kiểm tra lại nhé.';
  }
  if (code === 'form_password_pwned') {
    return 'Mật khẩu này từng bị lộ trên internet và không an toàn. Hãy chọn mật khẩu khác mạnh hơn nhé.';
  }
  if (code === 'form_password_length_too_short') {
    return 'Mật khẩu cần tối thiểu 8 ký tự.';
  }
  if (code === 'form_code_incorrect' || msg.includes('incorrect code')) {
    return 'Mã xác nhận chưa đúng. Bạn kiểm tra lại 6 chữ số trong email nhé.';
  }
  if (code === 'verification_expired' || msg.includes('expired')) {
    return 'Mã xác nhận đã hết hạn. Hãy bấm "Gửi lại mã" để nhận mã mới.';
  }
  if (code === 'too_many_requests' || msg.includes('too many requests') || msg.includes('rate limit')) {
    return 'Bạn thao tác hơi nhanh rồi. Đợi vài giây rồi thử lại nhé.';
  }
  if (code === 'form_param_format_invalid' && msg.includes('email')) {
    return 'Địa chỉ email chưa đúng định dạng.';
  }
  return rawLong || rawMsg || 'Đã có lỗi xảy ra. Vui lòng thử lại.';
}

let supabaseInstance: SupabaseClient | null = null;
let cachedPublicConfig: PublicAppConfig | null = null;
let resolvedMode: 'supabase' | 'local' = 'local';

export async function fetchPublicConfig(): Promise<PublicAppConfig> {
  if (cachedPublicConfig) return cachedPublicConfig;

  let supabaseUrl =
    (import.meta.env.NEXT_PUBLIC_SUPABASE_URL as string | undefined) ||
    (import.meta.env.VITE_SUPABASE_URL as string | undefined) ||
    '';
  let supabasePublishableKey =
    (import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
    (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
    (import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string | undefined) ||
    (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
    '';
  let clerkPublishableKey =
    (import.meta.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY as string | undefined) ||
    (import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined) ||
    '';

  try {
    const res = await fetch('/api/public-config');
    if (res.ok) {
      const cfg = (await res.json()) as Partial<PublicAppConfig>;
      if (!supabaseUrl && cfg.supabaseUrl) supabaseUrl = cfg.supabaseUrl;
      if (!supabasePublishableKey && cfg.supabasePublishableKey) {
        supabasePublishableKey = cfg.supabasePublishableKey;
      }
      if (!clerkPublishableKey && cfg.clerkPublishableKey) {
        clerkPublishableKey = cfg.clerkPublishableKey;
      }
    }
  } catch {
    // Use env fallback
  }

  cachedPublicConfig = {
    supabaseUrl: supabaseUrl !== 'MY_SUPABASE_URL' ? supabaseUrl : '',
    supabasePublishableKey:
      supabasePublishableKey !== 'MY_SUPABASE_PUBLISHABLE_KEY' &&
      supabasePublishableKey !== 'MY_SUPABASE_ANON_KEY'
        ? supabasePublishableKey
        : '',
    clerkPublishableKey:
      clerkPublishableKey !== 'MY_CLERK_PUBLISHABLE_KEY' ? clerkPublishableKey : '',
  };

  return cachedPublicConfig;
}

export async function initBackendClient(): Promise<'supabase' | 'local'> {
  if (supabaseInstance) return resolvedMode;

  const cfg = await fetchPublicConfig();
  if (
    cfg.supabaseUrl &&
    cfg.supabasePublishableKey &&
    cfg.supabaseUrl.startsWith('http')
  ) {
    supabaseInstance = createClient(cfg.supabaseUrl, cfg.supabasePublishableKey);
    resolvedMode = 'supabase';
  } else {
    resolvedMode = 'local';
  }

  return resolvedMode;
}

export function getBackendMode(): 'supabase' | 'local' {
  return resolvedMode;
}

function buildCompactClerkMetadata(meta: ExtendedProfileMeta): Record<string, unknown> {
  // Clerk unsafeMetadata is capped at 8KB, so never put base64 data:image strings in it.
  const compact: Record<string, unknown> = {
    first_name: meta.first_name || '',
    last_name: meta.last_name || '',
    birth_date: meta.birth_date || '',
    gender: meta.gender || 'prefer_not_to_say',
    cover_position: meta.cover_position || 'center',
    onboarding_completed: Boolean(meta.onboarding_completed),
    legal_consent: meta.legal_consent || null,
    legal_consent_history: (meta.legal_consent_history || []).slice(-5),
  };
  if (meta.avatar_url && !meta.avatar_url.startsWith('data:')) {
    compact.avatar_url = meta.avatar_url;
  }
  if (meta.cover_url && !meta.cover_url.startsWith('data:')) {
    compact.cover_url = meta.cover_url;
  }
  return compact;
}

/**
 * Loads the authenticated Clerk user's profile from Supabase (or local fallback),
 * merges pending sign-up profile details if just verified, and persists any missing fields.
 */
export async function syncClerkUserProfile(
  clerkUser: ClerkUserLike
): Promise<{ profile: Profile; schemaError?: string }> {
  await initBackendClient();

  const email = clerkUser.primaryEmailAddress?.emailAddress || '';
  const pending = consumePendingClerkSignup(email);
  const clerkMeta = extractRemoteMeta(clerkUser.unsafeMetadata);
  const localMeta = loadMetaMap()[clerkUser.id] || {};

  const firstName =
    pending?.firstName ||
    clerkUser.firstName ||
    localMeta.first_name ||
    clerkMeta.first_name ||
    '';
  const lastName =
    pending?.lastName ||
    clerkUser.lastName ||
    localMeta.last_name ||
    clerkMeta.last_name ||
    '';
  const fullNameFromParts = `${firstName} ${lastName}`.trim();
  const defaultDisplayName =
    fullNameFromParts || clerkUser.fullName || 'Thành viên mới';

  const pendingConsent: LegalConsentRecord | undefined = pending?.consentAccepted
    ? {
        terms_version: pending.termsVersion || CURRENT_TERMS_VERSION,
        privacy_version: pending.privacyVersion || CURRENT_PRIVACY_VERSION,
        accepted_at: pending.acceptedAt || new Date().toISOString(),
        source: 'signup',
      }
    : undefined;

  if (supabaseInstance) {
    const { data: existingRow, error: fetchErr } = await supabaseInstance
      .from('profiles')
      .select('*')
      .eq('id', clerkUser.id)
      .maybeSingle();

    if (fetchErr) {
      if (
        fetchErr.message.includes('schema cache') ||
        fetchErr.message.includes('public.profiles') ||
        fetchErr.message.includes('invalid input syntax for type uuid')
      ) {
        const fallbackProfile = mergeProfileWithMeta(
          {
            id: clerkUser.id,
            display_name: defaultDisplayName,
            handle: slugifyVietnameseHandle(firstName, lastName, clerkUser.id),
            bio: '',
            comfort_tags: ['Ưu tiên nhắn tin', 'Không gian an toàn'],
            completed_connections: 0,
            created_at: new Date().toISOString(),
            first_name: firstName,
            last_name: lastName,
            birth_date: pending?.birthDate || localMeta.birth_date || clerkMeta.birth_date || '',
            gender: pending?.gender || localMeta.gender || clerkMeta.gender || 'prefer_not_to_say',
            avatar_url:
              pending?.avatarUrl ||
              localMeta.avatar_url ||
              clerkMeta.avatar_url ||
              clerkUser.imageUrl ||
              'preset:mono-1',
            cover_url:
              pending?.coverUrl || localMeta.cover_url || clerkMeta.cover_url || 'preset:cover-1',
            cover_position:
              pending?.coverPosition ||
              localMeta.cover_position ||
              clerkMeta.cover_position ||
              'center',
            onboarding_completed: pending
              ? false
              : Boolean(localMeta.onboarding_completed ?? clerkMeta.onboarding_completed ?? false),
            legal_consent: pendingConsent ?? localMeta.legal_consent ?? clerkMeta.legal_consent,
            legal_consent_history:
              (pendingConsent ? [pendingConsent] : undefined) ??
              localMeta.legal_consent_history ??
              clerkMeta.legal_consent_history,
          },
          clerkUser.unsafeMetadata
        );
        saveUserMeta(clerkUser.id, fallbackProfile);
        return {
          profile: fallbackProfile,
          schemaError:
            'Database Supabase cần chạy bản cập nhật supabase/schema.sql mới (chuyển ID sang text và thêm cột hồ sơ) để lưu dữ liệu lên đám mây.',
        };
      }
    }

    if (existingRow) {
      // Existing DB user: preserve DB edits first, backfill only if empty
      const merged = mergeProfileWithMeta(existingRow as Profile, clerkUser.unsafeMetadata);
      if (pending) {
        // Rare case: user re-ran signup flow; apply missing fields cleanly
        const patch: Partial<Profile> = {};
        if (!merged.avatar_url && pending.avatarUrl) patch.avatar_url = pending.avatarUrl;
        if (!merged.cover_url && pending.coverUrl) patch.cover_url = pending.coverUrl;
        if (!merged.birth_date && pending.birthDate) patch.birth_date = pending.birthDate;
        if (!merged.legal_consent && pendingConsent) {
          patch.legal_consent = pendingConsent;
          patch.legal_consent_history = [pendingConsent];
        }
        if (Object.keys(patch).length > 0) {
          const updated = await updateProfile(clerkUser.id, patch, clerkUser);
          if (updated) return { profile: updated };
        }
      }
      saveUserMeta(clerkUser.id, merged);
      return { profile: merged };
    }

    // New user in Supabase -> create full persistent row
    const handle = slugifyVietnameseHandle(firstName, lastName, clerkUser.id);
    const nowIso = new Date().toISOString();
    const initialAvatar =
      pending?.avatarUrl ||
      localMeta.avatar_url ||
      clerkMeta.avatar_url ||
      clerkUser.imageUrl ||
      'preset:mono-1';
    const initialCover =
      pending?.coverUrl || localMeta.cover_url || clerkMeta.cover_url || 'preset:cover-1';
    const initialConsent =
      pendingConsent ?? localMeta.legal_consent ?? clerkMeta.legal_consent;
    const initialConsentHistory =
      (pendingConsent ? [pendingConsent] : undefined) ??
      localMeta.legal_consent_history ??
      clerkMeta.legal_consent_history ??
      (initialConsent ? [initialConsent] : []);

    const fullRow = {
      id: clerkUser.id,
      display_name: defaultDisplayName,
      handle,
      bio: '',
      comfort_tags: ['Ưu tiên nhắn tin', 'Không gian an toàn'],
      completed_connections: 0,
      first_name: firstName,
      last_name: lastName,
      birth_date: pending?.birthDate || localMeta.birth_date || clerkMeta.birth_date || '',
      gender:
        pending?.gender || localMeta.gender || clerkMeta.gender || 'prefer_not_to_say',
      avatar_url: initialAvatar,
      cover_url: initialCover,
      cover_position:
        pending?.coverPosition ||
        localMeta.cover_position ||
        clerkMeta.cover_position ||
        'center',
      onboarding_completed: pending
        ? false
        : Boolean(localMeta.onboarding_completed ?? clerkMeta.onboarding_completed ?? false),
      legal_consent: initialConsent,
      legal_consent_history: initialConsentHistory,
      updated_at: nowIso,
      created_at: nowIso,
    };

    if (initialConsent) {
      appendConsentAudit({
        user_id: clerkUser.id,
        email,
        ...initialConsent,
      });
    }

    saveUserMeta(clerkUser.id, fullRow);

    const { data: inserted, error: insertErr } = await supabaseInstance
      .from('profiles')
      .upsert(fullRow)
      .select()
      .single();

    if (insertErr) {
      // Try core columns if DB hasn't run new schema migration yet
      if (insertErr.message.includes('column') || insertErr.code === 'PGRST204') {
        await supabaseInstance.from('profiles').upsert({
          id: fullRow.id,
          display_name: fullRow.display_name,
          handle: fullRow.handle,
          bio: fullRow.bio,
          comfort_tags: fullRow.comfort_tags,
          completed_connections: fullRow.completed_connections,
          created_at: fullRow.created_at,
        });
      }
      return {
        profile: mergeProfileWithMeta(fullRow as Profile, clerkUser.unsafeMetadata),
        schemaError:
          insertErr.message.includes('invalid input syntax for type uuid') ||
          insertErr.message.includes('column')
            ? 'Hãy chạy bản cập nhật supabase/schema.sql trong Supabase SQL Editor để đồng bộ đầy đủ dữ liệu hồ sơ.'
            : undefined,
      };
    }

    if (clerkUser.update) {
      clerkUser
        .update({
          unsafeMetadata: buildCompactClerkMetadata(fullRow),
        })
        .catch(() => undefined);
    }

    return {
      profile: mergeProfileWithMeta(inserted as Profile, clerkUser.unsafeMetadata),
    };
  }

  // Local fallback store when Supabase is not configured
  const store = loadLocalStore();
  let found = store.profiles.find((p) => p.id === clerkUser.id);
  if (!found) {
    const nowIso = new Date().toISOString();
    found = {
      id: clerkUser.id,
      display_name: defaultDisplayName,
      handle: slugifyVietnameseHandle(firstName, lastName, clerkUser.id),
      bio: '',
      comfort_tags: ['Ưu tiên nhắn tin', 'Không gian an toàn'],
      completed_connections: 0,
      created_at: nowIso,
      first_name: firstName,
      last_name: lastName,
      birth_date: pending?.birthDate || clerkMeta.birth_date || '',
      gender: pending?.gender || clerkMeta.gender || 'prefer_not_to_say',
      avatar_url: pending?.avatarUrl || clerkMeta.avatar_url || clerkUser.imageUrl || 'preset:mono-1',
      cover_url: pending?.coverUrl || clerkMeta.cover_url || 'preset:cover-1',
      cover_position: pending?.coverPosition || clerkMeta.cover_position || 'center',
      onboarding_completed: pending ? false : Boolean(clerkMeta.onboarding_completed ?? false),
      legal_consent: pendingConsent ?? clerkMeta.legal_consent,
      legal_consent_history:
        (pendingConsent ? [pendingConsent] : undefined) ??
        clerkMeta.legal_consent_history ??
        [],
    };
    store.profiles.push(found);
    saveLocalStore(store);
    saveUserMeta(clerkUser.id, found);
  }
  return { profile: mergeProfileWithMeta(found, clerkUser.unsafeMetadata) };
}

// --- Local-only fallback auth (only used when Clerk key is not configured yet) ---

export async function checkLocalEmailDuplicate(email: string): Promise<boolean> {
  await initBackendClient();
  const cleanEmail = email.trim().toLowerCase();
  const store = loadLocalStore();
  return store.accounts.some((a) => a.email === cleanEmail);
}

export async function getLocalSessionProfile(): Promise<Profile | null> {
  await initBackendClient();
  const userId = localStorage.getItem(LOCAL_SESSION_KEY);
  if (!userId) return null;
  const store = loadLocalStore();
  const found = store.profiles.find((p) => p.id === userId);
  return found ? mergeProfileWithMeta(found) : null;
}

export interface LocalSignUpParams {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  birthDate: string;
  gender: string;
  avatarUrl?: string;
  coverUrl?: string;
  coverPosition?: string;
  consentAccepted?: boolean;
  termsVersion?: string;
  privacyVersion?: string;
}

export async function signUpLocalFallback(
  params: LocalSignUpParams
): Promise<{ profile?: Profile; error?: string }> {
  await initBackendClient();
  if (!params.consentAccepted) {
    return {
      error:
        'Bạn cần đồng ý với Điều khoản sử dụng và Chính sách quyền riêng tư trước khi tạo tài khoản.',
    };
  }
  const first = params.firstName.trim();
  const last = params.lastName.trim();
  const displayName = `${first} ${last}`.trim();
  const cleanEmail = params.email.trim().toLowerCase();
  const handle = slugifyVietnameseHandle(first, last);
  const comfortTags = ['Ưu tiên nhắn tin', 'Không gian an toàn'];

  const consentRecord: LegalConsentRecord = {
    terms_version: params.termsVersion || CURRENT_TERMS_VERSION,
    privacy_version: params.privacyVersion || CURRENT_PRIVACY_VERSION,
    accepted_at: new Date().toISOString(),
    source: 'signup',
  };

  const extendedMeta: ExtendedProfileMeta = {
    first_name: first,
    last_name: last,
    birth_date: params.birthDate,
    gender: params.gender,
    avatar_url: params.avatarUrl || '',
    cover_url: params.coverUrl || '',
    cover_position: params.coverPosition || 'center',
    onboarding_completed: false,
    legal_consent: consentRecord,
    legal_consent_history: [consentRecord],
  };

  const store = loadLocalStore();
  if (store.accounts.some((a) => a.email === cleanEmail)) {
    return { error: 'Email này đã được đăng ký. Bạn thử đăng nhập nhé.' };
  }

  const id = makeUuid();
  store.accounts.push({ id, email: cleanEmail, password: params.password });
  const profile: Profile = {
    id,
    display_name: displayName,
    handle,
    bio: '',
    comfort_tags: comfortTags,
    completed_connections: 0,
    created_at: new Date().toISOString(),
    ...extendedMeta,
  };
  store.profiles.push(profile);
  saveLocalStore(store);
  saveUserMeta(id, extendedMeta);
  appendConsentAudit({
    user_id: id,
    email: cleanEmail,
    ...consentRecord,
  });
  localStorage.setItem(LOCAL_SESSION_KEY, id);
  return { profile: mergeProfileWithMeta(profile) };
}

export async function signInLocalFallback(params: {
  email: string;
  password: string;
}): Promise<{ profile?: Profile; error?: string }> {
  await initBackendClient();
  const cleanEmail = params.email.trim().toLowerCase();
  const store = loadLocalStore();
  const account = store.accounts.find(
    (a) => a.email === cleanEmail && a.password === params.password
  );
  if (!account) {
    return { error: 'Email hoặc mật khẩu chưa đúng.' };
  }
  const profile = store.profiles.find((p) => p.id === account.id);
  if (!profile) return { error: 'Không tìm thấy hồ sơ thành viên.' };
  localStorage.setItem(LOCAL_SESSION_KEY, profile.id);
  return { profile: mergeProfileWithMeta(profile) };
}

export async function signOutLocalFallback(): Promise<void> {
  localStorage.removeItem(LOCAL_SESSION_KEY);
}

// --- Persistent Profile Updates (Supabase + Clerk metadata + local cache) ---

export async function updateProfile(
  profileId: string,
  updates: Partial<Pick<Profile, 'display_name' | 'bio' | 'comfort_tags'>> &
    ExtendedProfileMeta,
  clerkUser?: ClerkUserLike | null
): Promise<Profile | null> {
  await initBackendClient();

  const nowIso = new Date().toISOString();
  const dbFields: Record<string, unknown> = { updated_at: nowIso };
  if (updates.display_name !== undefined) dbFields.display_name = updates.display_name;
  if (updates.bio !== undefined) dbFields.bio = updates.bio;
  if (updates.comfort_tags !== undefined) dbFields.comfort_tags = updates.comfort_tags;
  if (updates.first_name !== undefined) dbFields.first_name = updates.first_name;
  if (updates.last_name !== undefined) dbFields.last_name = updates.last_name;
  if (updates.birth_date !== undefined) dbFields.birth_date = updates.birth_date;
  if (updates.gender !== undefined) dbFields.gender = updates.gender;
  if (updates.avatar_url !== undefined) dbFields.avatar_url = updates.avatar_url;
  if (updates.cover_url !== undefined) dbFields.cover_url = updates.cover_url;
  if (updates.cover_position !== undefined) dbFields.cover_position = updates.cover_position;
  if (updates.onboarding_completed !== undefined) {
    dbFields.onboarding_completed = updates.onboarding_completed;
  }
  if (updates.legal_consent !== undefined) dbFields.legal_consent = updates.legal_consent;
  if (updates.legal_consent_history !== undefined) {
    dbFields.legal_consent_history = updates.legal_consent_history;
  }

  const metaFields: ExtendedProfileMeta = {};
  if (updates.first_name !== undefined) metaFields.first_name = updates.first_name;
  if (updates.last_name !== undefined) metaFields.last_name = updates.last_name;
  if (updates.birth_date !== undefined) metaFields.birth_date = updates.birth_date;
  if (updates.gender !== undefined) metaFields.gender = updates.gender;
  if (updates.avatar_url !== undefined) metaFields.avatar_url = updates.avatar_url;
  if (updates.cover_url !== undefined) metaFields.cover_url = updates.cover_url;
  if (updates.cover_position !== undefined) metaFields.cover_position = updates.cover_position;
  if (updates.onboarding_completed !== undefined) {
    metaFields.onboarding_completed = updates.onboarding_completed;
  }
  if (updates.legal_consent !== undefined) metaFields.legal_consent = updates.legal_consent;
  if (updates.legal_consent_history !== undefined) {
    metaFields.legal_consent_history = updates.legal_consent_history;
  }
  metaFields.updated_at = nowIso;

  const mergedMeta = saveUserMeta(profileId, metaFields);

  if (clerkUser?.update) {
    const clerkPatch: {
      firstName?: string;
      lastName?: string;
      unsafeMetadata?: Record<string, unknown>;
    } = {
      unsafeMetadata: buildCompactClerkMetadata(mergedMeta),
    };
    if (updates.first_name !== undefined) clerkPatch.firstName = updates.first_name;
    if (updates.last_name !== undefined) clerkPatch.lastName = updates.last_name;
    clerkUser.update(clerkPatch).catch(() => undefined);
  }

  if (supabaseInstance) {
    const { data, error } = await supabaseInstance
      .from('profiles')
      .update(dbFields)
      .eq('id', profileId)
      .select()
      .single();

    if (data) {
      return mergeProfileWithMeta(data as Profile, clerkUser?.unsafeMetadata);
    }

    // Fallback if older Supabase table doesn't have the new columns yet
    if (error) {
      const coreFields: Record<string, unknown> = {};
      if (updates.display_name !== undefined) coreFields.display_name = updates.display_name;
      if (updates.bio !== undefined) coreFields.bio = updates.bio;
      if (updates.comfort_tags !== undefined) coreFields.comfort_tags = updates.comfort_tags;

      if (Object.keys(coreFields).length > 0) {
        const { data: coreUpdated } = await supabaseInstance
          .from('profiles')
          .update(coreFields)
          .eq('id', profileId)
          .select()
          .single();
        if (coreUpdated) {
          return mergeProfileWithMeta(coreUpdated as Profile, clerkUser?.unsafeMetadata);
        }
      }

      const { data: current } = await supabaseInstance
        .from('profiles')
        .select('*')
        .eq('id', profileId)
        .maybeSingle();
      if (current) {
        return mergeProfileWithMeta(current as Profile, clerkUser?.unsafeMetadata);
      }
    }
  }

  const store = loadLocalStore();
  const idx = store.profiles.findIndex((p) => p.id === profileId);
  if (idx !== -1) {
    store.profiles[idx] = { ...store.profiles[idx], ...dbFields };
    saveLocalStore(store);
    return mergeProfileWithMeta(store.profiles[idx], clerkUser?.unsafeMetadata);
  }

  if (clerkUser) {
    return mergeProfileWithMeta(
      {
        id: profileId,
        display_name:
          updates.display_name ||
          `${mergedMeta.first_name || ''} ${mergedMeta.last_name || ''}`.trim() ||
          clerkUser.fullName ||
          'Thành viên',
        handle: slugifyVietnameseHandle(
          mergedMeta.first_name || '',
          mergedMeta.last_name || '',
          profileId
        ),
        bio: updates.bio || '',
        comfort_tags: updates.comfort_tags || ['Ưu tiên nhắn tin', 'Không gian an toàn'],
        completed_connections: 0,
        created_at: nowIso,
      },
      clerkUser.unsafeMetadata
    );
  }

  return null;
}

export async function recordLegalReconsent(
  profileId: string,
  source: 'reconsent' | 'signup' = 'reconsent',
  clerkUser?: ClerkUserLike | null
): Promise<Profile | null> {
  const existingMeta = loadMetaMap()[profileId];
  const record: LegalConsentRecord = {
    terms_version: CURRENT_TERMS_VERSION,
    privacy_version: CURRENT_PRIVACY_VERSION,
    accepted_at: new Date().toISOString(),
    source,
  };
  const history = [...(existingMeta?.legal_consent_history || []), record];

  appendConsentAudit({
    user_id: profileId,
    ...record,
  });

  return updateProfile(
    profileId,
    {
      legal_consent: record,
      legal_consent_history: history,
    },
    clerkUser
  );
}

// --- Signals, Intents, Matching & Realtime Messages ---

export async function fetchActiveSignals(): Promise<Signal[]> {
  await initBackendClient();
  const nowIso = new Date().toISOString();

  if (supabaseInstance) {
    const { data } = await supabaseInstance
      .from('signals')
      .select('*, profile:profiles(*)')
      .gt('expires_at', nowIso)
      .order('created_at', { ascending: false })
      .limit(24);
    return ((data as Signal[]) || []).map((s) => ({
      ...s,
      profile: s.profile ? mergeProfileWithMeta(s.profile) : undefined,
    }));
  }

  const store = loadLocalStore();
  return store.signals
    .filter((s) => s.expires_at > nowIso)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((s) => {
      const p = store.profiles.find((prof) => prof.id === s.user_id);
      return {
        ...s,
        profile: p ? mergeProfileWithMeta(p) : undefined,
      };
    });
}

export async function createSignal(params: {
  userId: string;
  symbol: string;
  caption: string;
  accentTone: string;
}): Promise<Signal | null> {
  await initBackendClient();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 12 * 60 * 60 * 1000).toISOString();

  if (supabaseInstance) {
    const { data } = await supabaseInstance
      .from('signals')
      .insert({
        user_id: params.userId,
        symbol: params.symbol,
        caption: params.caption.trim(),
        accent_tone: params.accentTone,
        expires_at: expiresAt,
      })
      .select('*, profile:profiles(*)')
      .single();
    if (!data) return null;
    const sig = data as Signal;
    return {
      ...sig,
      profile: sig.profile ? mergeProfileWithMeta(sig.profile) : undefined,
    };
  }

  const store = loadLocalStore();
  const signal: Signal = {
    id: makeUuid(),
    user_id: params.userId,
    symbol: params.symbol,
    caption: params.caption.trim(),
    accent_tone: params.accentTone,
    expires_at: expiresAt,
    created_at: now.toISOString(),
  };
  store.signals.unshift(signal);
  saveLocalStore(store);
  const p = store.profiles.find((prof) => prof.id === params.userId);
  return {
    ...signal,
    profile: p ? mergeProfileWithMeta(p) : undefined,
  };
}

export async function saveActiveIntent(params: {
  userId: string;
  rawInput: string;
  inferredTopic: string;
  pace: string;
  seeking: string[];
  offering: string[];
  comfortTags: string[];
  implicitNeed: string;
  icebreaker: string;
}): Promise<Intent | null> {
  await initBackendClient();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

  if (supabaseInstance) {
    await supabaseInstance
      .from('intents')
      .update({ status: 'archived' })
      .eq('user_id', params.userId)
      .eq('status', 'active');

    const { data } = await supabaseInstance
      .from('intents')
      .insert({
        user_id: params.userId,
        raw_input: params.rawInput,
        inferred_topic: params.inferredTopic,
        pace: params.pace,
        seeking: params.seeking,
        offering: params.offering,
        comfort_tags: params.comfortTags,
        implicit_need: params.implicitNeed,
        icebreaker: params.icebreaker,
        status: 'active',
        expires_at: expiresAt,
      })
      .select()
      .single();
    return (data as Intent) || null;
  }

  const store = loadLocalStore();
  store.intents = store.intents.map((i) =>
    i.user_id === params.userId && i.status === 'active'
      ? { ...i, status: 'archived' }
      : i
  );
  const newIntent: Intent = {
    id: makeUuid(),
    user_id: params.userId,
    raw_input: params.rawInput,
    inferred_topic: params.inferredTopic,
    pace: params.pace,
    seeking: params.seeking,
    offering: params.offering,
    comfort_tags: params.comfortTags,
    implicit_need: params.implicitNeed,
    icebreaker: params.icebreaker,
    status: 'active',
    expires_at: expiresAt,
    created_at: now.toISOString(),
  };
  store.intents.unshift(newIntent);
  saveLocalStore(store);
  return newIntent;
}

export async function fetchMyActiveIntent(userId: string): Promise<Intent | null> {
  await initBackendClient();
  if (supabaseInstance) {
    const { data } = await supabaseInstance
      .from('intents')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    return (data as Intent) || null;
  }

  const store = loadLocalStore();
  return (
    store.intents.find((i) => i.user_id === userId && i.status === 'active') || null
  );
}

function scoreComplementarity(
  userProfile: Profile,
  userIntent: Intent | null,
  candidateProfile: Profile,
  candidateIntent: Intent
): MatchCandidate {
  const userTags = new Set([
    ...(userProfile.comfort_tags || []),
    ...(userIntent?.comfort_tags || []),
  ]);
  const candTags = new Set([
    ...(candidateProfile.comfort_tags || []),
    ...(candidateIntent.comfort_tags || []),
  ]);

  const sharedTags = Array.from(userTags).filter((t) => candTags.has(t));
  let score = 68 + Math.min(sharedTags.length * 8, 20);

  const userSeekingText = (userIntent?.seeking || []).join(' ').toLowerCase();
  const candOfferingText = (candidateIntent.offering || []).join(' ').toLowerCase();

  let complementNote = '';
  if (
    userSeekingText &&
    candOfferingText &&
    userSeekingText.split(/\s+/).some((w) => w.length > 2 && candOfferingText.includes(w))
  ) {
    score += 7;
    complementNote = `Sẵn sàng mang đến ${candidateIntent.offering.slice(0, 2).join(' & ')}`;
  } else if (candidateIntent.offering.length > 0) {
    complementNote = `Có thế mạnh về ${candidateIntent.offering.slice(0, 2).join(' và ')} quanh chủ đề "${candidateIntent.inferred_topic || 'trò chuyện nhẹ nhàng'}"`;
  } else {
    complementNote = 'Cùng nhịp độ chậm rãi và ưu tiên giao tiếp bằng chữ';
  }

  if (userIntent?.pace && userIntent.pace === candidateIntent.pace) {
    score += 4;
  }

  const clampedScore = Math.min(98, Math.max(70, score));
  const tagSummary =
    sharedTags.length > 0
      ? `Điểm chung: ${sharedTags.slice(0, 3).join(', ')}. `
      : '';

  return {
    profile: candidateProfile,
    intent: candidateIntent,
    match_score: clampedScore,
    match_reason: `${tagSummary}${complementNote}.`,
    icebreaker:
      candidateIntent.icebreaker ||
      userIntent?.icebreaker ||
      `Chào ${candidateProfile.display_name}, mình thấy nhịp độ của bạn khá hợp với mình. Hôm nay của bạn thế nào?`,
  };
}

export async function findKindredMatches(
  userProfile: Profile,
  userIntent: Intent | null
): Promise<MatchCandidate[]> {
  await initBackendClient();

  let otherIntents: Intent[] = [];
  if (supabaseInstance) {
    const { data } = await supabaseInstance
      .from('intents')
      .select('*, profile:profiles(*)')
      .neq('user_id', userProfile.id)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(20);
    otherIntents = ((data as Intent[]) || []).map((i) => ({
      ...i,
      profile: i.profile ? mergeProfileWithMeta(i.profile) : undefined,
    }));
  } else {
    const store = loadLocalStore();
    otherIntents = store.intents
      .filter((i) => i.user_id !== userProfile.id && i.status === 'active')
      .map((i) => {
        const p = store.profiles.find((prof) => prof.id === i.user_id);
        return {
          ...i,
          profile: p ? mergeProfileWithMeta(p) : undefined,
        };
      });
  }

  const seenUsers = new Set<string>();
  const candidates: MatchCandidate[] = [];

  for (const intent of otherIntents) {
    if (!intent.profile || seenUsers.has(intent.user_id)) continue;
    seenUsers.add(intent.user_id);
    candidates.push(scoreComplementarity(userProfile, userIntent, intent.profile, intent));
  }

  candidates.sort((a, b) => b.match_score - a.match_score);
  return candidates.slice(0, 5);
}

export async function startOrOpenChatSession(params: {
  currentUserId: string;
  partnerId: string;
  intentAId?: string | null;
  intentBId?: string | null;
  matchScore?: number;
  matchReason?: string;
  initialMessage?: string;
}): Promise<IntentMatch | null> {
  await initBackendClient();

  if (supabaseInstance) {
    const { data: existing } = await supabaseInstance
      .from('intent_matches')
      .select('*')
      .or(
        `and(user_a_id.eq.${params.currentUserId},user_b_id.eq.${params.partnerId}),and(user_a_id.eq.${params.partnerId},user_b_id.eq.${params.currentUserId})`
      )
      .neq('status', 'closed')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    let matchRecord = existing as IntentMatch | null;

    if (!matchRecord) {
      const { data: created } = await supabaseInstance
        .from('intent_matches')
        .insert({
          intent_a_id: params.intentAId || null,
          intent_b_id: params.intentBId || null,
          user_a_id: params.currentUserId,
          user_b_id: params.partnerId,
          match_score: params.matchScore ?? 88,
          match_reason:
            params.matchReason || 'Kết nối nhẹ nhàng từ Stories hoặc Intent Radar.',
          status: 'active',
        })
        .select()
        .single();
      matchRecord = created as IntentMatch | null;
    }

    if (matchRecord && params.initialMessage?.trim()) {
      await sendSessionMessage({
        matchId: matchRecord.id,
        senderId: params.currentUserId,
        content: params.initialMessage.trim(),
      });
    }

    if (!matchRecord) return null;
    const sessions = await fetchUserSessions(params.currentUserId);
    return sessions.find((s) => s.id === matchRecord!.id) || matchRecord;
  }

  const store = loadLocalStore();
  let match = store.intent_matches.find(
    (m) =>
      m.status !== 'closed' &&
      ((m.user_a_id === params.currentUserId && m.user_b_id === params.partnerId) ||
        (m.user_a_id === params.partnerId && m.user_b_id === params.currentUserId))
  );

  if (!match) {
    match = {
      id: makeUuid(),
      intent_a_id: params.intentAId || null,
      intent_b_id: params.intentBId || null,
      user_a_id: params.currentUserId,
      user_b_id: params.partnerId,
      match_score: params.matchScore ?? 88,
      match_reason:
        params.matchReason || 'Kết nối nhẹ nhàng từ Stories hoặc Intent Radar.',
      status: 'active',
      created_at: new Date().toISOString(),
    };
    store.intent_matches.unshift(match);
    saveLocalStore(store);
  }

  if (params.initialMessage?.trim()) {
    await sendSessionMessage({
      matchId: match.id,
      senderId: params.currentUserId,
      content: params.initialMessage.trim(),
    });
  }

  const partner = store.profiles.find((p) => p.id === params.partnerId);
  const partnerIntent = store.intents.find(
    (i) => i.user_id === params.partnerId && i.status === 'active'
  );
  return {
    ...match,
    partner: partner ? mergeProfileWithMeta(partner) : undefined,
    partner_intent: partnerIntent || null,
  };
}

export async function fetchUserSessions(userId: string): Promise<IntentMatch[]> {
  await initBackendClient();

  if (supabaseInstance) {
    const { data: matches } = await supabaseInstance
      .from('intent_matches')
      .select('*')
      .or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`)
      .neq('status', 'closed')
      .order('created_at', { ascending: false });

    const list = (matches as IntentMatch[]) || [];
    if (list.length === 0) return [];

    const partnerIds = Array.from(
      new Set(list.map((m) => (m.user_a_id === userId ? m.user_b_id : m.user_a_id)))
    );

    const { data: partners } = await supabaseInstance
      .from('profiles')
      .select('*')
      .in('id', partnerIds);

    const { data: partnerIntents } = await supabaseInstance
      .from('intents')
      .select('*')
      .in('user_id', partnerIds)
      .eq('status', 'active');

    const profileMap = new Map<string, Profile>(
      ((partners as Profile[]) || []).map((p) => [p.id, mergeProfileWithMeta(p)])
    );
    const intentMap = new Map<string, Intent>(
      ((partnerIntents as Intent[]) || []).map((i) => [i.user_id, i])
    );

    return list.map((m) => {
      const partnerId = m.user_a_id === userId ? m.user_b_id : m.user_a_id;
      return {
        ...m,
        partner: profileMap.get(partnerId),
        partner_intent: intentMap.get(partnerId) || null,
      };
    });
  }

  const store = loadLocalStore();
  return store.intent_matches
    .filter(
      (m) =>
        m.status !== 'closed' && (m.user_a_id === userId || m.user_b_id === userId)
    )
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((m) => {
      const partnerId = m.user_a_id === userId ? m.user_b_id : m.user_a_id;
      const partner = store.profiles.find((p) => p.id === partnerId);
      return {
        ...m,
        partner: partner ? mergeProfileWithMeta(partner) : undefined,
        partner_intent:
          store.intents.find((i) => i.user_id === partnerId && i.status === 'active') ||
          null,
      };
    });
}

export async function fetchSessionMessages(matchId: string): Promise<SessionMessage[]> {
  await initBackendClient();

  if (supabaseInstance) {
    const { data } = await supabaseInstance
      .from('session_messages')
      .select('*')
      .eq('match_id', matchId)
      .order('created_at', { ascending: true });
    return (data as SessionMessage[]) || [];
  }

  const store = loadLocalStore();
  return store.session_messages
    .filter((m) => m.match_id === matchId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export async function sendSessionMessage(params: {
  matchId: string;
  senderId: string;
  content: string;
}): Promise<SessionMessage | null> {
  await initBackendClient();
  const text = params.content.trim();
  if (!text) return null;

  if (supabaseInstance) {
    const { data } = await supabaseInstance
      .from('session_messages')
      .insert({
        match_id: params.matchId,
        sender_id: params.senderId,
        content: text,
      })
      .select()
      .single();
    return (data as SessionMessage) || null;
  }

  const store = loadLocalStore();
  const msg: SessionMessage = {
    id: makeUuid(),
    match_id: params.matchId,
    sender_id: params.senderId,
    content: text,
    created_at: new Date().toISOString(),
  };
  store.session_messages.push(msg);
  saveLocalStore(store);

  if (typeof BroadcastChannel !== 'undefined') {
    const bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    bc.postMessage({ type: 'session_message', payload: msg });
    bc.close();
  }

  return msg;
}

export function subscribeToSessionMessages(
  matchId: string,
  onNewMessage: (msg: SessionMessage) => void
): () => void {
  if (supabaseInstance) {
    const channel = supabaseInstance
      .channel(`session_messages_${matchId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'session_messages',
          filter: `match_id=eq.${matchId}`,
        },
        (payload) => {
          onNewMessage(payload.new as SessionMessage);
        }
      )
      .subscribe();

    return () => {
      supabaseInstance?.removeChannel(channel);
    };
  }

  if (typeof BroadcastChannel !== 'undefined') {
    const bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    const handler = (event: MessageEvent) => {
      const data = event.data as { type?: string; payload?: SessionMessage };
      if (data?.type === 'session_message' && data.payload?.match_id === matchId) {
        onNewMessage(data.payload);
      }
    };
    bc.addEventListener('message', handler);
    return () => {
      bc.removeEventListener('message', handler);
      bc.close();
    };
  }

  return () => {};
}

export async function closeChatSession(
  matchId: string,
  userId: string
): Promise<number | null> {
  await initBackendClient();

  if (supabaseInstance) {
    await supabaseInstance
      .from('intent_matches')
      .update({ status: 'closed' })
      .eq('id', matchId);

    const { data: profile } = await supabaseInstance
      .from('profiles')
      .select('completed_connections')
      .eq('id', userId)
      .single();

    const nextCount =
      ((profile as { completed_connections?: number })?.completed_connections ?? 0) + 1;

    await supabaseInstance
      .from('profiles')
      .update({ completed_connections: nextCount, updated_at: new Date().toISOString() })
      .eq('id', userId);

    return nextCount;
  }

  const store = loadLocalStore();
  store.intent_matches = store.intent_matches.map((m) =>
    m.id === matchId ? { ...m, status: 'closed' } : m
  );
  let nextCount = 1;
  store.profiles = store.profiles.map((p) => {
    if (p.id === userId) {
      nextCount = (p.completed_connections ?? 0) + 1;
      return { ...p, completed_connections: nextCount };
    }
    return p;
  });
  saveLocalStore(store);
  return nextCount;
}

export async function seedSixDemoMembers(): Promise<{ seeded: number; error?: string }> {
  await initBackendClient();
  const now = new Date();
  const signalExpires = new Date(now.getTime() + 12 * 60 * 60 * 1000).toISOString();
  const intentExpires = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

  const demoSpecs = [
    {
      id: '11111111-1111-4111-8111-111111111101',
      display_name: 'Minh Anh',
      handle: 'minhanh',
      bio: 'Thích uống trà khuya và trò chuyện chậm rãi qua chữ, không cần vội vã.',
      comfort_tags: ['Hướng nội / Yên tĩnh', 'Ưu tiên nhắn tin', 'Nhịp độ chậm'],
      completed_connections: 4,
      signal: {
        symbol: '☕',
        caption: 'Đang pha ấm trà ô long và đọc vài trang tản văn. Ai muốn nhắn nhẹ nhàng cứ ghé nhé.',
        accent_tone: '#111111',
      },
      intent: {
        raw_input: 'Tìm một người bình tĩnh để chia sẻ chuyện vụn vặt cuối ngày.',
        inferred_topic: 'Tản mạn đêm muộn & trà ấm',
        pace: 'slow',
        seeking: ['sự lắng nghe', 'nhịp độ chậm', 'trò chuyện chân thành'],
        offering: ['lắng nghe kiên nhẫn', 'đồng hành êm dịu'],
        implicit_need: 'Coi trọng sự bình yên và không áp lực phải trả lời ngay lập tức.',
        icebreaker: 'Không cần vội đâu—cuối ngày hôm nay điều gì làm bạn thấy dễ chịu nhất?',
      },
    },
    {
      id: '11111111-1111-4111-8111-111111111102',
      display_name: 'Hải Đăng',
      handle: 'haidang',
      bio: 'Thiết kế đồ họa khiếm thính. Văn bản là giọng nói tự nhiên nhất của mình.',
      comfort_tags: ['Thân thiện Khiếm thính', 'Ưu tiên nhắn tin', 'Không gian an toàn'],
      completed_connections: 6,
      signal: {
        symbol: '⌘',
        caption: 'Đang phác thảo poster trong yên lặng. Rất vui được kết bạn hoàn toàn qua chữ.',
        accent_tone: '#111111',
      },
      intent: {
        raw_input: 'Muốn kết nối với bạn cùng gu thiết kế hoặc yêu cái đẹp tối giản, 100% nhắn tin.',
        inferred_topic: 'Thiết kế tối giản & tình bạn ưu tiên chữ',
        pace: 'gentle',
        seeking: ['giao tiếp rõ ràng qua chữ', 'cùng gu nghệ thuật'],
        offering: ['góc nhìn thiết kế', 'nhắn tin chân thành'],
        implicit_need: 'Muốn ở nơi mà chữ viết được tôn trọng như cuộc trò chuyện trọn vẹn.',
        icebreaker: 'Chào bạn! Hôm nay có chi tiết thị giác hay góc phố nào khiến bạn thấy đẹp không?',
      },
    },
    {
      id: '11111111-1111-4111-8111-111111111103',
      display_name: 'Linh Chi',
      handle: 'linhchi',
      bio: 'Minh họa tự do & cú đêm thuộc cộng đồng LGBTQ+. Thích nhạc ambient và những góc an toàn.',
      comfort_tags: ['LGBTQ+', 'Không gian an toàn', 'Cú đêm'],
      completed_connections: 5,
      signal: {
        symbol: '☾',
        caption: 'Thức khuya nghe piano nhẹ. Nếu bạn cần một người nghe không phán xét, mình ở đây.',
        accent_tone: '#111111',
      },
      intent: {
        raw_input: 'Tìm một cuộc trò chuyện an toàn cho cộng đồng LGBTQ+ về âm nhạc và cuộc sống.',
        inferred_topic: 'Không gian đêm an toàn & nhạc ambient',
        pace: 'gentle',
        seeking: ['không gian an toàn', 'sự thấu cảm', 'bạn cú đêm'],
        offering: ['lắng nghe không phán xét', 'gợi ý playlist nhẹ'],
        implicit_need: 'Muốn được là chính mình mà không cần giải thích hay phòng thủ.',
        icebreaker: 'Chào cú đêm—bài nhạc nào đang giúp bạn thấy an tâm nhất lúc này?',
      },
    },
    {
      id: '11111111-1111-4111-8111-111111111104',
      display_name: 'Gia Huy',
      handle: 'giahuy_quiet',
      bio: 'Dev hướng nội hay hết pin ở chỗ đông người nhưng rất thích tâm sự 1-1 nhẹ nhàng.',
      comfort_tags: ['Hướng nội / Yên tĩnh', 'Nhịp độ chậm', 'Cú đêm'],
      completed_connections: 3,
      signal: {
        symbol: '◌',
        caption: 'Đêm làm việc yên tĩnh. Có thể nhắn check-in nhẹ mỗi tiếng một lần.',
        accent_tone: '#111111',
      },
      intent: {
        raw_input: 'Muốn có người đồng hành song song khi đọc sách hoặc làm việc khuya.',
        inferred_topic: 'Đồng hành yên tĩnh & làm việc khuya',
        pace: 'slow',
        seeking: ['đồng hành nhẹ nhàng', 'không áp lực xã giao'],
        offering: ['nhắn hỏi thăm dịu dàng', 'chia sẻ góc nhìn sâu'],
        implicit_need: 'Thích cảm giác có người bên cạnh nhưng vẫn giữ được khoảng trời riêng.',
        icebreaker: 'Mình cũng đang cày nhẹ bên này—bạn đang đọc cuốn gì hay làm việc gì thế?',
      },
    },
    {
      id: '11111111-1111-4111-8111-111111111105',
      display_name: 'Mai Thảo',
      handle: 'maithao',
      bio: 'Người lắng nghe song ngữ (Tiếng Việt / English). Luôn giữ chỗ cho những trái tim nhạy cảm.',
      comfort_tags: ['LGBTQ+', 'Ưu tiên nhắn tin', 'Không gian an toàn'],
      completed_connections: 8,
      signal: {
        symbol: '✦',
        caption: 'Hôm nay trời dịu mát. Nếu bạn đang thấy hơi lạc lõng ngoài kia, cứ nhắn nhé.',
        accent_tone: '#111111',
      },
      intent: {
        raw_input: 'Mình muốn lắng nghe và chia sẻ nhẹ nhàng với những bạn hay thấy lạc lõng ngoài đời thực.',
        inferred_topic: 'Lắng nghe thấu cảm & chia sẻ chân thật',
        pace: 'gentle',
        seeking: ['câu chuyện chân thật', 'sự tử tế'],
        offering: ['lắng nghe sâu', 'an ủi dịu dàng'],
        implicit_need: 'Mang lại cảm giác vững tâm cho những ai hay bị hiểu lầm.',
        icebreaker: 'Chào bạn, hôm nay có điều gì nhỏ khiến bạn mỉm cười hoặc muốn trút bỏ không?',
      },
    },
    {
      id: '11111111-1111-4111-8111-111111111106',
      display_name: 'Bảo Trâm',
      handle: 'baotram_text',
      bio: 'Người viết thơ không nói thành tiếng, yêu buổi chiều mưa và những đoạn tin nhắn dài.',
      comfort_tags: ['Thân thiện Khiếm thính', 'Ưu tiên nhắn tin', 'Hướng nội / Yên tĩnh'],
      completed_connections: 2,
      signal: {
        symbol: '✧',
        caption: 'Viết vài câu thơ bên cửa sổ. Tin nhắn ở đây không bao giờ cần vội.',
        accent_tone: '#111111',
      },
      intent: {
        raw_input: 'Tìm bạn thích trao đổi những đoạn chữ có chiều sâu về sách, thiên nhiên và cảm xúc.',
        inferred_topic: 'Thơ ca, quan sát tĩnh lặng & viết chậm',
        pace: 'slow',
        seeking: ['viết chậm rãi', 'sự kiên nhẫn'],
        offering: ['suy tư sâu sắc', 'đọc kỹ từng dòng'],
        implicit_need: 'Tỏa sáng trong những cuộc trò chuyện chữ viết nơi từng câu chữ được nâng niu.',
        icebreaker: 'Không cần trả lời gấp—xung quanh bạn lúc này có chi tiết nhỏ nào khiến bạn thấy bình yên?',
      },
    },
  ];

  if (supabaseInstance) {
    const profileRows = demoSpecs.map((d) => ({
      id: d.id,
      display_name: d.display_name,
      handle: d.handle,
      bio: d.bio,
      comfort_tags: d.comfort_tags,
      completed_connections: d.completed_connections,
    }));

    const { error: pErr } = await supabaseInstance
      .from('profiles')
      .upsert(profileRows, { onConflict: 'id' });
    if (pErr) return { seeded: 0, error: pErr.message };

    const demoIds = demoSpecs.map((d) => d.id);
    await supabaseInstance.from('signals').delete().in('user_id', demoIds);
    await supabaseInstance.from('intents').delete().in('user_id', demoIds);

    const signalRows = demoSpecs.map((d) => ({
      user_id: d.id,
      symbol: d.signal.symbol,
      caption: d.signal.caption,
      accent_tone: d.signal.accent_tone,
      expires_at: signalExpires,
    }));

    const intentRows = demoSpecs.map((d) => ({
      user_id: d.id,
      raw_input: d.intent.raw_input,
      inferred_topic: d.intent.inferred_topic,
      pace: d.intent.pace,
      seeking: d.intent.seeking,
      offering: d.intent.offering,
      comfort_tags: d.comfort_tags,
      implicit_need: d.intent.implicit_need,
      icebreaker: d.intent.icebreaker,
      status: 'active',
      expires_at: intentExpires,
    }));

    await supabaseInstance.from('signals').insert(signalRows);
    await supabaseInstance.from('intents').insert(intentRows);
    return { seeded: demoSpecs.length };
  }

  const store = loadLocalStore();
  const demoIds = new Set(demoSpecs.map((d) => d.id));
  store.profiles = store.profiles.filter((p) => !demoIds.has(p.id));
  store.signals = store.signals.filter((s) => !demoIds.has(s.user_id));
  store.intents = store.intents.filter((i) => !demoIds.has(i.user_id));

  for (const d of demoSpecs) {
    store.profiles.push({
      id: d.id,
      display_name: d.display_name,
      handle: d.handle,
      bio: d.bio,
      comfort_tags: d.comfort_tags,
      completed_connections: d.completed_connections,
      created_at: now.toISOString(),
    });
    store.signals.push({
      id: makeUuid(),
      user_id: d.id,
      symbol: d.signal.symbol,
      caption: d.signal.caption,
      accent_tone: d.signal.accent_tone,
      expires_at: signalExpires,
      created_at: now.toISOString(),
    });
    store.intents.push({
      id: makeUuid(),
      user_id: d.id,
      raw_input: d.intent.raw_input,
      inferred_topic: d.intent.inferred_topic,
      pace: d.intent.pace,
      seeking: d.intent.seeking,
      offering: d.intent.offering,
      comfort_tags: d.comfort_tags,
      implicit_need: d.intent.implicit_need,
      icebreaker: d.intent.icebreaker,
      status: 'active',
      expires_at: intentExpires,
      created_at: now.toISOString(),
    });
  }
  saveLocalStore(store);
  return { seeded: demoSpecs.length };
}

export async function fetchActiveIntentsWithProfiles(
  excludeUserId?: string
): Promise<Intent[]> {
  await initBackendClient();

  if (supabaseInstance) {
    let query = supabaseInstance
      .from('intents')
      .select('*, profile:profiles(*)')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(24);
    if (excludeUserId) {
      query = query.neq('user_id', excludeUserId);
    }
    const { data } = await query;
    return ((data as Intent[]) || []).map((i) => ({
      ...i,
      profile: i.profile ? mergeProfileWithMeta(i.profile) : undefined,
    }));
  }

  const store = loadLocalStore();
  return store.intents
    .filter((i) => i.status === 'active' && (!excludeUserId || i.user_id !== excludeUserId))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((i) => {
      const p = store.profiles.find((prof) => prof.id === i.user_id);
      return {
        ...i,
        profile: p ? mergeProfileWithMeta(p) : undefined,
      };
    });
}

export async function fetchCommunityProfiles(excludeUserId?: string): Promise<Profile[]> {
  await initBackendClient();

  if (supabaseInstance) {
    let query = supabaseInstance
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);
    if (excludeUserId) {
      query = query.neq('id', excludeUserId);
    }
    const { data } = await query;
    return ((data as Profile[]) || []).map((p) => mergeProfileWithMeta(p));
  }

  const store = loadLocalStore();
  return store.profiles
    .filter((p) => !excludeUserId || p.id !== excludeUserId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((p) => mergeProfileWithMeta(p));
}
