import type {
  AndrennaModeId,
  CompanionMessage,
  PrivateConversationSession,
} from '../types/andrenna';

const STORAGE_PREFIX = 'andrenna_private_chats_v1_';
const MAX_SAVED_CONVERSATIONS = 40;

function getStorageKey(userId: string): string {
  return `${STORAGE_PREFIX}${userId}`;
}

export function loadPrivateConversations(
  userId: string
): PrivateConversationSession[] {
  if (typeof window === 'undefined' || !userId) return [];
  try {
    const raw = window.localStorage.getItem(getStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PrivateConversationSession =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as PrivateConversationSession).id === 'string' &&
        Array.isArray((item as PrivateConversationSession).messages)
    );
  } catch {
    return [];
  }
}

export function savePrivateConversations(
  userId: string,
  conversations: PrivateConversationSession[]
): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    const nonEmpty = conversations
      .filter((c) => c.messages.length > 0)
      .slice(0, MAX_SAVED_CONVERSATIONS);
    window.localStorage.setItem(getStorageKey(userId), JSON.stringify(nonEmpty));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function deriveConversationTitle(messages: CompanionMessage[]): string {
  const firstUser = messages.find((m) => m.role === 'user' && m.content.trim());
  if (!firstUser) return 'Cuộc trò chuyện mới';
  const clean = firstUser.content.trim().replace(/\s+/g, ' ');
  return clean.length > 46 ? `${clean.slice(0, 44).trim()}…` : clean;
}

export function createPrivateConversationId(): string {
  return `priv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function upsertConversationInList(
  list: PrivateConversationSession[],
  params: {
    id: string;
    difyConversationId?: string | null;
    messages: CompanionMessage[];
    modelId: AndrennaModeId;
    reasoningEnabled: boolean;
    customTitle?: string;
  }
): PrivateConversationSession[] {
  const now = new Date().toISOString();
  const existing = list.find((c) => c.id === params.id);
  const title =
    params.customTitle?.trim() ||
    (existing?.title && existing.title !== 'Cuộc trò chuyện mới'
      ? existing.title
      : deriveConversationTitle(params.messages));

  const updated: PrivateConversationSession = {
    id: params.id,
    dify_conversation_id:
      params.difyConversationId !== undefined
        ? params.difyConversationId
        : existing?.dify_conversation_id ?? null,
    title,
    created_at: existing?.created_at || now,
    updated_at: now,
    model_id: params.modelId,
    reasoning_enabled: params.reasoningEnabled,
    messages: params.messages,
  };

  const remaining = list.filter((c) => c.id !== params.id);
  return [updated, ...remaining].slice(0, MAX_SAVED_CONVERSATIONS);
}

export function formatConversationDate(iso: string): string {
  try {
    const d = new Date(iso);
    const now = new Date();
    const sameDay =
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear();
    if (sameDay) {
      return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  } catch {
    return '';
  }
}
