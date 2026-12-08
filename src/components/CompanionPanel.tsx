import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Compass, Send, Users } from 'lucide-react';
import type { CompanionMessage, MatchCandidate, Profile } from '../types/andrenna';

interface CompanionPanelProps {
  currentUser: Profile;
  messages: CompanionMessage[];
  loadingReply: boolean;
  onSendMessage: (text: string, forceMatch?: boolean) => Promise<void>;
  onStartChat: (candidate: MatchCandidate) => Promise<void>;
  onSeedDemo: () => Promise<void>;
  seeding: boolean;
}

export const CompanionPanel: React.FC<CompanionPanelProps> = ({
  currentUser,
  messages,
  loadingReply,
  onSendMessage,
  onStartChat,
  onSeedDemo,
  seeding,
}) => {
  const [input, setInput] = useState('');
  const [startingId, setStartingId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loadingReply]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loadingReply) return;
    const text = input.trim();
    setInput('');
    await onSendMessage(text, false);
  };

  const handleFindMatches = async () => {
    if (loadingReply) return;
    const promptText = input.trim()
      ? input.trim()
      : 'Giúp mình tìm vài người bạn cùng tần số, nhịp độ nhẹ nhàng để trò chuyện 1-1 nhé.';
    setInput('');
    await onSendMessage(promptText, true);
  };

  const handleStart = async (candidate: MatchCandidate) => {
    setStartingId(candidate.profile.id);
    try {
      await onStartChat(candidate);
    } finally {
      setStartingId(null);
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto flex-1 flex flex-col min-h-0">
      {/* Scrollable Conversation */}
      <div className="flex-1 overflow-y-auto calm-scroll py-2 space-y-6">
        {messages.map((msg) => (
          <div key={msg.id} className="space-y-4">
            <div
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-3xl px-5 py-3.5 text-[15px] leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                    : 'bg-[#F6F6F6] text-[#111111] dark:bg-[#161616] dark:text-[#F5F5F5]'
                }`}
              >
                {msg.role === 'assistant' && msg.inferred_topic && (
                  <div className="mb-1.5 text-xs text-neutral-400 dark:text-neutral-500">
                    Intent ghi nhận ·{' '}
                    <span className="text-[#111111] dark:text-[#F5F5F5] font-medium">
                      {msg.inferred_topic}
                    </span>
                  </div>
                )}
                <p className="whitespace-pre-wrap">{msg.content}</p>
              </div>
            </div>

            {/* Kindred Match Cards */}
            {msg.matches && msg.matches.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                {msg.matches.map((candidate) => (
                  <div
                    key={candidate.profile.id}
                    className="rounded-3xl bg-[#F6F6F6] dark:bg-[#161616] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
                          {candidate.profile.display_name}
                        </span>
                        <span className="text-xs font-medium text-[#111111] dark:text-[#F5F5F5] tabular-nums shrink-0">
                          {candidate.match_score}% phù hợp
                        </span>
                      </div>

                      <div className="text-xs text-neutral-400 dark:text-neutral-500">
                        @{candidate.profile.handle}
                        {candidate.profile.comfort_tags.length > 0
                          ? ` · ${candidate.profile.comfort_tags.slice(0, 3).join(' · ')}`
                          : ''}
                      </div>

                      <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed pt-1">
                        {candidate.match_reason}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={startingId === candidate.profile.id}
                      onClick={() => handleStart(candidate)}
                      className="min-h-[42px] px-4 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <span>
                        {startingId === candidate.profile.id
                          ? 'Đang mở...'
                          : 'Nhắn 1-1 ngay'}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {msg.matches && msg.matches.length === 0 && msg.inferred_topic && (
              <div className="rounded-3xl bg-[#F6F6F6] dark:bg-[#161616] p-5 space-y-3">
                <p className="text-sm text-neutral-600 dark:text-neutral-300">
                  Hiện chưa có thành viên nào khác mở Intent. Bạn có thể tạo 6 thành viên mẫu để thử tính năng gợi ý cùng tần số ngay.
                </p>
                <button
                  type="button"
                  onClick={onSeedDemo}
                  disabled={seeding}
                  className="min-h-[42px] px-4 py-2 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-medium inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>{seeding ? 'Đang tạo...' : 'Tạo 6 thành viên mẫu'}</span>
                </button>
              </div>
            )}
          </div>
        ))}

        {loadingReply && (
          <div className="flex justify-start">
            <div className="rounded-3xl bg-[#F6F6F6] dark:bg-[#161616] px-5 py-3.5 text-sm text-neutral-400 dark:text-neutral-500">
              Đang lắng nghe thật dịu dàng...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Bottom Composer */}
      <div className="pt-4 shrink-0 space-y-3 bg-white dark:bg-[#0B0B0B]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-neutral-400 dark:text-neutral-500 truncate">
            {currentUser.display_name} · Tiếng Việt hoặc English
          </span>
          <button
            type="button"
            onClick={handleFindMatches}
            disabled={loadingReply}
            className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-[#F4F4F4] hover:bg-[#111111] hover:text-white dark:bg-[#1C1C1C] dark:hover:bg-[#F5F5F5] dark:hover:text-[#111111] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Tìm người cùng tần số</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Chia sẻ một suy nghĩ hoặc kiểu người bạn muốn trò chuyện..."
            className="flex-1 min-h-[48px] rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] px-5 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#ECECEC] dark:focus:bg-[#242424] transition-colors"
          />
          <button
            type="submit"
            disabled={loadingReply || !input.trim()}
            aria-label="Gửi cho AI Assistant"
            className="w-12 h-12 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] flex items-center justify-center transition-colors disabled:opacity-30 shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
