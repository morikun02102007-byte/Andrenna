import React, { useEffect, useMemo, useState } from 'react';
import { Music, Plus, Send, Trash2, X } from 'lucide-react';
import type { Profile, Signal, StoryPayload } from '../types/andrenna';
import { deleteSignal } from '../lib/andrennaService';
import {
  playStoryTrack,
  stopStoryAudio,
  STORY_MUSIC_TRACKS,
} from '../lib/storyAudio';
import { StoriesEditorModal } from './StoriesEditorModal';
import { StoryCanvasPreview } from './StoryCanvasPreview';

interface DiscoverViewProps {
  currentUser: Profile;
  signals: Signal[];
  searchQuery: string;
  onSignalCreated: (signal: Signal) => void;
  onSignalDeleted: (signalId: string) => void;
  onStartChatWithMember: (
    partnerId: string,
    reason: string,
    initialMessage?: string
  ) => Promise<void>;
}

function formatHoursLeft(expiresAt: string): string {
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return 'sắp hết hạn';
  return `còn ${Math.max(1, Math.ceil(diff / (1000 * 60 * 60)))} giờ`;
}

function hasVisualSignalContent(story?: StoryPayload): boolean {
  if (!story) return false;
  return Boolean(
    story.background_image ||
      story.background_gradient ||
      (story.text_layers && story.text_layers.length > 0) ||
      (story.stickers && story.stickers.length > 0) ||
      story.music_track_id
  );
}

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  currentUser,
  signals,
  searchQuery,
  onSignalCreated,
  onSignalDeleted,
  onStartChatWithMember,
}) => {
  const [editorOpen, setEditorOpen] = useState(false);
  const [selectedSignal, setSelectedSignal] = useState<Signal | null>(null);
  const [viewerMusicPlaying, setViewerMusicPlaying] = useState(false);
  const [directReply, setDirectReply] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const story = selectedSignal?.story_data;
    if (!selectedSignal || !story?.music_track_id) {
      stopStoryAudio();
      setViewerMusicPlaying(false);
      return;
    }
    if (story.custom_audio_url) {
      playStoryTrack(null, story.custom_audio_url);
      setViewerMusicPlaying(true);
    } else {
      const track =
        STORY_MUSIC_TRACKS.find((t) => t.id === story.music_track_id) || null;
      if (track) {
        playStoryTrack(track);
        setViewerMusicPlaying(true);
      }
    }
    return () => {
      stopStoryAudio();
    };
  }, [selectedSignal]);

  const handleToggleViewerMusic = () => {
    const story = selectedSignal?.story_data;
    if (!story) return;
    if (viewerMusicPlaying) {
      stopStoryAudio();
      setViewerMusicPlaying(false);
      return;
    }
    if (story.custom_audio_url) {
      playStoryTrack(null, story.custom_audio_url);
      setViewerMusicPlaying(true);
      return;
    }
    const track =
      STORY_MUSIC_TRACKS.find((t) => t.id === story.music_track_id) || null;
    if (track) {
      playStoryTrack(track);
      setViewerMusicPlaying(true);
    }
  };

  const handleDeleteSignal = async (signal: Signal) => {
    if (signal.user_id !== currentUser.id || deletingId === signal.id) return;
    setDeletingId(signal.id);
    try {
      await deleteSignal(signal.id, currentUser.id);
      onSignalDeleted(signal.id);
      if (selectedSignal?.id === signal.id) {
        stopStoryAudio();
        setSelectedSignal(null);
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleSendDirect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSignal || sendingChat) return;
    setSendingChat(true);
    try {
      await onStartChatWithMember(
        selectedSignal.user_id,
        'Mở lời nhẹ nhàng từ Signal 12 giờ.',
        directReply.trim() || undefined
      );
      setDirectReply('');
      stopStoryAudio();
      setSelectedSignal(null);
    } finally {
      setSendingChat(false);
    }
  };

  const filteredSignals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return signals;
    return signals.filter((s) => {
      const name = s.profile?.display_name || '';
      const handle = s.profile?.handle || '';
      const music = s.story_data?.music_title || '';
      const tags = (s.profile?.comfort_tags || []).join(' ');
      return [name, handle, s.caption, music, tags]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [signals, searchQuery]);

  return (
    <div className="w-full max-w-6xl mx-auto space-y-8">
      <StoriesEditorModal
        open={editorOpen}
        currentUser={currentUser}
        onClose={() => setEditorOpen(false)}
        onSignalCreated={onSignalCreated}
      />

      {/* Signals Header */}
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111111] dark:text-[#F5F5F5]">
            Signals
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Danh sách Signals 12 giờ · Chia sẻ khoảnh khắc kèm ảnh, chữ, nhạc, hiệu ứng & nhãn dán
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEditorOpen(true)}
          className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Đăng Signal</span>
        </button>
      </div>

      {/* Horizontal Signals List (12h Strip) */}
      <section aria-label="Danh sách Signals 12 giờ" className="space-y-3">
        <div className="flex items-center gap-4 overflow-x-auto no-scrollbar py-1">
          <button
            type="button"
            onClick={() => setEditorOpen(true)}
            className="flex flex-col items-center gap-2 shrink-0 group cursor-pointer focus:outline-none"
          >
            <span className="w-16 h-16 rounded-full bg-[#F2F2F2] group-hover:bg-[#111111] group-hover:text-white dark:bg-[#1C1C1C] dark:group-hover:bg-[#F5F5F5] dark:group-hover:text-[#111111] text-[#111111] dark:text-[#F5F5F5] flex items-center justify-center transition-colors">
              <Plus className="w-5 h-5" />
            </span>
            <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 group-hover:text-[#111111] dark:group-hover:text-[#F5F5F5] whitespace-nowrap">
              Tạo Signal
            </span>
          </button>

          {signals.length === 0 ? (
            <span className="text-xs text-neutral-400 dark:text-neutral-500 pl-2">
              Chưa có signals nào
            </span>
          ) : (
            signals.map((sig) => {
              const name = sig.profile?.display_name || 'Thành viên';
              const first = name.split(' ')[0];
              const thumbImage = sig.story_data?.background_image;
              const thumbBg = sig.story_data?.background_gradient;
              return (
                <button
                  key={sig.id}
                  type="button"
                  onClick={() => {
                    setSelectedSignal(sig);
                    setDirectReply('');
                  }}
                  className="flex flex-col items-center gap-2 shrink-0 max-w-[72px] group cursor-pointer focus:outline-none"
                >
                  <span
                    className="w-16 h-16 rounded-full overflow-hidden bg-[#F7F7F7] dark:bg-[#161616] flex items-center justify-center text-lg ring-2 ring-[#111111]/15 dark:ring-white/20 group-hover:ring-[#111111] dark:group-hover:ring-white transition-all"
                    style={
                      !thumbImage && thumbBg ? { background: thumbBg } : undefined
                    }
                  >
                    {thumbImage ? (
                      <img
                        src={thumbImage}
                        alt={name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span
                        className={
                          thumbBg
                            ? 'text-white'
                            : 'text-[#111111] dark:text-[#F5F5F5]'
                        }
                      >
                        {sig.symbol || '✦'}
                      </span>
                    )}
                  </span>
                  <span className="text-[11px] text-neutral-500 dark:text-neutral-400 group-hover:text-[#111111] dark:group-hover:text-[#F5F5F5] truncate w-full text-center">
                    {sig.user_id === currentUser.id ? 'Bạn' : first}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Active Signals List Grid */}
      {filteredSignals.length === 0 ? (
        <div className="py-16 px-6 rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] text-center space-y-4 max-w-xl mx-auto">
          <h2 className="font-display text-2xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
            {searchQuery.trim()
              ? 'Không tìm thấy signals nào khớp từ khóa'
              : 'Chưa có signals nào'}
          </h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
            Mở Signals Editor để tạo một Signal mới với ảnh, chữ, nhạc, hiệu ứng và nhãn dán. Signal của bạn sẽ hiển thị ngay trên danh sách này trong 12 giờ.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setEditorOpen(true)}
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-sm font-medium cursor-pointer"
            >
              Mở Signals Editor
            </button>
          </div>
        </div>
      ) : (
        <section aria-label="Tất cả Signals đang hoạt động" className="space-y-4">
          <div className="text-xs text-neutral-400 dark:text-neutral-500 tabular-nums">
            Signals đang hiển thị ({filteredSignals.length})
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredSignals.map((sig) => {
              const rich = hasVisualSignalContent(sig.story_data);
              const authorName = sig.profile?.display_name || 'Thành viên';
              const authorHandle = sig.profile?.handle || 'thanhvien';
              const isOwn = sig.user_id === currentUser.id;

              return (
                <article
                  key={sig.id}
                  onClick={() => {
                    setSelectedSignal(sig);
                    setDirectReply('');
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setSelectedSignal(sig);
                      setDirectReply('');
                    }
                  }}
                  className="rounded-3xl bg-[#F7F7F7] hover:bg-[#EFEFEF] dark:bg-[#161616] dark:hover:bg-[#1F1F1F] p-4 flex flex-col justify-between gap-3.5 transition-colors cursor-pointer"
                >
                  <div className="space-y-3">
                    {rich && sig.story_data ? (
                      <StoryCanvasPreview
                        story={sig.story_data}
                        symbol={sig.symbol}
                        compact
                      />
                    ) : (
                      <div className="aspect-[9/16] rounded-2xl bg-[#111111] text-white p-5 flex flex-col justify-between">
                        <span className="text-2xl">{sig.symbol || '✦'}</span>
                        <p className="text-sm leading-relaxed text-white/90">
                          {sig.caption}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 text-xs text-neutral-400 dark:text-neutral-500 tabular-nums">
                      <span>Signal · {formatHoursLeft(sig.expires_at)}</span>
                      {sig.story_data?.music_title && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400 truncate max-w-[130px]">
                          <Music className="w-3 h-3 shrink-0" />
                          <span className="truncate">{sig.story_data.music_title}</span>
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed line-clamp-2">
                      {sig.caption}
                    </p>
                  </div>

                  <div className="pt-1 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#111111] dark:text-[#F5F5F5] truncate">
                        {isOwn ? `${authorName} (Bạn)` : authorName}
                      </div>
                      <div className="text-[11px] text-neutral-400 dark:text-neutral-500 truncate">
                        @{authorHandle}
                      </div>
                    </div>

                    {isOwn && (
                      <button
                        type="button"
                        disabled={deletingId === sig.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSignal(sig);
                        }}
                        aria-label="Xóa Signal này"
                        className="w-8 h-8 rounded-full bg-white hover:bg-neutral-200 dark:bg-[#222222] dark:hover:bg-[#2E2E2E] flex items-center justify-center text-neutral-400 hover:text-red-500 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Signal Viewer Lightbox */}
      {selectedSignal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 dark:bg-black/80 backdrop-blur-[3px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Xem Signal 12 giờ"
        >
          <div className="w-full sm:max-w-3xl max-h-[92vh] overflow-y-auto calm-scroll bg-white dark:bg-[#141414] rounded-t-3xl sm:rounded-3xl p-6 sm:p-8">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-5 max-w-[280px] w-full mx-auto">
                {hasVisualSignalContent(selectedSignal.story_data) &&
                selectedSignal.story_data ? (
                  <StoryCanvasPreview
                    story={selectedSignal.story_data}
                    symbol={selectedSignal.symbol}
                    caption={selectedSignal.caption}
                    musicPlaying={viewerMusicPlaying}
                    onToggleMusic={handleToggleViewerMusic}
                  />
                ) : (
                  <div className="aspect-[9/16] rounded-3xl bg-[#111111] text-white p-6 flex flex-col justify-between">
                    <span className="text-3xl">{selectedSignal.symbol || '✦'}</span>
                    <p className="text-base leading-relaxed">
                      {selectedSignal.caption}
                    </p>
                  </div>
                )}
              </div>

              <div className="md:col-span-7 space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-neutral-400 dark:text-neutral-500 tabular-nums">
                      Signal 12 giờ · {formatHoursLeft(selectedSignal.expires_at)}
                    </div>
                    <h3 className="mt-1 font-display text-xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
                      {selectedSignal.profile?.display_name || 'Thành viên'}{' '}
                      <span className="text-sm font-normal text-neutral-400 dark:text-neutral-500">
                        @{selectedSignal.profile?.handle || 'thanhvien'}
                      </span>
                    </h3>
                    {selectedSignal.profile?.comfort_tags &&
                      selectedSignal.profile.comfort_tags.length > 0 && (
                        <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                          {selectedSignal.profile.comfort_tags.join(' · ')}
                        </div>
                      )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      stopStoryAudio();
                      setSelectedSignal(null);
                    }}
                    aria-label="Đóng"
                    className="w-10 h-10 rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] flex items-center justify-center text-[#111111] dark:text-[#F5F5F5] shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="rounded-2xl bg-[#F7F7F7] dark:bg-[#1C1C1C] p-5 text-[15px] leading-relaxed text-[#111111] dark:text-[#F5F5F5]">
                  {selectedSignal.symbol && (
                    <span className="mr-2 text-base">{selectedSignal.symbol}</span>
                  )}
                  {selectedSignal.caption}
                </div>

                {selectedSignal.user_id !== currentUser.id ? (
                  <form onSubmit={handleSendDirect} className="space-y-3 pt-1">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={directReply}
                        onChange={(e) => setDirectReply(e.target.value)}
                        placeholder="Gửi lời chào nhẹ từ Signal này..."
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
                  <div className="flex items-center justify-between gap-3 pt-1 flex-wrap">
                    <span className="text-xs text-neutral-400 dark:text-neutral-500">
                      Đây là Signal của bạn. Không đếm lượt xem hay lượt thích.
                    </span>
                    <button
                      type="button"
                      disabled={deletingId === selectedSignal.id}
                      onClick={() => handleDeleteSignal(selectedSignal)}
                      className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#F4F4F4] hover:bg-neutral-200 dark:bg-[#222222] dark:hover:bg-[#2E2E2E] text-xs font-medium text-red-500 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>
                        {deletingId === selectedSignal.id ? 'Đang xóa...' : 'Xóa Signal'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
