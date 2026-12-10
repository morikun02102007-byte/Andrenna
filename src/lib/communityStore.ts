import type {
  CommunityCircleMessage,
  CommunityDraft,
  CustomCommunity,
  Profile,
} from '../types/andrenna';

const CUSTOM_COMMUNITIES_KEY = 'andrenna_custom_communities_v1';
const COMMUNITY_MESSAGES_KEY = 'andrenna_community_circle_messages_v1';

export function loadCustomCommunities(): CustomCommunity[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_COMMUNITIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CustomCommunity =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as CustomCommunity).id === 'string' &&
        typeof (item as CustomCommunity).title === 'string'
    );
  } catch {
    return [];
  }
}

function saveCustomCommunities(items: CustomCommunity[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_COMMUNITIES_KEY, JSON.stringify(items.slice(0, 60)));
  } catch {
    // Ignore storage quota errors
  }
}

export function createCustomCommunity(
  draft: CommunityDraft,
  creator: Profile,
  sourceLabel?: string
): CustomCommunity {
  const newItem: CustomCommunity = {
    ...draft,
    id: `comm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    created_by: creator.id,
    creator_name: creator.display_name || 'Thành viên',
    creator_handle: creator.handle || 'thanhvien',
    ai_model_used: sourceLabel || 'Cộng đồng tự tạo',
    member_count: 1 + (draft.invited_members?.length || 0),
    invite_code: draft.invite_code || Math.random().toString(36).slice(2, 8).toUpperCase(),
    created_at: new Date().toISOString(),
  };
  const existing = loadCustomCommunities();
  saveCustomCommunities([newItem, ...existing]);
  return newItem;
}

export function inviteMemberToCommunity(
  communityId: string,
  memberId: string
): CustomCommunity[] {
  const existing = loadCustomCommunities();
  const next = existing.map((comm) => {
    if (comm.id !== communityId) return comm;
    const currentInvited = comm.invited_members || [];
    if (currentInvited.includes(memberId)) return comm;
    const nextInvited = [...currentInvited, memberId];
    return {
      ...comm,
      invited_members: nextInvited,
      member_count: Math.max(1, (comm.member_count || 1) + 1),
    };
  });
  saveCustomCommunities(next);
  return next;
}

export function deleteCustomCommunity(communityId: string, requesterId: string): CustomCommunity[] {
  const existing = loadCustomCommunities();
  const next = existing.filter(
    (c) => !(c.id === communityId && c.created_by === requesterId)
  );
  saveCustomCommunities(next);
  return next;
}

export function loadCommunityCircleMessages(communityId: string): CommunityCircleMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(COMMUNITY_MESSAGES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Record<string, CommunityCircleMessage[]>;
    const list = parsed?.[communityId];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function appendCommunityCircleMessage(
  communityId: string,
  sender: Profile,
  content: string
): CommunityCircleMessage[] {
  const trimmed = content.trim();
  if (!trimmed) return loadCommunityCircleMessages(communityId);

  let allMessages: Record<string, CommunityCircleMessage[]> = {};
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(COMMUNITY_MESSAGES_KEY);
      if (raw) {
        allMessages = (JSON.parse(raw) as Record<string, CommunityCircleMessage[]>) || {};
      }
    } catch {
      allMessages = {};
    }
  }

  const nextList: CommunityCircleMessage[] = [
    ...(Array.isArray(allMessages[communityId]) ? allMessages[communityId] : []),
    {
      id: `cmsg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      community_id: communityId,
      sender_id: sender.id,
      sender_name: sender.display_name || 'Thành viên',
      sender_handle: sender.handle || 'thanhvien',
      content: trimmed,
      created_at: new Date().toISOString(),
    },
  ].slice(-80);

  allMessages[communityId] = nextList;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(COMMUNITY_MESSAGES_KEY, JSON.stringify(allMessages));
    } catch {
      // Ignore quota errors
    }
  }
  return nextList;
}
