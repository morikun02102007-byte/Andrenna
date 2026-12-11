import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  ExtendedProfileMeta,
  Intent,
  IntentMatch,
  LegalConsentRecord,
  MatchCandidate,
  Profile,
  SavedSpaceItem,
  SessionMessage,
  Signal,
  SlowLetter,
  SmallGroupMessage,
  SmallGroupRoom,
  StoryPayload,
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
const CLERK_EMAIL_MAP_KEY = 'andrenna_clerk_email_map_v1';
const BROADCAST_CHANNEL_NAME = 'andrenna_realtime_channel';
const DEMO_PURGE_FLAG_KEY = 'andrenna_demo_purged_v1';

const LEGACY_DEMO_USER_IDS = new Set([
  '11111111-1111-4111-8111-111111111101',
  '11111111-1111-4111-8111-111111111102',
  '11111111-1111-4111-8111-111111111103',
  '11111111-1111-4111-8111-111111111104',
  '11111111-1111-4111-8111-111111111105',
  '11111111-1111-4111-8111-111111111106',
]);

function isDemoUserId(userId?: string | null): boolean {
  return Boolean(userId && LEGACY_DEMO_USER_IDS.has(userId));
}

export interface PublicAppConfig {
  supabaseUrl: string;
  supabasePublishableKey: string;
  clerkPublishableKey: string;
  cometChatAppId?: string;
  cometChatRegion?: string;
  cometChatAuthKey?: string;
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
    const store: LocalStore = {
      accounts: parsed.accounts ?? [],
      profiles: parsed.profiles ?? [],
      signals: parsed.signals ?? [],
      intents: parsed.intents ?? [],
      intent_matches: parsed.intent_matches ?? [],
      session_messages: parsed.session_messages ?? [],
    };

    if (!localStorage.getItem(DEMO_PURGE_FLAG_KEY)) {
      const cleaned: LocalStore = {
        accounts: store.accounts.filter((a) => !isDemoUserId(a.id)),
        profiles: store.profiles.filter((p) => !isDemoUserId(p.id)),
        signals: store.signals.filter((s) => !isDemoUserId(s.user_id)),
        intents: store.intents.filter((i) => !isDemoUserId(i.user_id)),
        intent_matches: store.intent_matches.filter(
          (m) => !isDemoUserId(m.user_a_id) && !isDemoUserId(m.user_b_id)
        ),
        session_messages: store.session_messages.filter(
          (m) => !isDemoUserId(m.sender_id)
        ),
      };
      localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(cleaned));
      localStorage.setItem(DEMO_PURGE_FLAG_KEY, '1');
      return cleaned;
    }

    return store;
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

function loadClerkEmailMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(CLERK_EMAIL_MAP_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function saveClerkEmailMapping(email: string, userId: string): void {
  const clean = email.trim().toLowerCase();
  if (!clean || !userId) return;
  try {
    const map = loadClerkEmailMap();
    map[clean] = userId;
    localStorage.setItem(CLERK_EMAIL_MAP_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

function hashEmailToId(email: string): string {
  const clean = email.trim().toLowerCase();
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < clean.length; i += 1) {
    const code = clean.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `user_pw_${part1}${part2}`;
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
  let cometChatAppId =
    (import.meta.env.NEXT_PUBLIC_COMETCHAT_APP_ID as string | undefined) ||
    (import.meta.env.VITE_COMETCHAT_APP_ID as string | undefined) ||
    '';
  let cometChatRegion =
    (import.meta.env.NEXT_PUBLIC_COMETCHAT_REGION as string | undefined) ||
    (import.meta.env.VITE_COMETCHAT_REGION as string | undefined) ||
    'us';
  let cometChatAuthKey =
    (import.meta.env.NEXT_PUBLIC_COMETCHAT_AUTH_KEY as string | undefined) ||
    (import.meta.env.VITE_COMETCHAT_AUTH_KEY as string | undefined) ||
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
      if (!cometChatAppId && cfg.cometChatAppId) {
        cometChatAppId = cfg.cometChatAppId;
      }
      if (cfg.cometChatRegion) {
        cometChatRegion = cfg.cometChatRegion;
      }
      if (!cometChatAuthKey && cfg.cometChatAuthKey) {
        cometChatAuthKey = cfg.cometChatAuthKey;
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
    cometChatAppId:
      cometChatAppId !== 'MY_COMETCHAT_APP_ID' ? cometChatAppId : '',
    cometChatRegion: cometChatRegion || 'us',
    cometChatAuthKey:
      cometChatAuthKey !== 'MY_COMETCHAT_AUTH_KEY' ? cometChatAuthKey : '',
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
  if (email && clerkUser.id) {
    saveClerkEmailMapping(email, clerkUser.id);
  }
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

function cacheProfileInLocalStore(store: LocalStore, profile: Profile): void {
  const idx = store.profiles.findIndex((p) => p.id === profile.id);
  if (idx >= 0) {
    store.profiles[idx] = profile;
  } else {
    store.profiles.push(profile);
  }
  saveLocalStore(store);
}

/**
 * Completes a password-verified sign-in directly into the app without requiring
 * secondary device-trust/email OTP verification on login.
 */
export async function completeVerifiedPasswordSignIn(params: {
  email: string;
  userData?: {
    firstName?: string | null;
    lastName?: string | null;
    imageUrl?: string | null;
  } | null;
}): Promise<Profile> {
  await initBackendClient();
  const cleanEmail = params.email.trim().toLowerCase();
  const emailMap = loadClerkEmailMap();
  const store = loadLocalStore();
  const localAccount = store.accounts.find((a) => a.email === cleanEmail);
  const candidateId = emailMap[cleanEmail] || localAccount?.id || hashEmailToId(cleanEmail);

  const firstName = (params.userData?.firstName || '').trim();
  const lastName = (params.userData?.lastName || '').trim();
  const emailLocalPart = cleanEmail.split('@')[0] || 'Thành viên';
  const fallbackDisplayName =
    `${firstName} ${lastName}`.trim() || emailLocalPart;

  if (supabaseInstance) {
    const { data: byMappedId } = await supabaseInstance
      .from('profiles')
      .select('*')
      .eq('id', candidateId)
      .maybeSingle();

    if (byMappedId) {
      const merged = mergeProfileWithMeta(byMappedId as Profile);
      saveClerkEmailMapping(cleanEmail, merged.id);
      saveUserMeta(merged.id, merged);
      cacheProfileInLocalStore(store, merged);
      localStorage.setItem(LOCAL_SESSION_KEY, merged.id);
      return merged;
    }

    if (firstName && lastName) {
      const { data: byName } = await supabaseInstance
        .from('profiles')
        .select('*')
        .eq('first_name', firstName)
        .eq('last_name', lastName)
        .limit(1)
        .maybeSingle();

      if (byName) {
        const merged = mergeProfileWithMeta(byName as Profile);
        saveClerkEmailMapping(cleanEmail, merged.id);
        saveUserMeta(merged.id, merged);
        cacheProfileInLocalStore(store, merged);
        localStorage.setItem(LOCAL_SESSION_KEY, merged.id);
        return merged;
      }
    }
  }

  const existingLocalProfile = store.profiles.find((p) => p.id === candidateId);
  if (existingLocalProfile) {
    const merged = mergeProfileWithMeta(existingLocalProfile);
    saveClerkEmailMapping(cleanEmail, merged.id);
    saveUserMeta(merged.id, merged);
    localStorage.setItem(LOCAL_SESSION_KEY, merged.id);
    return merged;
  }

  const nowIso = new Date().toISOString();
  const localMeta = loadMetaMap()[candidateId] || {};
  const defaultConsent: LegalConsentRecord = localMeta.legal_consent || {
    terms_version: CURRENT_TERMS_VERSION,
    privacy_version: CURRENT_PRIVACY_VERSION,
    accepted_at: nowIso,
    source: 'signup',
  };

  const createdProfile: Profile = {
    id: candidateId,
    display_name: fallbackDisplayName,
    handle: slugifyVietnameseHandle(
      firstName || emailLocalPart,
      lastName,
      candidateId
    ),
    bio: '',
    comfort_tags: ['Ưu tiên nhắn tin', 'Không gian an toàn'],
    completed_connections: 0,
    created_at: nowIso,
    first_name: firstName || localMeta.first_name || '',
    last_name: lastName || localMeta.last_name || '',
    birth_date: localMeta.birth_date || '',
    gender: localMeta.gender || 'prefer_not_to_say',
    avatar_url:
      localMeta.avatar_url || params.userData?.imageUrl || 'preset:mono-1',
    cover_url: localMeta.cover_url || 'preset:cover-1',
    cover_position: localMeta.cover_position || 'center',
    onboarding_completed: localMeta.onboarding_completed ?? true,
    legal_consent: defaultConsent,
    legal_consent_history: localMeta.legal_consent_history || [defaultConsent],
  };

  saveClerkEmailMapping(cleanEmail, createdProfile.id);
  saveUserMeta(createdProfile.id, createdProfile);

  if (supabaseInstance) {
    const { data: inserted } = await supabaseInstance
      .from('profiles')
      .upsert({
        ...createdProfile,
        updated_at: nowIso,
      })
      .select()
      .maybeSingle();

    if (inserted) {
      const merged = mergeProfileWithMeta(inserted as Profile);
      cacheProfileInLocalStore(store, merged);
      localStorage.setItem(LOCAL_SESSION_KEY, merged.id);
      return merged;
    }
  }

  cacheProfileInLocalStore(store, createdProfile);
  localStorage.setItem(LOCAL_SESSION_KEY, createdProfile.id);
  return mergeProfileWithMeta(createdProfile);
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
  if (found) {
    return mergeProfileWithMeta(found);
  }
  if (supabaseInstance) {
    const { data } = await supabaseInstance
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (data) {
      const merged = mergeProfileWithMeta(data as Profile);
      cacheProfileInLocalStore(store, merged);
      return merged;
    }
  }
  return null;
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

export interface SavedAccountSummary {
  id: string;
  email: string;
  profile: Profile;
}

export function listLocalAccounts(): SavedAccountSummary[] {
  const store = loadLocalStore();
  return store.profiles
    .filter((p) => !isDemoUserId(p.id))
    .map((p) => {
      const account = store.accounts.find((a) => a.id === p.id);
      return {
        id: p.id,
        email: account?.email || '',
        profile: mergeProfileWithMeta(p),
      };
    });
}

export async function switchLocalAccount(userId: string): Promise<Profile | null> {
  await initBackendClient();
  const store = loadLocalStore();
  const found = store.profiles.find((p) => p.id === userId);
  if (!found) return null;
  localStorage.setItem(LOCAL_SESSION_KEY, found.id);
  return mergeProfileWithMeta(found);
}

export function removeLocalAccountFromDevice(userId: string): void {
  const activeId = localStorage.getItem(LOCAL_SESSION_KEY);
  if (activeId === userId) return;
  const store = loadLocalStore();
  const cleaned: LocalStore = {
    ...store,
    accounts: store.accounts.filter((a) => a.id !== userId),
    profiles: store.profiles.filter((p) => p.id !== userId),
  };
  saveLocalStore(cleaned);
}

// --- Persistent Profile Updates (Supabase + Clerk metadata + local cache) ---

export async function updateProfile(
  profileId: string,
  updates: Partial<Pick<Profile, 'display_name' | 'handle' | 'bio' | 'comfort_tags'>> &
    ExtendedProfileMeta,
  clerkUser?: ClerkUserLike | null
): Promise<Profile | null> {
  await initBackendClient();

  const nowIso = new Date().toISOString();
  const dbFields: Record<string, unknown> = { updated_at: nowIso };
  if (updates.display_name !== undefined) dbFields.display_name = updates.display_name;
  if (updates.handle !== undefined) {
    const cleanHandle = updates.handle
      .trim()
      .toLowerCase()
      .replace(/^@+/, '')
      .replace(/[^a-z0-9_]/g, '');
    if (cleanHandle.length >= 2) {
      dbFields.handle = cleanHandle;
    }
  }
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
      if (dbFields.handle !== undefined) coreFields.handle = dbFields.handle;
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

const STORY_MEDIA_MAP_KEY = 'andrenna_story_media_v1';

function loadStoryMediaMap(): Record<string, StoryPayload> {
  try {
    const raw = localStorage.getItem(STORY_MEDIA_MAP_KEY);
    return raw ? (JSON.parse(raw) as Record<string, StoryPayload>) : {};
  } catch {
    return {};
  }
}

function saveStoryMediaForSignal(signalId: string, storyData?: StoryPayload): void {
  if (!storyData) return;
  try {
    const map = loadStoryMediaMap();
    map[signalId] = storyData;
    localStorage.setItem(STORY_MEDIA_MAP_KEY, JSON.stringify(map));
  } catch {
    // Prune stale entries if storage quota is near full and retry once
    try {
      const store = loadLocalStore();
      const activeIds = new Set(store.signals.map((s) => s.id));
      const map = loadStoryMediaMap();
      const pruned: Record<string, StoryPayload> = {};
      for (const [k, v] of Object.entries(map)) {
        if (activeIds.has(k)) pruned[k] = v;
      }
      pruned[signalId] = storyData;
      localStorage.setItem(STORY_MEDIA_MAP_KEY, JSON.stringify(pruned));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export async function fetchActiveSignals(): Promise<Signal[]> {
  await initBackendClient();
  const nowIso = new Date().toISOString();
  const storyMap = loadStoryMediaMap();

  const store = loadLocalStore();
  const localSignals = store.signals
    .filter((s) => s.expires_at > nowIso && !isDemoUserId(s.user_id))
    .map((s) => {
      const p = store.profiles.find((prof) => prof.id === s.user_id);
      return {
        ...s,
        profile: s.profile || (p ? mergeProfileWithMeta(p) : undefined),
        story_data: s.story_data || storyMap[s.id],
      };
    });

  if (supabaseInstance) {
    try {
      const { data, error } = await supabaseInstance
        .from('signals')
        .select('*, profile:profiles(*)')
        .gt('expires_at', nowIso)
        .order('created_at', { ascending: false })
        .limit(30);

      if (!error && Array.isArray(data)) {
        const remoteSignals = (data as Signal[])
          .filter((s) => !isDemoUserId(s.user_id))
          .map((s) => ({
            ...s,
            profile: s.profile ? mergeProfileWithMeta(s.profile) : undefined,
            story_data: s.story_data || storyMap[s.id],
          }));
        const remoteIds = new Set(remoteSignals.map((s) => s.id));
        const merged = [
          ...remoteSignals,
          ...localSignals.filter((s) => !remoteIds.has(s.id)),
        ];
        return merged.sort((a, b) => b.created_at.localeCompare(a.created_at));
      }
    } catch {
      // Fall back to local signals cleanly
    }
  }

  return localSignals.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function createSignal(params: {
  userId: string;
  symbol: string;
  caption: string;
  accentTone: string;
  storyData?: StoryPayload;
  profile?: Profile;
}): Promise<Signal | null> {
  await initBackendClient();
  const now = new Date();
  const nowIso = now.toISOString();
  const expiresAt = new Date(now.getTime() + 12 * 60 * 60 * 1000).toISOString();

  if (supabaseInstance) {
    try {
      const { data, error } = await supabaseInstance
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

      if (!error && data) {
        const sig = data as Signal;
        if (params.storyData) {
          saveStoryMediaForSignal(sig.id, params.storyData);
        }
        return {
          ...sig,
          profile: sig.profile ? mergeProfileWithMeta(sig.profile) : params.profile,
          story_data: params.storyData,
        };
      }
    } catch {
      // Fall through to persistent local storage so signal creation always succeeds
    }
  }

  const store = loadLocalStore();
  // Prune expired local signals to keep storage clean
  store.signals = store.signals.filter((s) => s.expires_at > nowIso);

  const p =
    params.profile ||
    store.profiles.find((prof) => prof.id === params.userId);
  const resolvedProfile = p ? mergeProfileWithMeta(p) : undefined;

  const signal: Signal = {
    id: makeUuid(),
    user_id: params.userId,
    symbol: params.symbol,
    caption: params.caption.trim(),
    accent_tone: params.accentTone,
    expires_at: expiresAt,
    created_at: nowIso,
    story_data: params.storyData,
    profile: resolvedProfile,
  };
  if (params.storyData) {
    saveStoryMediaForSignal(signal.id, params.storyData);
  }
  store.signals.unshift(signal);
  saveLocalStore(store);
  return signal;
}

export async function deleteSignal(
  signalId: string,
  userId: string
): Promise<void> {
  await initBackendClient();
  if (supabaseInstance) {
    try {
      await supabaseInstance
        .from('signals')
        .delete()
        .eq('id', signalId)
        .eq('user_id', userId);
    } catch {
      // Ignore remote delete error and still remove locally
    }
  }

  const store = loadLocalStore();
  store.signals = store.signals.filter(
    (s) => !(s.id === signalId && s.user_id === userId)
  );
  saveLocalStore(store);

  try {
    const map = loadStoryMediaMap();
    if (map[signalId]) {
      delete map[signalId];
      localStorage.setItem(STORY_MEDIA_MAP_KEY, JSON.stringify(map));
    }
  } catch {
    // Ignore storage error
  }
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
    otherIntents = ((data as Intent[]) || [])
      .filter((i) => !isDemoUserId(i.user_id))
      .map((i) => ({
        ...i,
        profile: i.profile ? mergeProfileWithMeta(i.profile) : undefined,
      }));
  } else {
    const store = loadLocalStore();
    otherIntents = store.intents
      .filter(
        (i) =>
          i.user_id !== userProfile.id &&
          i.status === 'active' &&
          !isDemoUserId(i.user_id)
      )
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

  // Also include compatible real registered community members who haven't opened a separate intent yet
  if (candidates.length < 5) {
    const communityMembers = await fetchCommunityProfiles(userProfile.id);
    for (const member of communityMembers) {
      if (seenUsers.has(member.id)) continue;
      seenUsers.add(member.id);
      const syntheticIntent: Intent = {
        id: '',
        user_id: member.id,
        raw_input: member.bio || 'Thành viên cùng tần số trên ANDRENNA',
        inferred_topic: member.bio
          ? member.bio.slice(0, 72)
          : 'Kết nối nhẹ nhàng qua văn bản',
        pace: 'gentle',
        seeking: ['trò chuyện tôn trọng', 'nhịp độ chậm rãi'],
        offering: ['sự lắng nghe chân thành'],
        comfort_tags: member.comfort_tags || [],
        implicit_need: member.bio || 'Yêu thích không gian yên tĩnh và trò chuyện 1-1 không áp lực.',
        icebreaker: `Chào ${member.display_name}, mình thấy nhịp giao tiếp của tụi mình khá hợp nhau. Hôm nay của bạn thế nào?`,
        status: 'active',
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        created_at: member.created_at,
      };
      const scored = scoreComplementarity(userProfile, userIntent, member, syntheticIntent);
      candidates.push({
        ...scored,
        intent: { ...scored.intent, id: '' },
      });
      if (candidates.length >= 5) break;
    }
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
  intentTags?: string[];
  initialMessage?: string;
  partnerHint?: {
    display_name: string;
    handle: string;
    bio?: string;
    comfort_tags?: string[];
  };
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
            params.matchReason || 'Kết nối nhẹ nhàng từ Intent Search Engine.',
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

  if (
    params.partnerHint &&
    !store.profiles.some((p) => p.id === params.partnerId)
  ) {
    const nowIso = new Date().toISOString();
    const syntheticProfile: Profile = {
      id: params.partnerId,
      handle: params.partnerHint.handle || 'thanhvien',
      display_name: params.partnerHint.display_name || 'Thành viên',
      bio:
        params.partnerHint.bio ||
        'Kết nối nhẹ nhàng theo ý định qua văn bản trên ANDRENNA.',
      comfort_tags: params.partnerHint.comfort_tags || ['Ưu tiên nhắn tin'],
      onboarding_completed: true,
      completed_connections: 0,
      created_at: nowIso,
    };
    store.profiles.push(syntheticProfile);
    saveLocalStore(store);
  }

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
        params.matchReason || 'Kết nối nhẹ nhàng từ Intent Search Engine.',
      intent_tags: params.intentTags?.filter(Boolean),
      status: 'active',
      created_at: new Date().toISOString(),
    };
    store.intent_matches.unshift(match);
    saveLocalStore(store);
  } else if (params.intentTags?.length || params.matchReason) {
    const mergedTags = Array.from(
      new Set([...(match.intent_tags || []), ...(params.intentTags || [])])
    ).filter(Boolean);
    match.intent_tags = mergedTags.length > 0 ? mergedTags : match.intent_tags;
    if (params.matchReason) {
      match.match_reason = params.matchReason;
    }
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
    return ((data as Intent[]) || [])
      .filter((i) => !isDemoUserId(i.user_id))
      .map((i) => ({
        ...i,
        profile: i.profile ? mergeProfileWithMeta(i.profile) : undefined,
      }));
  }

  const store = loadLocalStore();
  return store.intents
    .filter(
      (i) =>
        i.status === 'active' &&
        !isDemoUserId(i.user_id) &&
        (!excludeUserId || i.user_id !== excludeUserId)
    )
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
    return ((data as Profile[]) || [])
      .filter((p) => !isDemoUserId(p.id))
      .map((p) => mergeProfileWithMeta(p));
  }

  const store = loadLocalStore();
  return store.profiles
    .filter((p) => !isDemoUserId(p.id) && (!excludeUserId || p.id !== excludeUserId))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((p) => mergeProfileWithMeta(p));
}

// --- Feature Universe inside AI Assistant: Small Group Rooms, Slow Letters, Saved Spaces ---

const SMALL_GROUP_STORAGE_KEY = 'andrenna_small_groups_v1';
const SLOW_LETTERS_STORAGE_KEY = 'andrenna_slow_letters_v1';
const SAVED_SPACES_STORAGE_KEY = 'andrenna_saved_spaces_v1';

export const SMALL_GROUP_ROOMS: SmallGroupRoom[] = [
  {
    id: 'quiet-life',
    title: 'Góc nhỏ cùng nhịp sống',
    subtitle: 'Trò chuyện ngắn nhẹ nhàng về ngày hôm nay, không ồn ào.',
    rhythm_label: 'Nhịp dịu · Ưu tiên chữ',
    intent_tag: 'Cần sự yên tĩnh / chữa lành',
    member_count: 14,
  },
  {
    id: 'silent-cowork',
    title: 'Học & làm việc im lặng',
    subtitle: 'Nhắn mục tiêu đầu giờ rồi tự tập trung làm việc riêng.',
    rhythm_label: 'Tập trung · Không áp lực',
    intent_tag: 'Tìm người đồng hành',
    member_count: 22,
  },
  {
    id: 'minimal-collab',
    title: 'Sáng tạo & Collab tối giản',
    subtitle: 'Trao đổi ý tưởng, góp ý gu thẩm mỹ hoặc tìm bạn làm dự án nhỏ.',
    rhythm_label: 'Rõ ràng · Tôn trọng nhịp riêng',
    intent_tag: 'Kết nối cộng đồng / collab',
    member_count: 11,
  },
  {
    id: 'safe-harbor',
    title: 'Hòa nhập & Lắng nghe',
    subtitle: 'Không gian an toàn cho người hướng nội, LGBTQ+ và người khiếm thính.',
    rhythm_label: 'Không phán xét · An toàn',
    intent_tag: 'Nhu cầu đời sống',
    member_count: 18,
  },
];

export function fetchSmallGroupMessages(roomId: string): SmallGroupMessage[] {
  try {
    const raw = localStorage.getItem(SMALL_GROUP_STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as SmallGroupMessage[]) : [];
    return list
      .filter((m) => m.room_id === roomId)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  } catch {
    return [];
  }
}

export function sendSmallGroupMessage(params: {
  roomId: string;
  sender: Profile;
  content: string;
}): SmallGroupMessage | null {
  const text = params.content.trim();
  if (!text) return null;
  const entry: SmallGroupMessage = {
    id: makeUuid(),
    room_id: params.roomId,
    sender_id: params.sender.id,
    sender_name: params.sender.display_name,
    sender_handle: params.sender.handle,
    content: text,
    created_at: new Date().toISOString(),
  };
  try {
    const raw = localStorage.getItem(SMALL_GROUP_STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as SmallGroupMessage[]) : [];
    list.push(entry);
    localStorage.setItem(SMALL_GROUP_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
  return entry;
}

export function fetchSlowLetters(): SlowLetter[] {
  try {
    const raw = localStorage.getItem(SLOW_LETTERS_STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as SlowLetter[]) : [];
    return list.sort((a, b) => b.created_at.localeCompare(a.created_at));
  } catch {
    return [];
  }
}

export function createSlowLetter(params: {
  author: Profile;
  title: string;
  content: string;
  moodLabel: string;
  paceLabel: string;
}): SlowLetter | null {
  const title = params.title.trim();
  const content = params.content.trim();
  if (!title || !content) return null;
  const entry: SlowLetter = {
    id: makeUuid(),
    author_id: params.author.id,
    author_name: params.author.display_name,
    title,
    content,
    mood_label: params.moodLabel || 'Tĩnh lặng',
    pace_label: params.paceLabel || 'Nhịp chậm 12h–24h',
    created_at: new Date().toISOString(),
  };
  try {
    const existing = fetchSlowLetters();
    localStorage.setItem(SLOW_LETTERS_STORAGE_KEY, JSON.stringify([entry, ...existing]));
  } catch {
    // Ignore storage quota errors
  }
  return entry;
}

export function fetchSavedSpaces(userId: string): SavedSpaceItem[] {
  try {
    const raw = localStorage.getItem(SAVED_SPACES_STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as SavedSpaceItem[]) : [];
    return list
      .filter((item) => item.user_id === userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  } catch {
    return [];
  }
}

export function saveSpaceItem(params: {
  userId: string;
  kind: 'note' | 'image';
  title: string;
  content: string;
  imageUrl?: string;
}): SavedSpaceItem | null {
  const title = params.title.trim();
  const content = params.content.trim();
  if (!title && !content && !params.imageUrl) return null;
  const entry: SavedSpaceItem = {
    id: makeUuid(),
    user_id: params.userId,
    kind: params.kind,
    title: title || 'Khoảnh khắc lưu giữ',
    content,
    image_url: params.imageUrl,
    created_at: new Date().toISOString(),
  };
  try {
    const raw = localStorage.getItem(SAVED_SPACES_STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as SavedSpaceItem[]) : [];
    localStorage.setItem(SAVED_SPACES_STORAGE_KEY, JSON.stringify([entry, ...list]));
  } catch {
    // Ignore storage quota errors
  }
  return entry;
}

export function deleteSavedSpaceItem(itemId: string): void {
  try {
    const raw = localStorage.getItem(SAVED_SPACES_STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as SavedSpaceItem[]) : [];
    localStorage.setItem(
      SAVED_SPACES_STORAGE_KEY,
      JSON.stringify(list.filter((i) => i.id !== itemId))
    );
  } catch {
    // Ignore storage quota errors
  }
}
