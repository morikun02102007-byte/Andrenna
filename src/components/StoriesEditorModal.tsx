import React, { useEffect, useState } from 'react';
import {
  Image as ImageIcon,
  Layers,
  Music,
  Play,
  Plus,
  RotateCw,
  Send,
  Smile,
  Sparkles,
  Square,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import {
  SIGNAL_SYMBOLS,
  type Profile,
  type Signal,
  type StoryEffectKey,
  type StoryParticleKey,
  type StoryPayload,
  type StoryStickerItem,
  type StoryTextLayer,
} from '../types/andrenna';
import { createSignal } from '../lib/andrennaService';
import {
  playStoryTrack,
  stopStoryAudio,
  STORY_BACKDROPS,
  STORY_EFFECTS,
  STORY_MUSIC_TRACKS,
  STORY_PARTICLES,
  STORY_STICKER_EMOJIS,
  STORY_STICKER_STAMPS,
} from '../lib/storyAudio';
import { StoryCanvasPreview } from './StoryCanvasPreview';

interface StoriesEditorModalProps {
  open: boolean;
  currentUser: Profile;
  onClose: () => void;
  onSignalCreated: (signal: Signal) => void;
}

type EditorTab = 'media' | 'text' | 'music' | 'effects' | 'stickers';

const TEXT_COLORS = [
  { label: 'Trắng tinh', value: '#FFFFFF' },
  { label: 'Đen mực', value: '#111111' },
  { label: 'Kem ấm', value: '#F5E6C8' },
  { label: 'Xanh dịu', value: '#D4E4D1' },
  { label: 'Hồng phấn', value: '#F4D0CB' },
] as const;

async function compressStoryPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 900;
        const maxH = 1600;
        const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
        canvas.width = Math.max(1, Math.round(img.width * ratio));
        canvas.height = Math.max(1, Math.round(img.height * ratio));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.onerror = () => reject(new Error('Không thể đọc ảnh.'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
    reader.readAsDataURL(file);
  });
}

async function readAudioAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Không thể đọc tệp nhạc.'));
    reader.readAsDataURL(file);
  });
}

export const StoriesEditorModal: React.FC<StoriesEditorModalProps> = ({
  open,
  currentUser,
  onClose,
  onSignalCreated,
}) => {
  const [activeTab, setActiveTab] = useState<EditorTab>('media');
  const [symbol, setSymbol] = useState<string>(SIGNAL_SYMBOLS[0]);
  const [caption, setCaption] = useState('');

  const [backgroundImage, setBackgroundImage] = useState<string | undefined>(undefined);
  const [backgroundGradient, setBackgroundGradient] = useState<string>(
    STORY_BACKDROPS[0].gradient
  );
  const [effect, setEffect] = useState<StoryEffectKey>('none');
  const [particle, setParticle] = useState<StoryParticleKey>('none');
  const [textLayers, setTextLayers] = useState<StoryTextLayer[]>([]);
  const [stickers, setStickers] = useState<StoryStickerItem[]>([]);

  const [musicTrackId, setMusicTrackId] = useState<string | null>(null);
  const [musicTitle, setMusicTitle] = useState<string | undefined>(undefined);
  const [musicArtist, setMusicArtist] = useState<string | undefined>(undefined);
  const [customAudioUrl, setCustomAudioUrl] = useState<string | undefined>(undefined);
  const [musicPlaying, setMusicPlaying] = useState(false);

  // Text composer inputs
  const [draftText, setDraftText] = useState('');
  const [draftTextColor, setDraftTextColor] = useState('#FFFFFF');
  const [draftTextStyle, setDraftTextStyle] =
    useState<StoryTextLayer['style']>('clean');
  const [draftTextSize, setDraftTextSize] = useState<StoryTextLayer['size']>('md');

  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [mediaError, setMediaError] = useState('');

  useEffect(() => {
    if (!open) {
      stopStoryAudio();
      setMusicPlaying(false);
    }
    return () => {
      stopStoryAudio();
    };
  }, [open]);

  if (!open) return null;

  const storyPayload: StoryPayload = {
    background_image: backgroundImage,
    background_gradient: backgroundGradient,
    effect,
    particle,
    text_layers: textLayers,
    stickers,
    music_track_id: musicTrackId,
    music_title: musicTitle,
    music_artist: musicArtist,
    custom_audio_url: customAudioUrl,
  };

  const selectedSticker = stickers.find((s) => s.id === selectedLayerId) || null;
  const selectedText = textLayers.find((t) => t.id === selectedLayerId) || null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMediaError('');
    try {
      const compressed = await compressStoryPhoto(file);
      setBackgroundImage(compressed);
    } catch {
      setMediaError('Không thể xử lý ảnh này, bạn thử chọn ảnh khác nhé.');
    }
  };

  const handleCustomAudioUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMediaError('');
    if (file.size > 2.2 * 1024 * 1024) {
      setMediaError('Tệp nhạc nên nhỏ hơn 2MB để phát mượt trên Signal.');
      return;
    }
    try {
      const url = await readAudioAsDataUrl(file);
      const cleanName = file.name.replace(/\.[^/.]+$/, '');
      setMusicTrackId('custom');
      setMusicTitle(cleanName);
      setMusicArtist('Nhạc tải lên');
      setCustomAudioUrl(url);
      playStoryTrack(null, url);
      setMusicPlaying(true);
    } catch {
      setMediaError('Không thể đọc tệp âm thanh này.');
    }
  };

  const handleSelectBuiltInTrack = (trackId: string) => {
    const track = STORY_MUSIC_TRACKS.find((t) => t.id === trackId);
    if (!track) return;
    if (musicTrackId === track.id && musicPlaying) {
      stopStoryAudio();
      setMusicPlaying(false);
      return;
    }
    setMusicTrackId(track.id);
    setMusicTitle(track.title);
    setMusicArtist(track.artist);
    setCustomAudioUrl(undefined);
    playStoryTrack(track);
    setMusicPlaying(true);
  };

  const handleToggleMusicPreview = () => {
    if (musicPlaying) {
      stopStoryAudio();
      setMusicPlaying(false);
      return;
    }
    if (customAudioUrl) {
      playStoryTrack(null, customAudioUrl);
      setMusicPlaying(true);
      return;
    }
    const track = STORY_MUSIC_TRACKS.find((t) => t.id === musicTrackId);
    if (track) {
      playStoryTrack(track);
      setMusicPlaying(true);
    }
  };

  const handleAddTextLayer = () => {
    if (!draftText.trim()) return;
    const id = `txt-${Date.now()}`;
    const next: StoryTextLayer = {
      id,
      text: draftText.trim(),
      x: 50,
      y: Math.min(72, 34 + textLayers.length * 11),
      color: draftTextColor,
      style: draftTextStyle,
      size: draftTextSize,
    };
    setTextLayers((prev) => [...prev, next]);
    setSelectedLayerId(id);
    setDraftText('');
  };

  const handleAddSticker = (content: string, kind: 'emoji' | 'stamp') => {
    const id = `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const next: StoryStickerItem = {
      id,
      content,
      kind,
      x: 35 + ((stickers.length * 13) % 36),
      y: 30 + ((stickers.length * 11) % 38),
      scale: 1,
      rotation: kind === 'stamp' ? -4 + (stickers.length % 3) * 4 : 0,
    };
    setStickers((prev) => [...prev, next]);
    setSelectedLayerId(id);
  };

  const handleDeleteSelected = () => {
    if (!selectedLayerId) return;
    setTextLayers((prev) => prev.filter((t) => t.id !== selectedLayerId));
    setStickers((prev) => prev.filter((s) => s.id !== selectedLayerId));
    setSelectedLayerId(null);
  };

  const handleUpdateStickerTransform = (deltaScale: number, deltaRot: number) => {
    if (!selectedSticker) return;
    setStickers((prev) =>
      prev.map((s) =>
        s.id === selectedSticker.id
          ? {
              ...s,
              scale: Math.min(1.9, Math.max(0.7, Number((s.scale + deltaScale).toFixed(2)))),
              rotation: Math.min(25, Math.max(-25, s.rotation + deltaRot)),
            }
          : s
      )
    );
  };

  const handleResetEditor = () => {
    stopStoryAudio();
    setMusicPlaying(false);
    setBackgroundImage(undefined);
    setBackgroundGradient(STORY_BACKDROPS[0].gradient);
    setEffect('none');
    setParticle('none');
    setTextLayers([]);
    setStickers([]);
    setMusicTrackId(null);
    setMusicTitle(undefined);
    setMusicArtist(undefined);
    setCustomAudioUrl(undefined);
    setCaption('');
    setSelectedLayerId(null);
  };

  const canPublish =
    Boolean(caption.trim()) ||
    Boolean(backgroundImage) ||
    textLayers.length > 0 ||
    stickers.length > 0 ||
    Boolean(musicTrackId);

  const handlePublish = async () => {
    if (!canPublish || publishing) return;
    setPublishing(true);
    try {
      const derivedCaption =
        caption.trim() ||
        textLayers[0]?.text ||
        (musicTitle ? `Đang nghe ${musicTitle}` : 'Khoảnh khắc 12 giờ');

      const created = await createSignal({
        userId: currentUser.id,
        symbol,
        caption: derivedCaption.slice(0, 180),
        accentTone: '#111111',
        storyData: storyPayload,
        profile: currentUser,
      });

      if (created) {
        onSignalCreated(created);
        handleResetEditor();
        onClose();
      }
    } finally {
      setPublishing(false);
    }
  };

  const tabs: Array<{
    id: EditorTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'media', label: 'Ảnh & Nền', icon: ImageIcon },
    { id: 'text', label: 'Chữ', icon: Type },
    { id: 'music', label: 'Nhạc', icon: Music },
    { id: 'effects', label: 'Hiệu ứng', icon: Sparkles },
    { id: 'stickers', label: 'Nhãn dán', icon: Smile },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 dark:bg-black/80 backdrop-blur-[3px] flex items-center justify-center p-0 sm:p-4 lg:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Signals Editor"
    >
      <div className="w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-5xl bg-white dark:bg-[#0B0B0B] sm:rounded-3xl flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="px-5 py-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
              Signals Editor
            </h2>
            <p className="text-xs text-neutral-400 dark:text-neutral-500">
              Thêm ảnh, chữ, nhạc, hiệu ứng & nhãn dán · Signal tự ẩn sau 12 giờ
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetEditor}
              className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-xs font-medium text-neutral-600 dark:text-neutral-300 cursor-pointer whitespace-nowrap"
            >
              Làm mới
            </button>
            <button
              type="button"
              onClick={() => {
                stopStoryAudio();
                onClose();
              }}
              aria-label="Đóng Signals Editor"
              className="w-10 h-10 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] flex items-center justify-center text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Studio Split Body */}
        <div className="flex-1 overflow-y-auto calm-scroll p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Interactive 9:16 Preview Canvas */}
          <div className="lg:col-span-5 flex flex-col items-center gap-3">
            <div className="w-full max-w-[300px] sm:max-w-[320px] mx-auto">
              <StoryCanvasPreview
                story={storyPayload}
                symbol={symbol}
                caption={caption}
                editable
                selectedLayerId={selectedLayerId}
                onSelectLayer={setSelectedLayerId}
                onMoveTextLayer={(id, x, y) =>
                  setTextLayers((prev) =>
                    prev.map((item) => (item.id === id ? { ...item, x, y } : item))
                  )
                }
                onMoveSticker={(id, x, y) =>
                  setStickers((prev) =>
                    prev.map((item) => (item.id === id ? { ...item, x, y } : item))
                  )
                }
                musicPlaying={musicPlaying}
                onToggleMusic={handleToggleMusicPreview}
              />
            </div>

            <div className="text-[11px] text-neutral-400 dark:text-neutral-500 text-center">
              Kéo thả trực tiếp chữ hoặc nhãn dán trên khung hình để đổi vị trí
            </div>

            {/* Selected Layer Quick Bar */}
            {(selectedText || selectedSticker) && (
              <div className="w-full max-w-[320px] rounded-2xl bg-[#F7F7F7] dark:bg-[#161616] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-xs text-[#111111] dark:text-[#F5F5F5] truncate">
                  {selectedText
                    ? `Chữ: "${selectedText.text}"`
                    : `Nhãn dán: ${selectedSticker?.content}`}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  {selectedSticker && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleUpdateStickerTransform(0.15, 0)}
                        aria-label="Phóng to nhãn dán"
                        className="w-8 h-8 rounded-full bg-white dark:bg-[#242424] text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateStickerTransform(-0.15, 0)}
                        aria-label="Thu nhỏ nhãn dán"
                        className="w-8 h-8 rounded-full bg-white dark:bg-[#242424] text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateStickerTransform(0, 6)}
                        aria-label="Xoay nhãn dán"
                        className="w-8 h-8 rounded-full bg-white dark:bg-[#242424] flex items-center justify-center text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={handleDeleteSelected}
                    aria-label="Xóa lớp đang chọn"
                    className="w-8 h-8 rounded-full bg-white dark:bg-[#242424] flex items-center justify-center text-neutral-500 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right: Editing Tools & Signal Metadata */}
          <div className="lg:col-span-7 space-y-5">
            {/* Tool Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-h-[40px] px-3.5 py-2 rounded-full text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                        : 'bg-[#F4F4F4] text-neutral-600 hover:text-[#111111] dark:bg-[#1C1C1C] dark:text-neutral-300 dark:hover:text-[#F5F5F5]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {mediaError && (
              <div className="rounded-2xl bg-[#F7F7F7] dark:bg-[#1C1C1C] px-4 py-2.5 text-xs text-red-600 dark:text-red-400">
                {mediaError}
              </div>
            )}

            {/* TAB 1: MEDIA & BACKDROP */}
            {activeTab === 'media' && (
              <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-5 space-y-5">
                <div className="space-y-2.5">
                  <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    Ảnh nền từ thiết bị
                  </div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <label className="min-h-[42px] px-4 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center gap-2 cursor-pointer whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{backgroundImage ? 'Đổi ảnh khác' : 'Tải ảnh lên'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="sr-only"
                      />
                    </label>
                    {backgroundImage && (
                      <button
                        type="button"
                        onClick={() => setBackgroundImage(undefined)}
                        className="min-h-[42px] px-4 py-2 rounded-full bg-white dark:bg-[#222222] text-xs font-medium text-neutral-600 dark:text-neutral-300 cursor-pointer"
                      >
                        Gỡ ảnh
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    Hoặc chọn phông nền tối giản
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                    {STORY_BACKDROPS.map((b) => {
                      const active = !backgroundImage && backgroundGradient === b.gradient;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            setBackgroundImage(undefined);
                            setBackgroundGradient(b.gradient);
                          }}
                          className={`rounded-2xl p-2 flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                            active
                              ? 'ring-2 ring-[#111111] dark:ring-[#F5F5F5] bg-white dark:bg-[#222222]'
                              : 'bg-white/70 dark:bg-[#202020] hover:bg-white dark:hover:bg-[#262626]'
                          }`}
                        >
                          <span
                            className="w-full h-9 rounded-xl block"
                            style={{ background: b.gradient }}
                          />
                          <span className="text-[11px] text-[#111111] dark:text-[#F5F5F5] whitespace-nowrap">
                            {b.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    Biểu tượng tín hiệu 12 giờ
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {SIGNAL_SYMBOLS.map((sym) => (
                      <button
                        key={sym}
                        type="button"
                        onClick={() => setSymbol(sym)}
                        className={`w-10 h-10 rounded-full text-base flex items-center justify-center transition-colors cursor-pointer ${
                          symbol === sym
                            ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                            : 'bg-white text-[#111111] hover:bg-neutral-200 dark:bg-[#222222] dark:text-[#F5F5F5] dark:hover:bg-[#2C2C2C]'
                        }`}
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: TEXT OVERLAYS */}
            {activeTab === 'text' && (
              <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-5 space-y-4">
                <div className="space-y-2">
                  <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    Thêm chữ lên ảnh / khung Signal
                  </div>
                  <textarea
                    rows={2}
                    maxLength={120}
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    placeholder="Ví dụ: Một buổi tối yên bình bên ly trà ấm..."
                    className="w-full rounded-2xl bg-white dark:bg-[#222222] px-4 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-neutral-400 dark:text-neutral-500">
                      Kiểu chữ
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'clean', label: 'Hiện đại' },
                          { id: 'serif', label: 'Thơ' },
                          { id: 'mono', label: 'Chữ máy' },
                          { id: 'highlight', label: 'Nền nổi' },
                        ] as const
                      ).map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setDraftTextStyle(st.id)}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                            draftTextStyle === st.id
                              ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                              : 'bg-white text-neutral-600 dark:bg-[#222222] dark:text-neutral-300'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[11px] text-neutral-400 dark:text-neutral-500">
                      Cỡ chữ & Màu
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {(
                        [
                          { id: 'sm', label: 'Nhỏ' },
                          { id: 'md', label: 'Vừa' },
                          { id: 'lg', label: 'Lớn' },
                        ] as const
                      ).map((sz) => (
                        <button
                          key={sz.id}
                          type="button"
                          onClick={() => setDraftTextSize(sz.id)}
                          className={`px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer ${
                            draftTextSize === sz.id
                              ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                              : 'bg-white text-neutral-600 dark:bg-[#222222] dark:text-neutral-300'
                          }`}
                        >
                          {sz.label}
                        </button>
                      ))}
                      <span className="w-px h-4 bg-black/10 dark:bg-white/10" />
                      {TEXT_COLORS.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          onClick={() => setDraftTextColor(c.value)}
                          aria-label={c.label}
                          className={`w-6 h-6 rounded-full border border-black/15 cursor-pointer ${
                            draftTextColor === c.value
                              ? 'ring-2 ring-[#111111] dark:ring-white ring-offset-1'
                              : ''
                          }`}
                          style={{ backgroundColor: c.value }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddTextLayer}
                  disabled={!draftText.trim()}
                  className="min-h-[40px] px-4 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm chữ lên Signal</span>
                </button>

                {textLayers.length > 0 && (
                  <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2">
                    <div className="text-[11px] text-neutral-400 dark:text-neutral-500 flex items-center gap-1">
                      <Layers className="w-3 h-3" />
                      <span>Các lớp chữ đã thêm ({textLayers.length})</span>
                    </div>
                    <div className="space-y-1.5">
                      {textLayers.map((layer) => (
                        <div
                          key={layer.id}
                          onClick={() => setSelectedLayerId(layer.id)}
                          className={`rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs cursor-pointer ${
                            selectedLayerId === layer.id
                              ? 'bg-white dark:bg-[#262626] ring-1 ring-[#111111]/20 dark:ring-white/25'
                              : 'bg-white/60 dark:bg-[#202020]'
                          }`}
                        >
                          <span className="truncate text-[#111111] dark:text-[#F5F5F5]">
                            {layer.text}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setTextLayers((prev) =>
                                prev.filter((item) => item.id !== layer.id)
                              );
                              if (selectedLayerId === layer.id) setSelectedLayerId(null);
                            }}
                            aria-label="Xóa lớp chữ"
                            className="text-neutral-400 hover:text-red-500 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: MUSIC */}
            {activeTab === 'music' && (
              <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    Nhạc nền dịu nhẹ cho Signal
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="min-h-[36px] px-3 py-1.5 rounded-full bg-white hover:bg-neutral-100 dark:bg-[#222222] dark:hover:bg-[#2A2A2A] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3 h-3" />
                      <span>Tải nhạc riêng</span>
                      <input
                        type="file"
                        accept="audio/*"
                        onChange={handleCustomAudioUpload}
                        className="sr-only"
                      />
                    </label>
                    {musicTrackId && (
                      <button
                        type="button"
                        onClick={() => {
                          stopStoryAudio();
                          setMusicPlaying(false);
                          setMusicTrackId(null);
                          setMusicTitle(undefined);
                          setMusicArtist(undefined);
                          setCustomAudioUrl(undefined);
                        }}
                        className="min-h-[36px] px-3 py-1.5 rounded-full bg-white dark:bg-[#222222] text-xs text-neutral-500 hover:text-[#111111] dark:hover:text-[#F5F5F5] cursor-pointer"
                      >
                        Tắt nhạc
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {STORY_MUSIC_TRACKS.map((track) => {
                    const isSelected = musicTrackId === track.id;
                    const isPlayingThis = isSelected && musicPlaying;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => handleSelectBuiltInTrack(track.id)}
                        className={`text-left rounded-2xl p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                            : 'bg-white hover:bg-neutral-100 dark:bg-[#222222] dark:hover:bg-[#2A2A2A] text-[#111111] dark:text-[#F5F5F5]'
                        }`}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-xs font-semibold truncate">
                            {track.title}
                          </div>
                          <div
                            className={`text-[11px] truncate ${
                              isSelected
                                ? 'text-neutral-300 dark:text-neutral-600'
                                : 'text-neutral-400 dark:text-neutral-500'
                            }`}
                          >
                            {track.artist} · {track.mood}
                          </div>
                        </div>
                        <span className="w-8 h-8 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center shrink-0">
                          {isPlayingThis ? (
                            <Square className="w-3 h-3 fill-current" />
                          ) : (
                            <Play className="w-3.5 h-3.5" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 4: EFFECTS & PARTICLES */}
            {activeTab === 'effects' && (
              <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-5 space-y-5">
                <div className="space-y-2.5">
                  <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    Bộ lọc màu & sắc thái khung hình
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {STORY_EFFECTS.map((ef) => (
                      <button
                        key={ef.key}
                        type="button"
                        onClick={() => setEffect(ef.key)}
                        className={`min-h-[42px] px-3.5 py-2 rounded-2xl text-xs font-medium transition-colors cursor-pointer ${
                          effect === ef.key
                            ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                            : 'bg-white text-neutral-700 hover:bg-neutral-100 dark:bg-[#222222] dark:text-neutral-300 dark:hover:bg-[#2A2A2A]'
                        }`}
                      >
                        {ef.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    Hiệu ứng không khí phủ lên Signal
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {STORY_PARTICLES.map((p) => (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => setParticle(p.key)}
                        className={`min-h-[40px] px-3 py-2 rounded-2xl text-xs font-medium transition-colors cursor-pointer ${
                          particle === p.key
                            ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                            : 'bg-white text-neutral-700 hover:bg-neutral-100 dark:bg-[#222222] dark:text-neutral-300 dark:hover:bg-[#2A2A2A]'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: STICKERS */}
            {activeTab === 'stickers' && (
              <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-5 space-y-5">
                <div className="space-y-2.5">
                  <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    Biểu tượng tâm trạng
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {STORY_STICKER_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => handleAddSticker(emoji, 'emoji')}
                        className="w-11 h-11 rounded-2xl bg-white hover:bg-neutral-100 dark:bg-[#222222] dark:hover:bg-[#2C2C2C] text-xl flex items-center justify-center transition-colors cursor-pointer"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    Nhãn dán nhịp giao tiếp
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {STORY_STICKER_STAMPS.map((stamp) => (
                      <button
                        key={stamp}
                        type="button"
                        onClick={() => handleAddSticker(stamp, 'stamp')}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-white hover:bg-[#111111] hover:text-white dark:bg-[#222222] dark:hover:bg-[#F5F5F5] dark:hover:text-[#111111] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] transition-colors cursor-pointer"
                      >
                        {stamp}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Caption / Signal Status Box */}
            <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="story-caption-input"
                  className="text-xs font-medium text-neutral-500 dark:text-neutral-400"
                >
                  Lời nhắn kèm trên Tín hiệu 12h
                </label>
                <span className="text-[11px] text-neutral-400 dark:text-neutral-500 tabular-nums">
                  {caption.length}/180
                </span>
              </div>
              <textarea
                id="story-caption-input"
                rows={2}
                maxLength={180}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Chia sẻ vài dòng nhẹ nhàng kèm theo Signal này (tùy chọn)..."
                className="w-full rounded-2xl bg-white dark:bg-[#222222] px-4 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none resize-none"
              />
            </div>
          </div>
        </div>

        {/* Footer Publish Strip */}
        <div className="px-5 py-4 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0 bg-white dark:bg-[#0B0B0B]">
          <div className="text-xs text-neutral-400 dark:text-neutral-500 truncate">
            {musicTitle ? `Nhạc: ${musicTitle} · ` : ''}
            {textLayers.length} chữ · {stickers.length} nhãn dán
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                stopStoryAudio();
                onClose();
              }}
              className="min-h-[42px] px-4 py-2 rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] text-xs font-medium text-neutral-600 dark:text-neutral-300 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={!canPublish || publishing}
              onClick={handlePublish}
              className="min-h-[42px] px-5 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{publishing ? 'Đang đăng...' : 'Đăng Signal 12h'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
