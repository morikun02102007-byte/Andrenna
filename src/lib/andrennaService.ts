import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  Intent,
  IntentMatch,
  MatchCandidate,
  Profile,
  SessionMessage,
  Signal,
} from '../types/andrenna';

const LOCAL_STORE_KEY = 'andrenna_local_store_v1';
const LOCAL_SESSION_KEY = 'andrenna_local_auth_v1';
const BROADCAST_CHANNEL_NAME = 'andrenna_realtime_channel';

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

let supabaseInstance: SupabaseClient | null = null;
let configLoaded = false;
let resolvedMode: 'supabase' | 'local' = 'local';

export async function initBackendClient(): Promise<'supabase' | 'local'> {
  if (configLoaded) return resolvedMode;

  let url =
    (import.meta.env.NEXT_PUBLIC_SUPABASE_URL as string | undefined) ||
    (import.meta.env.VITE_SUPABASE_URL as string | undefined) ||
    '';
  let key =
    (import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
    (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
    (import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string | undefined) ||
    (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
    '';

  if (!url || !key) {
    try {
      const res = await fetch('/api/public-config');
      if (res.ok) {
        const cfg = (await res.json()) as {
          supabaseUrl?: string;
          supabasePublishableKey?: string;
        };
        url = cfg.supabaseUrl || '';
        key = cfg.supabasePublishableKey || '';
      }
    } catch {
      // Fall back to local mode cleanly
    }
  }

  if (
    url &&
    key &&
    url !== 'MY_SUPABASE_URL' &&
    key !== 'MY_SUPABASE_PUBLISHABLE_KEY' &&
    key !== 'MY_SUPABASE_ANON_KEY' &&
    url.startsWith('http')
  ) {
    supabaseInstance = createClient(url, key);
    resolvedMode = 'supabase';
  } else {
    resolvedMode = 'local';
  }

  configLoaded = true;
  return resolvedMode;
}

export function getBackendMode(): 'supabase' | 'local' {
  return resolvedMode;
}

export async function getCurrentSessionProfile(): Promise<Profile | null> {
  await initBackendClient();

  if (supabaseInstance) {
    const {
      data: { session },
    } = await supabaseInstance.auth.getSession();
    if (!session?.user) return null;

    const { data: profile } = await supabaseInstance
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .maybeSingle();

    if (profile) return profile as Profile;

    const meta = session.user.user_metadata || {};
    const fallbackHandle =
      (meta.handle as string | undefined) ||
      `quiet_${session.user.id.slice(0, 6)}`;
    const newProfile: Profile = {
      id: session.user.id,
      display_name: (meta.display_name as string | undefined) || 'Quiet Member',
      handle: fallbackHandle.replace(/^@/, ''),
      bio: '',
      comfort_tags: Array.isArray(meta.comfort_tags)
        ? (meta.comfort_tags as string[])
        : ['Text-First', 'Safe Space'],
      completed_connections: 0,
      created_at: new Date().toISOString(),
    };
    const { data: inserted } = await supabaseInstance
      .from('profiles')
      .upsert(newProfile)
      .select()
      .single();
    return (inserted as Profile) || newProfile;
  }

  const userId = localStorage.getItem(LOCAL_SESSION_KEY);
  if (!userId) return null;
  const store = loadLocalStore();
  return store.profiles.find((p) => p.id === userId) || null;
}

export async function signUpMember(params: {
  displayName: string;
  handle: string;
  email: string;
  password: string;
  comfortTags: string[];
}): Promise<{ profile?: Profile; error?: string }> {
  await initBackendClient();
  const cleanHandle = params.handle.trim().replace(/^@+/, '').toLowerCase();
  const cleanName = params.displayName.trim();
  const cleanEmail = params.email.trim().toLowerCase();

  if (!cleanName || !cleanHandle || !cleanEmail || params.password.length < 6) {
    return {
      error: 'Please provide a display name, handle, valid email, and password (6+ characters).',
    };
  }

  if (supabaseInstance) {
    const { data: existingHandle, error: handleErr } = await supabaseInstance
      .from('profiles')
      .select('id')
      .eq('handle', cleanHandle)
      .maybeSingle();

    if (handleErr) {
      if (handleErr.message.includes('schema cache') || handleErr.message.includes('public.profiles')) {
        return {
          error:
            "Supabase chưa có bảng 'public.profiles' hoặc chưa reload schema cache. Hãy chạy toàn bộ file supabase/schema.sql trong Supabase SQL Editor (bao gồm dòng NOTIFY pgrst, 'reload schema';) rồi thử lại.",
        };
      }
      return { error: handleErr.message };
    }

    if (existingHandle) {
      return { error: `@${cleanHandle} is already taken. Try another gentle handle.` };
    }

    const { data, error } = await supabaseInstance.auth.signUp({
      email: cleanEmail,
      password: params.password,
      options: {
        data: {
          display_name: cleanName,
          handle: cleanHandle,
          comfort_tags: params.comfortTags,
        },
      },
    });

    if (error) return { error: error.message };
    if (!data.user) {
      return { error: 'Account created. Please check your email to confirm before signing in.' };
    }

    const profileRow: Profile = {
      id: data.user.id,
      display_name: cleanName,
      handle: cleanHandle,
      bio: '',
      comfort_tags: params.comfortTags.length > 0 ? params.comfortTags : ['Text-First', 'Safe Space'],
      completed_connections: 0,
      created_at: new Date().toISOString(),
    };

    const { data: upserted, error: profileErr } = await supabaseInstance
      .from('profiles')
      .upsert(profileRow)
      .select()
      .single();

    if (profileErr) {
      if (profileErr.message.includes('schema cache') || profileErr.message.includes('public.profiles')) {
        return {
          error:
            "Supabase chưa tìm thấy bảng 'public.profiles' trong schema cache. Hãy chạy supabase/schema.sql trong Supabase SQL Editor và chạy: NOTIFY pgrst, 'reload schema';",
        };
      }
      return { error: profileErr.message };
    }
    return { profile: upserted as Profile };
  }

  const store = loadLocalStore();
  if (store.accounts.some((a) => a.email === cleanEmail)) {
    return { error: 'An account with this email already exists.' };
  }
  if (store.profiles.some((p) => p.handle.toLowerCase() === cleanHandle)) {
    return { error: `@${cleanHandle} is already taken. Please pick another handle.` };
  }

  const id = makeUuid();
  store.accounts.push({ id, email: cleanEmail, password: params.password });
  const profile: Profile = {
    id,
    display_name: cleanName,
    handle: cleanHandle,
    bio: '',
    comfort_tags: params.comfortTags.length > 0 ? params.comfortTags : ['Text-First', 'Safe Space'],
    completed_connections: 0,
    created_at: new Date().toISOString(),
  };
  store.profiles.push(profile);
  saveLocalStore(store);
  localStorage.setItem(LOCAL_SESSION_KEY, id);
  return { profile };
}

export async function signInMember(params: {
  email: string;
  password: string;
}): Promise<{ profile?: Profile; error?: string }> {
  await initBackendClient();
  const cleanEmail = params.email.trim().toLowerCase();

  if (supabaseInstance) {
    const { data, error } = await supabaseInstance.auth.signInWithPassword({
      email: cleanEmail,
      password: params.password,
    });
    if (error) return { error: error.message };
    if (!data.user) return { error: 'Unable to sign in.' };

    const profile = await getCurrentSessionProfile();
    if (!profile) return { error: 'Profile record not found.' };
    return { profile };
  }

  const store = loadLocalStore();
  const account = store.accounts.find(
    (a) => a.email === cleanEmail && a.password === params.password
  );
  if (!account) {
    return { error: 'Invalid email or password.' };
  }
  const profile = store.profiles.find((p) => p.id === account.id);
  if (!profile) return { error: 'Profile not found.' };
  localStorage.setItem(LOCAL_SESSION_KEY, profile.id);
  return { profile };
}

export async function signOutMember(): Promise<void> {
  await initBackendClient();
  if (supabaseInstance) {
    await supabaseInstance.auth.signOut();
    return;
  }
  localStorage.removeItem(LOCAL_SESSION_KEY);
}

export async function updateProfile(
  profileId: string,
  updates: Partial<Pick<Profile, 'display_name' | 'bio' | 'comfort_tags'>>
): Promise<Profile | null> {
  await initBackendClient();
  if (supabaseInstance) {
    const { data } = await supabaseInstance
      .from('profiles')
      .update(updates)
      .eq('id', profileId)
      .select()
      .single();
    return (data as Profile) || null;
  }

  const store = loadLocalStore();
  const idx = store.profiles.findIndex((p) => p.id === profileId);
  if (idx === -1) return null;
  store.profiles[idx] = { ...store.profiles[idx], ...updates };
  saveLocalStore(store);
  return store.profiles[idx];
}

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
    return (data as Signal[]) || [];
  }

  const store = loadLocalStore();
  return store.signals
    .filter((s) => s.expires_at > nowIso)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((s) => ({
      ...s,
      profile: store.profiles.find((p) => p.id === s.user_id),
    }));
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
    return (data as Signal) || null;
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
  return {
    ...signal,
    profile: store.profiles.find((p) => p.id === params.userId),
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
  let score = 64 + Math.min(sharedTags.length * 8, 22);

  const userSeekingText = (userIntent?.seeking || []).join(' ').toLowerCase();
  const candOfferingText = (candidateIntent.offering || []).join(' ').toLowerCase();
  const candSeekingText = (candidateIntent.seeking || []).join(' ').toLowerCase();
  const userOfferingText = (userIntent?.offering || []).join(' ').toLowerCase();

  let complementNote = '';
  if (
    userSeekingText &&
    candOfferingText &&
    userSeekingText.split(/\s+/).some((w) => w.length > 3 && candOfferingText.includes(w))
  ) {
    score += 7;
    complementNote = `They naturally offer ${candidateIntent.offering.slice(0, 2).join(' & ')}`;
  } else if (
    candSeekingText &&
    userOfferingText &&
    candSeekingText.split(/\s+/).some((w) => w.length > 3 && userOfferingText.includes(w))
  ) {
    score += 6;
    complementNote = `Your presence complements what they are seeking (${candidateIntent.seeking.slice(0, 2).join(', ')})`;
  } else if (candidateIntent.offering.length > 0) {
    complementNote = `Brings ${candidateIntent.offering.slice(0, 2).join(' and ')} around "${candidateIntent.inferred_topic || 'quiet connection'}"`;
  } else {
    complementNote = `Shares a ${candidateIntent.pace} pace and calm text-first space`;
  }

  if (userIntent?.pace && userIntent.pace === candidateIntent.pace) {
    score += 4;
  }

  const clampedScore = Math.min(98, Math.max(68, score));
  const tagSummary =
    sharedTags.length > 0
      ? `Shared comfort: ${sharedTags.slice(0, 3).join(', ')}. `
      : '';

  return {
    profile: candidateProfile,
    intent: candidateIntent,
    match_score: clampedScore,
    match_reason: `${tagSummary}${complementNote}.`,
    icebreaker:
      candidateIntent.icebreaker ||
      userIntent?.icebreaker ||
      `Hi ${candidateProfile.display_name}, I resonated with your gentle pace. How is your day going?`,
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
    otherIntents = (data as Intent[]) || [];
  } else {
    const store = loadLocalStore();
    otherIntents = store.intents
      .filter((i) => i.user_id !== userProfile.id && i.status === 'active')
      .map((i) => ({
        ...i,
        profile: store.profiles.find((p) => p.id === i.user_id),
      }));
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
            params.matchReason || 'Started from a gentle Signal or Kindred Match.',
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
        params.matchReason || 'Started from a gentle Signal or Kindred Match.',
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
  return { ...match, partner, partner_intent: partnerIntent || null };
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
      ((partners as Profile[]) || []).map((p) => [p.id, p])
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
      return {
        ...m,
        partner: store.profiles.find((p) => p.id === partnerId),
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

    const nextCount = ((profile as { completed_connections?: number })?.completed_connections ?? 0) + 1;

    await supabaseInstance
      .from('profiles')
      .update({ completed_connections: nextCount })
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
      bio: 'Quiet tea drinker who enjoys slow, thoughtful written exchanges without small-talk pressure.',
      comfort_tags: ['Quiet / Introvert', 'Text-First', 'Slow Pace'],
      completed_connections: 4,
      signal: {
        symbol: '☕',
        caption: 'Brewing oolong tea tonight and reading short essays. Happy to chat gently via text.',
        accent_tone: '#FACC15',
      },
      intent: {
        raw_input: 'Looking for someone calm to trade quiet reflections or listen without rushing.',
        inferred_topic: 'Unhurried late-evening reflections & tea',
        pace: 'slow',
        seeking: ['calm presence', 'slow replies', 'honest listening'],
        offering: ['patient listening', 'warm encouragement', 'quiet company'],
        implicit_need: 'Values silence between messages as much as words.',
        icebreaker: 'No rush at all—what kind of quiet moment helps you unwind after a long day?',
      },
    },
    {
      id: '11111111-1111-4111-8111-111111111102',
      display_name: 'Hải Đăng',
      handle: 'haidang',
      bio: 'Deaf graphic designer. Text is my natural voice—always glad to meet kind, observant people.',
      comfort_tags: ['Deaf / Mute Friendly', 'Text-First', 'Safe Space'],
      completed_connections: 6,
      signal: {
        symbol: '⌘',
        caption: 'Sketching poster layouts in silence. Text-first chats welcome anytime.',
        accent_tone: '#111111',
      },
      intent: {
        raw_input: 'Would love a text-first creative friend who appreciates visual details and zero voice calls.',
        inferred_topic: 'Visual design, lettering & text-first friendship',
        pace: 'gentle',
        seeking: ['text-first clarity', 'creative curiosity', 'respectful pacing'],
        offering: ['thoughtful feedback', 'design perspective', 'clear written chat'],
        implicit_need: 'Feels most at home where text is treated as complete, equal communication.',
        icebreaker: 'Hi! Since text is my primary way of connecting, what is something visually calming you noticed today?',
      },
    },
    {
      id: '11111111-1111-4111-8111-111111111103',
      display_name: 'Linh Chi',
      handle: 'linhchi',
      bio: 'Queer illustrator & night owl. Creating a gentle corner free from offline expectations.',
      comfort_tags: ['LGBTQ+', 'Safe Space', 'Night Owl'],
      completed_connections: 5,
      signal: {
        symbol: '☾',
        caption: 'Up late listening to ambient piano. Here if anyone needs a judgment-free ear.',
        accent_tone: '#EAB308',
      },
      intent: {
        raw_input: 'Seeking a supportive LGBTQ+-friendly chat about music, identity, or just surviving the week.',
        inferred_topic: 'Safe late-night queer companionship & ambient music',
        pace: 'gentle',
        seeking: ['safe space', 'affirming warmth', 'night-owl company'],
        offering: ['judgment-free listening', 'music recs', 'gentle empathy'],
        implicit_need: 'Needs a warm space where being yourself never requires explaining.',
        icebreaker: 'Hey night owl—what track or sound feels like a safe blanket to you right now?',
      },
    },
    {
      id: '11111111-1111-4111-8111-111111111104',
      display_name: 'Soren',
      handle: 'soren_quiet',
      bio: 'Introverted developer who gets drained in noisy rooms but thrives in calm 1-on-1 conversations.',
      comfort_tags: ['Quiet / Introvert', 'Slow Pace', 'Night Owl'],
      completed_connections: 3,
      signal: {
        symbol: '◌',
        caption: 'Quiet co-working night. Happy to check in gently every hour or so.',
        accent_tone: '#737373',
      },
      intent: {
        raw_input: 'Wanting low-pressure parallel company while working or reading late at night.',
        inferred_topic: 'Parallel quiet co-working & low-pressure check-ins',
        pace: 'slow',
        seeking: ['parallel company', 'zero social pressure', 'quiet encouragement'],
        offering: ['steady accountability', 'calm text check-ins', 'thoughtful questions'],
        implicit_need: 'Wants gentle companionship without feeling watched or evaluated.',
        icebreaker: 'I am working quietly over here too—what small task or chapter are you keeping company with tonight?',
      },
    },
    {
      id: '11111111-1111-4111-8111-111111111105',
      display_name: 'Mai Thảo',
      handle: 'maithao',
      bio: 'Bilingual listener (Tiếng Việt / English). Always happy to hold space for quiet hearts.',
      comfort_tags: ['LGBTQ+', 'Text-First', 'Safe Space'],
      completed_connections: 8,
      signal: {
        symbol: '✦',
        caption: 'Hôm nay trời dịu mát. Nếu bạn cần một người lắng nghe nhẹ nhàng, cứ nhắn nhé.',
        accent_tone: '#FACC15',
      },
      intent: {
        raw_input: 'Mình muốn lắng nghe và chia sẻ nhẹ nhàng với những bạn hay thấy lạc lõng ngoài đời thực.',
        inferred_topic: 'Lắng nghe thấu cảm & chia sẻ song ngữ nhẹ nhàng',
        pace: 'gentle',
        seeking: ['authentic stories', 'kindness', 'gentle honesty'],
        offering: ['empathetic listening', 'bilingual support', 'calm reassurance'],
        implicit_need: 'Brings grounded warmth for anyone feeling misunderstood offline.',
        icebreaker: 'Chào bạn, hôm nay có điều gì nhỏ khiến bạn mỉm cười hoặc muốn trút bỏ không?',
      },
    },
    {
      id: '11111111-1111-4111-8111-111111111106',
      display_name: 'Noah',
      handle: 'noah_text',
      bio: 'Non-speaking writer who loves poetry, rainy afternoons, and unhurried text conversations.',
      comfort_tags: ['Deaf / Mute Friendly', 'Text-First', 'Quiet / Introvert'],
      completed_connections: 2,
      signal: {
        symbol: '✧',
        caption: 'Writing short poems by the window. Text replies take their own gentle time here.',
        accent_tone: '#FACC15',
      },
      intent: {
        raw_input: 'Looking for someone who enjoys exchanging thoughtful paragraphs about books, nature, or feelings.',
        inferred_topic: 'Poetry, quiet observations & unhurried paragraphs',
        pace: 'slow',
        seeking: ['thoughtful writing', 'patience', 'deaf/mute friendly pace'],
        offering: ['poetic reflections', 'deep reading', 'warm consistency'],
        implicit_need: 'Thrives in unhurried written dialogue where every sentence is read carefully.',
        icebreaker: 'No need to rush—what is a small detail from your surroundings right now that feels peaceful?',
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

    // Remove older seeded signals/intents for these IDs to avoid clutter on re-seed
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
    return (data as Intent[]) || [];
  }

  const store = loadLocalStore();
  return store.intents
    .filter((i) => i.status === 'active' && (!excludeUserId || i.user_id !== excludeUserId))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((i) => ({
      ...i,
      profile: store.profiles.find((p) => p.id === i.user_id),
    }));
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
    return (data as Profile[]) || [];
  }

  const store = loadLocalStore();
  return store.profiles
    .filter((p) => !excludeUserId || p.id !== excludeUserId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

