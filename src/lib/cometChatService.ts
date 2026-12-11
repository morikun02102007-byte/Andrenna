import { CometChat } from '@cometchat/chat-sdk-javascript';
import type {
  Profile,
  SessionMessage,
  SmallGroupMessage,
  SmallGroupRoom,
} from '../types/andrenna';
import {
  SMALL_GROUP_ROOMS,
  fetchPublicConfig,
  fetchSessionMessages,
  fetchSmallGroupMessages,
  sendSessionMessage,
  sendSmallGroupMessage,
  subscribeToSessionMessages,
} from './andrennaService';

export type CometChatConnectionMode = 'live' | 'fallback';

export interface CometChatRuntimeStatus {
  mode: CometChatConnectionMode;
  configured: boolean;
  appId?: string;
  region: string;
  uid?: string;
  statusLabel: string;
}

const CUSTOM_GROUPS_STORAGE_KEY = 'andrenna_cometchat_groups_v1';
const GROUP_BROADCAST_CHANNEL = 'andrenna_cometchat_group_channel';

let sdkInitialized = false;
let currentMode: CometChatConnectionMode = 'fallback';
let currentConfigured = false;
let currentUid: string | undefined;
let currentAppId: string | undefined;
let currentRegion = 'us';

function toCometChatId(rawId: string): string {
  const cleaned = (rawId || 'member')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_');
  return cleaned.slice(0, 64) || 'member';
}

function isNonPlaceholder(value?: string): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (/^MY_|^YOUR_|^PLACEHOLDER/i.test(trimmed)) return false;
  return true;
}

async function resolveCometChatEnv(): Promise<{
  appId: string;
  region: string;
  authKey: string;
  configured: boolean;
}> {
  const pub = await fetchPublicConfig();
  const appId =
    pub.cometChatAppId ||
    (import.meta.env.NEXT_PUBLIC_COMETCHAT_APP_ID as string | undefined) ||
    (import.meta.env.VITE_COMETCHAT_APP_ID as string | undefined) ||
    '';
  const region =
    pub.cometChatRegion ||
    (import.meta.env.NEXT_PUBLIC_COMETCHAT_REGION as string | undefined) ||
    (import.meta.env.VITE_COMETCHAT_REGION as string | undefined) ||
    'us';
  const authKey =
    pub.cometChatAuthKey ||
    (import.meta.env.NEXT_PUBLIC_COMETCHAT_AUTH_KEY as string | undefined) ||
    (import.meta.env.VITE_COMETCHAT_AUTH_KEY as string | undefined) ||
    '';

  const configured =
    isNonPlaceholder(appId) &&
    isNonPlaceholder(region) &&
    isNonPlaceholder(authKey);

  return {
    appId: appId.trim(),
    region: (region || 'us').trim(),
    authKey: authKey.trim(),
    configured,
  };
}

export function getCometChatStatus(): CometChatRuntimeStatus {
  return {
    mode: currentMode,
    configured: currentConfigured,
    appId: currentAppId,
    region: currentRegion,
    uid: currentUid,
    statusLabel:
      currentMode === 'live'
        ? 'CometChat · Đồng bộ trực tiếp'
        : 'CometChat · Chế độ xem trước an toàn',
  };
}

/**
 * Khởi tạo SDK CometChat & tự động đăng nhập phiên người dùng ngay sau khi vào app
 * mà không cần thêm bước xác minh rườm rà.
 * Nếu chưa cấu hình đủ khóa APP_ID / REGION / AUTH_KEY, hệ thống tự chuyển sang
 * chế độ dự phòng an toàn để giao diện vẫn hoạt động mượt mà.
 */
export async function ensureCometChatSession(
  profile: Profile
): Promise<CometChatRuntimeStatus> {
  const uid = toCometChatId(profile.id);
  currentUid = uid;

  try {
    const cfg = await resolveCometChatEnv();
    currentConfigured = cfg.configured;
    currentAppId = cfg.appId || undefined;
    currentRegion = cfg.region || 'us';

    if (!cfg.configured) {
      currentMode = 'fallback';
      return getCometChatStatus();
    }

    if (!sdkInitialized) {
      const appSettings = new CometChat.AppSettingsBuilder()
        .subscribePresenceForAllUsers()
        .setRegion(cfg.region)
        .autoEstablishSocketConnection(true)
        .build();

      await CometChat.init(cfg.appId, appSettings);
      sdkInitialized = true;
    }

    const existing = await CometChat.getLoggedinUser();
    if (existing && existing.getUid() === uid) {
      currentMode = 'live';
      return getCometChatStatus();
    }

    if (existing && existing.getUid() !== uid) {
      await CometChat.logout();
    }

    try {
      await CometChat.login(uid, cfg.authKey);
    } catch (loginErr: unknown) {
      const code =
        typeof loginErr === 'object' && loginErr && 'code' in loginErr
          ? String((loginErr as { code?: unknown }).code || '')
          : '';
      if (code.includes('NOT_FOUND') || code.includes('ERR_UID_NOT_FOUND')) {
        const userObj = new CometChat.User(uid);
        userObj.setName(profile.display_name || profile.handle || 'Thành viên');
        if (profile.avatar_url && profile.avatar_url.startsWith('http')) {
          userObj.setAvatar(profile.avatar_url);
        }
        await CometChat.createUser(userObj, cfg.authKey);
        await CometChat.login(uid, cfg.authKey);
      } else {
        throw loginErr;
      }
    }

    currentMode = 'live';
  } catch (err) {
    console.warn('[CometChat] Chuyển sang chế độ dự phòng an toàn:', err);
    currentMode = 'fallback';
  }

  return getCometChatStatus();
}

export async function logoutCometChatSession(): Promise<void> {
  currentUid = undefined;
  if (!sdkInitialized || currentMode !== 'live') {
    currentMode = 'fallback';
    return;
  }
  try {
    const existing = await CometChat.getLoggedinUser();
    if (existing) {
      await CometChat.logout();
    }
  } catch {
    // Ignore logout failures cleanly
  } finally {
    currentMode = 'fallback';
  }
}

async function ensureCometChatPeerExists(
  partnerId: string,
  partnerName?: string
): Promise<string> {
  const partnerUid = toCometChatId(partnerId);
  if (currentMode !== 'live') return partnerUid;

  try {
    await CometChat.getUser(partnerUid);
  } catch {
    try {
      const cfg = await resolveCometChatEnv();
      if (cfg.configured) {
        const peer = new CometChat.User(partnerUid);
        peer.setName(partnerName || 'Thành viên');
        await CometChat.createUser(peer, cfg.authKey);
      }
    } catch {
      // Peer might already exist or authKey lacks user creation permission
    }
  }
  return partnerUid;
}

export async function fetchCometChatDirectMessages(
  matchId: string,
  partnerId?: string,
  currentUserId?: string
): Promise<SessionMessage[]> {
  const localMessages = await fetchSessionMessages(matchId);

  if (currentMode !== 'live' || !partnerId) {
    return localMessages;
  }

  try {
    const partnerUid = toCometChatId(partnerId);
    const req = new CometChat.MessagesRequestBuilder()
      .setUID(partnerUid)
      .setLimit(50)
      .build();
    const fetched = await req.fetchPrevious();

    const mapped: SessionMessage[] = fetched
      .filter((m) => m instanceof CometChat.TextMessage || m.getType() === 'text')
      .map((m) => {
        const textMsg = m as unknown as CometChat.TextMessage;
        const senderUid = textMsg.getSender()?.getUid() || '';
        const isCurrent =
          currentUserId && senderUid === toCometChatId(currentUserId);
        return {
          id: `cc-${textMsg.getId()}`,
          match_id: matchId,
          sender_id: isCurrent && currentUserId ? currentUserId : partnerId,
          content: textMsg.getText?.() || '',
          created_at: new Date((textMsg.getSentAt() || Date.now() / 1000) * 1000).toISOString(),
        };
      });

    if (mapped.length === 0) return localMessages;

    const merged = [...mapped];
    for (const localMsg of localMessages) {
      const duplicate = merged.some(
        (m) =>
          m.content === localMsg.content &&
          Math.abs(
            new Date(m.created_at).getTime() -
              new Date(localMsg.created_at).getTime()
          ) < 8000
      );
      if (!duplicate) merged.push(localMsg);
    }

    return merged.sort((a, b) => a.created_at.localeCompare(b.created_at));
  } catch {
    return localMessages;
  }
}

export async function sendCometChatDirectMessage(params: {
  matchId: string;
  senderId: string;
  partnerId?: string;
  partnerName?: string;
  content: string;
  intentTags?: string[];
  matchReason?: string;
}): Promise<SessionMessage | null> {
  const text = params.content.trim();
  if (!text) return null;

  // Always persist locally for offline resilience and instant UI updates
  const localSaved = await sendSessionMessage({
    matchId: params.matchId,
    senderId: params.senderId,
    content: text,
  });

  if (currentMode === 'live' && params.partnerId) {
    try {
      const partnerUid = await ensureCometChatPeerExists(
        params.partnerId,
        params.partnerName
      );
      const textMessage = new CometChat.TextMessage(
        partnerUid,
        text,
        CometChat.RECEIVER_TYPE.USER
      );
      if (params.intentTags?.length || params.matchReason) {
        textMessage.setMetadata({
          matchId: params.matchId,
          intentTags: params.intentTags || [],
          matchReason: params.matchReason || '',
        });
      }
      await CometChat.sendMessage(textMessage);
    } catch (err) {
      console.warn('[CometChat] Gửi tin nhắn 1-1 qua SDK gặp lỗi, đã lưu cục bộ:', err);
    }
  }

  return localSaved;
}

export function subscribeCometChatDirectMessages(
  matchId: string,
  partnerId: string | undefined,
  onNewMessage: (msg: SessionMessage) => void
): () => void {
  const unsubLocal = subscribeToSessionMessages(matchId, onNewMessage);

  if (currentMode !== 'live' || !partnerId) {
    return unsubLocal;
  }

  const listenerId = `cc_direct_${matchId}_${Date.now()}`;
  const expectedPartnerUid = toCometChatId(partnerId);

  try {
    CometChat.addMessageListener(
      listenerId,
      new CometChat.MessageListener({
        onTextMessageReceived: (textMsg: CometChat.TextMessage) => {
          const senderUid = textMsg.getSender()?.getUid();
          if (
            textMsg.getReceiverType() === CometChat.RECEIVER_TYPE.USER &&
            senderUid === expectedPartnerUid
          ) {
            onNewMessage({
              id: `cc-${textMsg.getId()}`,
              match_id: matchId,
              sender_id: partnerId,
              content: textMsg.getText() || '',
              created_at: new Date(
                (textMsg.getSentAt() || Date.now() / 1000) * 1000
              ).toISOString(),
            });
          }
        },
      })
    );
  } catch {
    return unsubLocal;
  }

  return () => {
    unsubLocal();
    try {
      CometChat.removeMessageListener(listenerId);
    } catch {
      // Ignore listener removal errors
    }
  };
}

// ==========================================
// SMALL GROUPS (COMETCHAT GROUPS + FALLBACK)
// ==========================================

function loadCustomSmallGroups(): SmallGroupRoom[] {
  try {
    const raw = localStorage.getItem(CUSTOM_GROUPS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SmallGroupRoom[]) : [];
  } catch {
    return [];
  }
}

export function fetchCometChatSmallGroups(): SmallGroupRoom[] {
  const custom = loadCustomSmallGroups();
  const seen = new Set(custom.map((g) => g.id));
  return [...custom, ...SMALL_GROUP_ROOMS.filter((g) => !seen.has(g.id))];
}

export async function createCometChatSmallGroup(params: {
  title: string;
  subtitle: string;
  intentTag: string;
  rhythmLabel?: string;
}): Promise<SmallGroupRoom | null> {
  const title = params.title.trim();
  if (!title) return null;

  const newGroup: SmallGroupRoom = {
    id: `grp-${Date.now().toString(36)}`,
    title,
    subtitle:
      params.subtitle.trim() ||
      'Nhóm nhỏ kết nối nhẹ nhàng theo ý định chung.',
    rhythm_label: params.rhythmLabel?.trim() || 'Nhịp dịu · Ưu tiên chữ',
    intent_tag: params.intentTag || 'Tìm người đồng hành',
    member_count: 1,
  };

  try {
    const existing = loadCustomSmallGroups();
    localStorage.setItem(
      CUSTOM_GROUPS_STORAGE_KEY,
      JSON.stringify([newGroup, ...existing])
    );
  } catch {
    // Ignore quota errors
  }

  if (currentMode === 'live') {
    try {
      const guid = toCometChatId(newGroup.id);
      const group = new CometChat.Group(
        guid,
        newGroup.title,
        CometChat.GROUP_TYPE.PUBLIC,
        ''
      );
      group.setDescription(newGroup.subtitle);
      group.setMetadata({ intentTag: newGroup.intent_tag });
      await CometChat.createGroup(group);
    } catch (err) {
      console.warn('[CometChat] Không thể tạo nhóm trên CometChat, đã lưu cục bộ:', err);
    }
  }

  return newGroup;
}

export async function ensureCometChatGroupJoined(room: SmallGroupRoom): Promise<void> {
  if (currentMode !== 'live') return;
  const guid = toCometChatId(room.id);

  try {
    const existingGroup = await CometChat.getGroup(guid);
    if (!existingGroup.getHasJoined()) {
      await CometChat.joinGroup(guid, CometChat.GroupType.Public, '');
    }
  } catch {
    try {
      const group = new CometChat.Group(
        guid,
        room.title,
        CometChat.GROUP_TYPE.PUBLIC,
        ''
      );
      group.setDescription(room.subtitle);
      if (room.intent_tag) {
        group.setMetadata({ intentTag: room.intent_tag });
      }
      await CometChat.createGroup(group);
    } catch {
      // Ignore if group exists or cannot be joined in preview
    }
  }
}

export async function fetchCometChatGroupMessages(
  room: SmallGroupRoom
): Promise<SmallGroupMessage[]> {
  const localMessages = fetchSmallGroupMessages(room.id);
  if (currentMode !== 'live') {
    return localMessages;
  }

  try {
    await ensureCometChatGroupJoined(room);
    const guid = toCometChatId(room.id);
    const req = new CometChat.MessagesRequestBuilder()
      .setGUID(guid)
      .setLimit(50)
      .build();
    const fetched = await req.fetchPrevious();

    const mapped: SmallGroupMessage[] = fetched
      .filter((m) => m instanceof CometChat.TextMessage || m.getType() === 'text')
      .map((m) => {
        const textMsg = m as unknown as CometChat.TextMessage;
        const sender = textMsg.getSender();
        return {
          id: `cc-grp-${textMsg.getId()}`,
          room_id: room.id,
          sender_id: sender?.getUid() || 'member',
          sender_name: sender?.getName() || 'Thành viên',
          sender_handle: (sender?.getUid() || 'member').slice(0, 18),
          content: textMsg.getText?.() || '',
          created_at: new Date((textMsg.getSentAt() || Date.now() / 1000) * 1000).toISOString(),
        };
      });

    if (mapped.length === 0) return localMessages;

    const merged = [...mapped];
    for (const localMsg of localMessages) {
      const duplicate = merged.some(
        (m) =>
          m.content === localMsg.content &&
          Math.abs(
            new Date(m.created_at).getTime() -
              new Date(localMsg.created_at).getTime()
          ) < 8000
      );
      if (!duplicate) merged.push(localMsg);
    }

    return merged.sort((a, b) => a.created_at.localeCompare(b.created_at));
  } catch {
    return localMessages;
  }
}

export async function sendCometChatGroupMessage(params: {
  room: SmallGroupRoom;
  sender: Profile;
  content: string;
}): Promise<SmallGroupMessage | null> {
  const text = params.content.trim();
  if (!text) return null;

  const saved = sendSmallGroupMessage({
    roomId: params.room.id,
    sender: params.sender,
    content: text,
  });

  if (saved && typeof BroadcastChannel !== 'undefined') {
    try {
      const bc = new BroadcastChannel(GROUP_BROADCAST_CHANNEL);
      bc.postMessage({ type: 'group_message', payload: saved });
      bc.close();
    } catch {
      // Ignore broadcast errors
    }
  }

  if (currentMode === 'live') {
    try {
      await ensureCometChatGroupJoined(params.room);
      const guid = toCometChatId(params.room.id);
      const textMessage = new CometChat.TextMessage(
        guid,
        text,
        CometChat.RECEIVER_TYPE.GROUP
      );
      if (params.room.intent_tag) {
        textMessage.setMetadata({ intentTag: params.room.intent_tag });
      }
      await CometChat.sendMessage(textMessage);
    } catch (err) {
      console.warn('[CometChat] Gửi tin nhóm qua SDK gặp lỗi, đã lưu cục bộ:', err);
    }
  }

  return saved;
}

export function subscribeCometChatGroupMessages(
  roomId: string,
  onNewMessage: (msg: SmallGroupMessage) => void
): () => void {
  const cleanups: Array<() => void> = [];

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const bc = new BroadcastChannel(GROUP_BROADCAST_CHANNEL);
      const handler = (event: MessageEvent) => {
        const data = event.data as { type?: string; payload?: SmallGroupMessage };
        if (data?.type === 'group_message' && data.payload?.room_id === roomId) {
          onNewMessage(data.payload);
        }
      };
      bc.addEventListener('message', handler);
      cleanups.push(() => {
        bc.removeEventListener('message', handler);
        bc.close();
      });
    } catch {
      // Ignore BroadcastChannel errors
    }
  }

  if (currentMode === 'live') {
    const listenerId = `cc_grp_${roomId}_${Date.now()}`;
    const expectedGuid = toCometChatId(roomId);
    try {
      CometChat.addMessageListener(
        listenerId,
        new CometChat.MessageListener({
          onTextMessageReceived: (textMsg: CometChat.TextMessage) => {
            if (
              textMsg.getReceiverType() === CometChat.RECEIVER_TYPE.GROUP &&
              textMsg.getReceiverId() === expectedGuid
            ) {
              const sender = textMsg.getSender();
              onNewMessage({
                id: `cc-grp-${textMsg.getId()}`,
                room_id: roomId,
                sender_id: sender?.getUid() || 'member',
                sender_name: sender?.getName() || 'Thành viên',
                sender_handle: (sender?.getUid() || 'member').slice(0, 18),
                content: textMsg.getText() || '',
                created_at: new Date(
                  (textMsg.getSentAt() || Date.now() / 1000) * 1000
                ).toISOString(),
              });
            }
          },
        })
      );
      cleanups.push(() => {
        try {
          CometChat.removeMessageListener(listenerId);
        } catch {
          // Ignore
        }
      });
    } catch {
      // Ignore
    }
  }

  return () => {
    for (const fn of cleanups) {
      fn();
    }
  };
}
