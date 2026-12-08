import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Plus, Send, Users, X } from 'lucide-react';
import {
  SIGNAL_SYMBOLS,
  type Intent,
  type Profile,
  type Signal,
} from '../types/andrenna';
import { createSignal } from '../lib/andrennaService';
import { MinimalArt } from './MinimalArt';

interface DiscoverViewProps {
  currentUser: Profile;
  signals: Signal[];
  intents: Intent[];
  searchQuery: string;
  onSignalCreated: (signal: Signal) => void;
  onStartChatWithMember: (
    partnerId: string,
    reason: string,
    initialMessage?: string
  ) => Promise<void>;
  onOpenAssistant: () => void;
  onSeedDemo: () => Promise<void>;
  seeding: boolean;
}

type FilterKey =
  | 'all'
  | 'signals'
  | 'intents'
  | 'Ưu tiên nhắn tin'
  | 'Hướng nội / Yên tĩnh'
  | 'LGBTQ+'
  | 'Thân thiện Khiếm thính';

function formatHoursLeft(expiresAt: string): string {
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return 'sắp hết hạn';
  return `còn ${Math.max(1, Math.ceil(diff / (1000 * 60 * 60)))} giờ`;
}

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  currentUser,
  signals,
  intents,
  searchQuery,
  onSignalCreated,
  onStartChatWithMember,
  onOpenAssistant,
  onSeedDemo,
  seeding,
}) => {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [composeOpen, setComposeOpen] = useState(false);
  const [symbol, setSymbol] = useState<string>(SIGNAL_SYMBOLS[0]);
  const [caption, setCaption] = useState('');
  const [posting, setPosting] = useState(false);

  const [inspectedCard, setInspectedCard] = useState<{
    kind: 'signal' | 'intent';
    userId: string;
    displayName: string;
    handle: string;
    symbol?: string;
    title?: string;
    body: string;
    tags: string[];
    meta: string;
    icebreaker?: string | null;
  } | null>(null);

  const [directReply, setDirectReply] = useState('');
  const [sendingChat, setSendingChat] = useState(false);

  const handlePostSignal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caption.trim() || posting) return;
    setPosting(true);
    try {
      const created = await createSignal({
        userId: currentUser.id,
        symbol,
        caption,
        accentTone: '#111111',
      });
      if (created) {
        onSignalCreated(created);
        setCaption('');
        setComposeOpen(false);
      }
    } finally {
      setPosting(false);
    }
  };

  const handleSendDirect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectedCard || sendingChat) return;
    setSendingChat(true);
    try {
      await onStartChatWithMember(
        inspectedCard.userId,
        inspectedCard.title
          ? `Kết nối qua chủ đề "${inspectedCard.title}"`
          : 'Mở lời nhẹ nhàng từ Story 12 giờ.',
        directReply.trim() || undefined
      );
      setDirectReply('');
      setInspectedCard(null);
    } finally {
      setSendingChat(false);
    }
  };

  const masonryItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const sigItems = signals.map((s, idx) => ({
      id: `sig-${s.id}`,
      kind: 'signal' as const,
      userId: s.user_id,
      displayName: s.profile?.display_name || 'Thành viên',
      handle: s.profile?.handle || 'member',
      symbol: s.symbol || '✦',
      title: undefined,
      body: s.caption,
      tags: s.profile?.comfort_tags || [],
      meta: `Story · ${formatHoursLeft(s.expires_at)}`,
      artVariant: idx % 3 === 0 ? ((idx % 4) as 0 | 1 | 2 | 3) : null,
      icebreaker: null as string | null,
    }));

    const intentItems = intents.map((i, idx) => ({
      id: `intent-${i.id}`,
      kind: 'intent' as const,
      userId: i.user_id,
      displayName: i.profile?.display_name || 'Thành viên',
      handle: i.profile?.handle || 'member',
      symbol: undefined,
      title: i.inferred_topic || 'Kết nối nhẹ nhàng',
      body: i.implicit_need || i.raw_input,
      tags: i.comfort_tags?.length ? i.comfort_tags : i.profile?.comfort_tags || [],
      meta: `Intent · nhịp ${i.pace === 'slow' ? 'chậm' : 'dịu nhẹ'}`,
      artVariant: idx % 2 === 1 ? (((idx + 1) % 4) as 0 | 1 | 2 | 3) : null,
      icebreaker: i.icebreaker,
    }));

    const combined = [...sigItems, ...intentItems];

    return combined.filter((item) => {
      if (filter === 'signals' && item.kind !== 'signal') return false;
      if (filter === 'intents' && item.kind !== 'intent') return false;
      if (
        filter !== 'all' &&
        filter !== 'signals' &&
        filter !== 'intents' &&
        !item.tags.includes(filter)
      ) {
        return false;
      }

      if (!q) return true;
      const haystack = [
        item.displayName,
        item.handle,
        item.title || '',
        item.body,
        item.tags.join(' '),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [signals, intents, filter, searchQuery]);

  const filterOptions: Array<{ key: FilterKey; label: string }> = [
    { key: 'all', label: 'Tất cả' },
    { key: 'signals', label: 'Stories' },
    { key: 'intents', label: 'Intent' },
    { key: 'Ưu tiên nhắn tin', label: 'Ưu tiên chữ' },
    { key: 'Hướng nội / Yên tĩnh', label: 'Hướng nội' },
    { key: 'LGBTQ+', label: 'LGBTQ+' },
    { key: 'Thân thiện Khiếm thính', label: 'Khiếm thính' },
  ];

  return (
    <div className="w-full max-w-7xl mx-auto space-y-8">
      {/* Stories (12h Signals) Strip */}
      <section aria-label="Stories 12 giờ" className="space-y-3">
        <div className="flex items-center gap-4 overflow-x-auto no-scrollbar py-1">
          <button
            type="button"
            onClick={() => setComposeOpen(true)}
            className="flex flex-col items-center gap-2 shrink-0 group cursor-pointer focus:outline-none"
          >
            <span className="w-14 h-14 rounded-full bg-[#F2F2F2] group-hover:bg-[#111111] group-hover:text-white dark:bg-[#1C1C1C] dark:group-hover:bg-[#F5F5F5] dark:group-hover:text-[#111111] text-[#111111] dark:text-[#F5F5F5] flex items-center justify-center transition-colors">
              <Plus className="w-5 h-5" />
            </span>
            <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 group-hover:text-[#111111] dark:group-hover:text-[#F5F5F5] whitespace-nowrap">
              Đăng Story
            </span>
          </button>

          {signals.map((sig) => {
            const name = sig.profile?.display_name || 'Thành viên';
            const first = name.split(' ')[0];
            return (
              <button
                key={sig.id}
                type="button"
                onClick={() => {
                  setInspectedCard({
                    kind: 'signal',
                    userId: sig.user_id,
                    displayName: name,
                    handle: sig.profile?.handle || 'member',
                    symbol: sig.symbol || '✦',
                    body: sig.caption,
                    tags: sig.profile?.comfort_tags || [],
                    meta: `Story 12 giờ · ${formatHoursLeft(sig.expires_at)}`,
                    icebreaker: null,
                  });
                  setDirectReply('');
                }}
                className="flex flex-col items-center gap-2 shrink-0 max-w-[68px] group cursor-pointer focus:outline-none"
              >
                <span className="w-14 h-14 rounded-full bg-[#F7F7F7] group-hover:bg-[#111111] group-hover:text-white dark:bg-[#161616] dark:group-hover:bg-[#F5F5F5] dark:group-hover:text-[#111111] text-[#111111] dark:text-[#F5F5F5] flex items-center justify-center text-lg transition-colors">
                  {sig.symbol || '✦'}
                </span>
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400 group-hover:text-[#111111] dark:group-hover:text-[#F5F5F5] truncate w-full text-center">
                  {sig.user_id === currentUser.id ? 'Bạn' : first}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Minimal Typography Filter Bar */}
      <div className="flex items-center gap-5 overflow-x-auto no-scrollbar pb-1">
        {filterOptions.map((opt) => {
          const active = filter === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setFilter(opt.key)}
              className={`text-sm whitespace-nowrap shrink-0 pb-1 transition-colors cursor-pointer ${
                active
                  ? 'font-semibold text-[#111111] dark:text-[#F5F5F5] underline underline-offset-8 decoration-2'
                  : 'text-neutral-400 dark:text-neutral-500 hover:text-[#111111] dark:hover:text-[#F5F5F5]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Pinterest-Inspired Masonry Canvas */}
      {masonryItems.length === 0 ? (
        <div className="py-16 px-6 rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] text-center space-y-4 max-w-xl mx-auto">
          <h2 className="font-display text-2xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
            Không gian yên tĩnh đang chờ tín hiệu đầu tiên
          </h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
            Đăng một Story 12 giờ, trò chuyện với AI Assistant để tìm người cùng tần số, hoặc tạo 6 thành viên mẫu để khám phá bảng thẻ ngay.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setComposeOpen(true)}
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-sm font-medium cursor-pointer"
            >
              Đăng Story đầu tiên
            </button>
            <button
              type="button"
              onClick={onSeedDemo}
              disabled={seeding}
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-white dark:bg-[#222222] text-[#111111] dark:text-[#F5F5F5] text-sm font-medium inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Users className="w-4 h-4" />
              <span>{seeding ? 'Đang tạo...' : 'Tạo 6 thành viên mẫu'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-5">
          {/* Editorial AI Assistant Prompt Tile */}
          <div
            onClick={onOpenAssistant}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onOpenAssistant()}
            className="break-inside-avoid mb-5 rounded-3xl bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] p-6 space-y-4 cursor-pointer hover:bg-neutral-900 dark:hover:bg-neutral-200 transition-colors"
          >
            <div className="text-xs text-neutral-400 dark:text-neutral-500">
              AI Assistant
            </div>
            <h3 className="font-display text-xl font-semibold leading-snug">
              Muốn tìm ai đó lắng nghe mà không vội vã?
            </h3>
            <p className="text-sm text-neutral-300 dark:text-neutral-600 leading-relaxed">
              Chia sẻ điều bạn đang nghĩ—AI sẽ hiểu Intent và gợi ý những người đang cùng tần số với bạn.
            </p>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-white dark:text-[#111111] pt-1">
              <span>Mở AI Assistant</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {masonryItems.map((item) => (
            <article
              key={item.id}
              onClick={() => {
                setInspectedCard({
                  kind: item.kind,
                  userId: item.userId,
                  displayName: item.displayName,
                  handle: item.handle,
                  symbol: item.symbol,
                  title: item.title,
                  body: item.body,
                  tags: item.tags,
                  meta: item.meta,
                  icebreaker: item.icebreaker,
                });
                setDirectReply('');
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setInspectedCard({
                    kind: item.kind,
                    userId: item.userId,
                    displayName: item.displayName,
                    handle: item.handle,
                    symbol: item.symbol,
                    title: item.title,
                    body: item.body,
                    tags: item.tags,
                    meta: item.meta,
                    icebreaker: item.icebreaker,
                  });
                }
              }}
              className="break-inside-avoid mb-5 rounded-3xl bg-[#F7F7F7] hover:bg-[#EFEFEF] dark:bg-[#161616] dark:hover:bg-[#1F1F1F] p-5 space-y-3.5 transition-colors cursor-pointer"
            >
              {item.artVariant !== null && (
                <div className="overflow-hidden rounded-2xl">
                  <MinimalArt variant={item.artVariant} />
                </div>
              )}

              <div className="flex items-center justify-between gap-2 text-xs text-neutral-400 dark:text-neutral-500">
                <span>{item.meta}</span>
                {item.symbol && (
                  <span className="text-sm text-[#111111] dark:text-[#F5F5F5]">
                    {item.symbol}
                  </span>
                )}
              </div>

              {item.title && (
                <h3 className="font-display text-lg font-semibold leading-snug text-[#111111] dark:text-[#F5F5F5]">
                  {item.title}
                </h3>
              )}

              <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                {item.body}
              </p>

              <div className="pt-1 space-y-1">
                <div className="text-xs font-medium text-[#111111] dark:text-[#F5F5F5]">
                  {item.displayName}{' '}
                  <span className="font-normal text-neutral-400 dark:text-neutral-500">
                    @{item.handle}
                  </span>
                </div>
                {item.tags.length > 0 && (
                  <div className="text-[11px] text-neutral-400 dark:text-neutral-500 leading-relaxed">
                    {item.tags.slice(0, 3).join(' · ')}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Compose 12h Story Modal */}
      {composeOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/35 dark:bg-black/70 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Đăng Story 12 giờ"
        >
          <div className="w-full sm:max-w-md bg-white dark:bg-[#141414] rounded-t-3xl sm:rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
                Chia sẻ Story 12 giờ
              </h3>
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                aria-label="Đóng"
                className="w-10 h-10 rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] flex items-center justify-center text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              Một dòng trạng thái nhẹ nhàng sẽ tự biến mất sau 12 giờ. Không lượt thích, không đếm người xem.
            </p>

            <form onSubmit={handlePostSignal} className="space-y-4">
              <div className="flex items-center gap-2">
                {SIGNAL_SYMBOLS.map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => setSymbol(sym)}
                    className={`w-11 h-11 rounded-full text-base flex items-center justify-center transition-colors cursor-pointer ${
                      symbol === sym
                        ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                        : 'bg-[#F4F4F4] text-[#111111] hover:bg-[#E8E8E8] dark:bg-[#1C1C1C] dark:text-[#F5F5F5] dark:hover:bg-[#262626]'
                    }`}
                  >
                    {sym}
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                maxLength={180}
                required
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Đang uống trà và đọc sách yên tĩnh. Ai muốn nhắn nhẹ nhàng cứ ghé nhé..."
                className="w-full rounded-2xl bg-[#F4F4F4] dark:bg-[#1C1C1C] px-4 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#EFEFEF] dark:focus:bg-[#242424] resize-none"
              />

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setComposeOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-full text-sm text-neutral-500 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F5F5F5] cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={posting || !caption.trim()}
                  className="min-h-[44px] px-6 py-2 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-sm font-medium disabled:opacity-40 cursor-pointer"
                >
                  {posting ? 'Đang đăng...' : 'Chia sẻ Story'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Card Detail Lightbox */}
      {inspectedCard && (
        <div
          className="fixed inset-0 z-50 bg-black/35 dark:bg-black/70 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Chi tiết thẻ"
        >
          <div className="w-full sm:max-w-lg bg-white dark:bg-[#141414] rounded-t-3xl sm:rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs text-neutral-400 dark:text-neutral-500">
                  {inspectedCard.meta}
                </div>
                <h3 className="mt-1 font-display text-xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
                  {inspectedCard.displayName}{' '}
                  <span className="text-sm font-normal text-neutral-400 dark:text-neutral-500">
                    @{inspectedCard.handle}
                  </span>
                </h3>
                {inspectedCard.tags.length > 0 && (
                  <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                    {inspectedCard.tags.join(' · ')}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setInspectedCard(null)}
                aria-label="Đóng"
                className="w-10 h-10 rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] flex items-center justify-center text-[#111111] dark:text-[#F5F5F5] shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {inspectedCard.title && (
              <div className="font-display text-lg font-medium text-[#111111] dark:text-[#F5F5F5]">
                {inspectedCard.title}
              </div>
            )}

            <div className="rounded-2xl bg-[#F7F7F7] dark:bg-[#1C1C1C] p-5 text-[15px] leading-relaxed text-[#111111] dark:text-[#F5F5F5]">
              {inspectedCard.symbol && (
                <span className="mr-2 text-base">{inspectedCard.symbol}</span>
              )}
              {inspectedCard.body}
            </div>

            {inspectedCard.icebreaker && (
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Gợi ý mở lời: “{inspectedCard.icebreaker}”
              </p>
            )}

            {inspectedCard.userId !== currentUser.id ? (
              <form onSubmit={handleSendDirect} className="space-y-3 pt-1">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={directReply}
                    onChange={(e) => setDirectReply(e.target.value)}
                    placeholder="Gửi lời chào nhẹ (hoặc để trống để mở phòng)..."
                    className="flex-1 min-h-[46px] rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] px-4 py-2 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#ECECEC] dark:focus:bg-[#242424]"
                  />
                  <button
                    type="submit"
                    disabled={sendingChat}
                    className="min-h-[46px] px-5 py-2 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-sm font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{sendingChat ? 'Đang mở...' : 'Nhắn 1-1'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="text-xs text-neutral-400 dark:text-neutral-500">
                Đây là Story đang hiển thị của bạn. Ở đây không theo dõi lượt xem hay thả tim.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
