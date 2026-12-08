import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ChevronLeft, MessageCircle, Send } from 'lucide-react';
import type { IntentMatch, Profile, SessionMessage } from '../types/andrenna';
import {
  fetchSessionMessages,
  sendSessionMessage,
  subscribeToSessionMessages,
} from '../lib/andrennaService';

interface ChatRoomPanelProps {
  currentUser: Profile;
  sessions: IntentMatch[];
  activeSessionId: string | null;
  onSelectSession: (matchId: string | null) => void;
  onCloseSession: (matchId: string) => Promise<void>;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const ChatRoomPanel: React.FC<ChatRoomPanelProps> = ({
  currentUser,
  sessions,
  activeSessionId,
  onSelectSession,
  onCloseSession,
}) => {
  const [messages, setMessages] = useState<SessionMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [closing, setClosing] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;

  useEffect(() => {
    if (!activeSession) {
      setMessages([]);
      return;
    }

    let isCancelled = false;
    setLoadingMessages(true);

    fetchSessionMessages(activeSession.id).then((rows) => {
      if (!isCancelled) {
        setMessages(rows);
        setLoadingMessages(false);
      }
    });

    const unsubscribe = subscribeToSessionMessages(activeSession.id, (newMsg) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === newMsg.id)) return prev;
        return [...prev, newMsg];
      });
    });

    return () => {
      isCancelled = true;
      unsubscribe();
    };
  }, [activeSession?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession || !draft.trim() || sending) return;
    const text = draft.trim();
    setDraft('');
    setSending(true);
    try {
      const sent = await sendSessionMessage({
        matchId: activeSession.id,
        senderId: currentUser.id,
        content: text,
      });
      if (sent) {
        setMessages((prev) =>
          prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]
        );
      }
    } finally {
      setSending(false);
    }
  };

  const handleClose = async () => {
    if (!activeSession || closing) return;
    setClosing(true);
    try {
      await onCloseSession(activeSession.id);
    } finally {
      setClosing(false);
    }
  };

  if (sessions.length === 0) {
    return (
      <div className="w-full max-w-xl mx-auto py-20 text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-[#F4F4F4] mx-auto flex items-center justify-center">
          <MessageCircle className="w-5 h-5 text-neutral-500" />
        </div>
        <h2 className="font-display text-2xl font-semibold text-[#111111]">
          Chưa có cuộc trò chuyện 1-1 nào
        </h2>
        <p className="text-sm text-neutral-500 leading-relaxed">
          Chạm vào một Story hoặc thẻ Intent trong mục Khám phá, hoặc hỏi AI Assistant để kết nối cùng người hợp tần số.
        </p>
      </div>
    );
  }

  const resolvedActive = activeSession || sessions[0];
  const icebreakerText =
    resolvedActive?.partner_intent?.icebreaker ||
    'Không cần vội—hôm nay có điều gì nhỏ khiến bạn thấy dễ chịu không?';

  return (
    <div className="w-full max-w-6xl mx-auto flex-1 flex flex-col md:flex-row gap-6 min-h-0">
      {/* Session List */}
      <div
        className={`${
          activeSessionId ? 'hidden md:flex' : 'flex'
        } md:w-72 shrink-0 flex-col gap-2 overflow-y-auto calm-scroll`}
      >
        <div className="text-xs text-neutral-400 px-2 pb-1 tabular-nums">
          Phiên trò chuyện 1-1 ({sessions.length})
        </div>
        {sessions.map((session) => {
          const isSelected = resolvedActive?.id === session.id;
          return (
            <button
              key={session.id}
              type="button"
              onClick={() => onSelectSession(session.id)}
              className={`w-full text-left rounded-3xl p-4 transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#111111] text-white'
                  : 'bg-[#F7F7F7] hover:bg-[#EFEFEF] text-[#111111]'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display font-semibold text-base truncate">
                  {session.partner?.display_name || 'Thành viên'}
                </span>
                <span
                  className={`text-xs tabular-nums shrink-0 ${
                    isSelected ? 'text-neutral-300' : 'text-neutral-400'
                  }`}
                >
                  {session.match_score}%
                </span>
              </div>
              <div
                className={`mt-0.5 text-xs truncate ${
                  isSelected ? 'text-neutral-300' : 'text-neutral-500'
                }`}
              >
                @{session.partner?.handle || 'member'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Realtime Thread */}
      {resolvedActive && (
        <div
          className={`${
            activeSessionId ? 'flex' : 'hidden md:flex'
          } flex-1 flex-col min-h-0 bg-[#F9F9F9] rounded-3xl p-4 sm:p-6`}
        >
          {/* Minimal Room Top Bar */}
          <div className="flex items-center justify-between gap-3 pb-4 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => onSelectSession(null)}
                aria-label="Quay lại danh sách chat"
                className="md:hidden w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#111111] shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <div className="font-display font-semibold text-lg text-[#111111] truncate">
                  {resolvedActive.partner?.display_name || 'Thành viên'}
                </div>
                <div className="text-xs text-neutral-400 truncate">
                  @{resolvedActive.partner?.handle || 'member'}
                  {resolvedActive.partner?.comfort_tags?.length
                    ? ` · ${resolvedActive.partner.comfort_tags.slice(0, 2).join(' · ')}`
                    : ''}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              disabled={closing}
              className="min-h-[40px] px-4 py-2 rounded-full bg-white hover:bg-neutral-100 text-xs font-medium text-[#111111] inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{closing ? 'Đang đóng...' : 'Đóng phiên'}</span>
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto calm-scroll space-y-3 py-2">
            <div className="rounded-2xl bg-white p-4 space-y-2">
              <div className="text-[11px] text-neutral-400">
                Gợi ý mở lời · Nhịp độ nhẹ nhàng
              </div>
              <p className="text-xs text-neutral-600 leading-relaxed">
                “{icebreakerText}”
              </p>
              {messages.length === 0 && (
                <button
                  type="button"
                  onClick={() => setDraft(icebreakerText)}
                  className="text-xs font-medium text-[#111111] underline underline-offset-4 cursor-pointer"
                >
                  Dùng câu mở lời này
                </button>
              )}
            </div>

            {loadingMessages ? (
              <div className="py-10 text-center text-xs text-neutral-400">
                Đang tải tin nhắn...
              </div>
            ) : messages.length === 0 ? (
              <div className="py-10 text-center text-xs text-neutral-400">
                Hãy gửi lời chào khi bạn thấy sẵn sàng. Ở đây không ai giục bạn trả lời đâu.
              </div>
            ) : (
              messages.map((msg) => {
                const isOwn = msg.sender_id === currentUser.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[82%] rounded-3xl px-4 py-3 text-sm leading-relaxed ${
                        isOwn
                          ? 'bg-[#111111] text-white'
                          : 'bg-white text-[#111111]'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">
                        {msg.content}
                      </p>
                    </div>
                    <span className="mt-1 px-2 text-[11px] text-neutral-400 tabular-nums">
                      {formatTime(msg.created_at)}
                    </span>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSend}
            className="pt-3 shrink-0 flex items-center gap-2"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Viết tin nhắn nhẹ nhàng..."
              className="flex-1 min-h-[48px] rounded-full bg-white px-5 py-3 text-sm text-[#111111] placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-[#111111]/20"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              aria-label="Gửi tin nhắn"
              className="w-12 h-12 rounded-full bg-[#111111] hover:bg-neutral-800 text-white flex items-center justify-center transition-colors disabled:opacity-30 shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
