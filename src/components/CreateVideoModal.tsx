import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Film,
  FolderHeart,
  Link2,
  Plus,
  Sparkles,
  Upload,
  Video,
  X,
} from 'lucide-react';
import type { Profile } from '../types/andrenna';
import {
  INTENT_TAGS,
  SAMPLE_VIDEO_PRESETS,
  extractVideoThumbnail,
  extractYouTubeId,
  saveVideoBlob,
  type IntentTagId,
  type SampleVideoPreset,
  type VideoPost,
  type VideoPostKind,
} from '../lib/videoFeedStore';

interface CreateVideoModalProps {
  open: boolean;
  defaultKind: VideoPostKind;
  currentUser: Profile;
  onClose: () => void;
  onPublished: (post: VideoPost) => void;
}

function formatSecondsDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:15';
  const total = Math.round(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const CreateVideoModal: React.FC<CreateVideoModalProps> = ({
  open,
  defaultKind,
  currentUser,
  onClose,
  onPublished,
}) => {
  const [kind, setKind] = useState<VideoPostKind>(defaultKind);
  const [selectedIntents, setSelectedIntents] = useState<IntentTagId[]>([]);
  const [customIntentNote, setCustomIntentNote] = useState('');
  const [sourceMode, setSourceMode] = useState<'file' | 'sample' | 'url'>('file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string>('');
  const [videoLink, setVideoLink] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [detectedDuration, setDetectedDuration] = useState<string>('0:15');
  const [generatedPosterUrl, setGeneratedPosterUrl] = useState<string | undefined>(undefined);
  const [isExtractingMeta, setIsExtractingMeta] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setKind(defaultKind);
      setErrorMsg(null);
    }
  }, [open, defaultKind]);

  useEffect(() => {
    return () => {
      if (filePreviewUrl) {
        try {
          URL.revokeObjectURL(filePreviewUrl);
        } catch {
          // ignore
        }
      }
    };
  }, [filePreviewUrl]);

  if (!open) return null;

  const activePreviewUrl =
    sourceMode === 'file'
      ? filePreviewUrl
      : sourceMode === 'sample' && selectedPresetId
      ? SAMPLE_VIDEO_PRESETS.find((p) => p.id === selectedPresetId)?.videoUrl || ''
      : videoLink.trim();

  const handleProcessFile = async (file: File) => {
    setErrorMsg(null);
    if (!file.type.startsWith('video/')) {
      setErrorMsg('Vui lòng chọn file video hợp lệ (.mp4, .webm, .mov, v.v.).');
      return;
    }

    if (filePreviewUrl) {
      try {
        URL.revokeObjectURL(filePreviewUrl);
      } catch {
        // ignore
      }
    }

    setSelectedFile(file);
    const preview = URL.createObjectURL(file);
    setFilePreviewUrl(preview);

    // Auto fill title if empty
    if (!title.trim()) {
      const cleanName = file.name
        .replace(/\.[^/.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .trim();
      if (cleanName) {
        setTitle(cleanName.charAt(0).toUpperCase() + cleanName.slice(1));
      }
    }

    // Auto extract thumbnail and duration via Canvas
    setIsExtractingMeta(true);
    try {
      const meta = await extractVideoThumbnail(file);
      if (meta.posterUrl) {
        setGeneratedPosterUrl(meta.posterUrl);
      }
      if (meta.durationSeconds) {
        setDetectedDuration(formatSecondsDuration(meta.durationSeconds));
      }
    } catch {
      // Fallback cleanly
    } finally {
      setIsExtractingMeta(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    handleProcessFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
  };

  const handleSelectPreset = (preset: SampleVideoPreset) => {
    setErrorMsg(null);
    setSelectedPresetId(preset.id);
    setKind(preset.kind);
    setDetectedDuration(preset.durationLabel);
    if (!title.trim() || title === preset.name) {
      setTitle(preset.name);
    }
    if (!description.trim() || description === preset.tagline) {
      setDescription(preset.tagline);
    }
    if (preset.customNote && !customIntentNote.trim()) {
      setCustomIntentNote(preset.customNote);
    }
    if (selectedIntents.length === 0) {
      setSelectedIntents(preset.defaultIntents);
    }
  };

  const toggleIntent = (intentId: IntentTagId) => {
    setErrorMsg(null);
    setSelectedIntents((prev) =>
      prev.includes(intentId)
        ? prev.filter((id) => id !== intentId)
        : [...prev, intentId]
    );
  };

  const resetForm = () => {
    if (filePreviewUrl) {
      try {
        URL.revokeObjectURL(filePreviewUrl);
      } catch {
        // ignore
      }
    }
    setSelectedIntents([]);
    setCustomIntentNote('');
    setSelectedFile(null);
    setFilePreviewUrl('');
    setVideoLink('');
    setSelectedPresetId(null);
    setTitle('');
    setDescription('');
    setGeneratedPosterUrl(undefined);
    setDetectedDuration('0:15');
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (selectedIntents.length === 0) {
      setErrorMsg('Vui lòng chọn ít nhất 1 thẻ ý định trước khi đăng.');
      return;
    }

    if (sourceMode === 'file' && !selectedFile) {
      setErrorMsg('Vui lòng chọn hoặc kéo thả một file video từ thiết bị.');
      return;
    }

    if (sourceMode === 'sample' && !selectedPresetId) {
      setErrorMsg('Vui lòng chọn một video mẫu trong danh sách.');
      return;
    }

    if (sourceMode === 'url') {
      const trimmedUrl = videoLink.trim();
      if (!trimmedUrl) {
        setErrorMsg('Vui lòng dán đường dẫn video (.mp4, .webm, hoặc link YouTube).');
        return;
      }
      if (!/^https?:\/\/|^\/|^blob:/i.test(trimmedUrl)) {
        setErrorMsg('Đường dẫn video cần bắt đầu bằng https:// hoặc http://.');
        return;
      }
    }

    const cleanTitle =
      title.trim() ||
      customIntentNote.trim() ||
      (kind === 'frame' ? 'Frame ý định mới' : 'Journal ý định mới');

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const postId = `user-${kind}-${Date.now()}`;
      let finalUrl = '';
      let blobKey: string | undefined;

      if (sourceMode === 'file' && selectedFile) {
        blobKey = `blob-${postId}`;
        finalUrl = await saveVideoBlob(blobKey, selectedFile);
      } else if (sourceMode === 'sample' && selectedPresetId) {
        const found = SAMPLE_VIDEO_PRESETS.find((p) => p.id === selectedPresetId);
        finalUrl = found?.videoUrl || '/samples/journal-quiet.mp4';
      } else {
        finalUrl = videoLink.trim();
      }

      const newPost: VideoPost = {
        id: postId,
        kind,
        title: cleanTitle,
        description: description.trim(),
        videoUrl: finalUrl,
        blobKey,
        posterColor: '#141414',
        posterUrl: generatedPosterUrl,
        intents: selectedIntents,
        customIntentNote: customIntentNote.trim() || undefined,
        authorId: currentUser.id,
        authorName: currentUser.display_name || 'Bạn',
        authorHandle: currentUser.handle || 'andrenna_member',
        createdAt: new Date().toISOString(),
        durationLabel: detectedDuration,
        isUserOwned: true,
        likesCount: 0,
        likedByMe: false,
        savedByMe: false,
      };

      onPublished(newPost);
      resetForm();
      onClose();
    } catch {
      setErrorMsg('Không thể lưu video trên trình duyệt lúc này. Bạn thử chọn file nhẹ hơn hoặc dùng video mẫu nhé.');
    } finally {
      setSubmitting(false);
    }
  };

  const isYouTube = extractYouTubeId(activePreviewUrl);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chia sẻ ý định mới"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#141414] border border-black/10 dark:border-white/15 p-5 sm:p-6 space-y-5 max-h-[92dvh] overflow-y-auto calm-scroll shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Chia sẻ theo ý định
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
              {kind === 'frame' ? 'Đăng Frame ngắn' : 'Viết & đăng Journal'}
            </h2>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Đóng"
            className="w-9 h-9 rounded-full bg-[#F4F4F4] dark:bg-[#222222] text-[#111111] dark:text-[#F5F5F5] flex items-center justify-center cursor-pointer hover:bg-neutral-200 dark:hover:bg-[#2A2A2A] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Step 1: Frame vs Journal */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setKind('frame')}
              className={`rounded-2xl p-3 text-left transition-colors cursor-pointer flex items-start gap-2.5 ${
                kind === 'frame'
                  ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                  : 'bg-[#F6F6F5] dark:bg-[#1E1E1E] text-[#111111] dark:text-[#F5F5F5]'
              }`}
            >
              <Film className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-semibold">Frame (Khung hình ngắn)</div>
                <div
                  className={`text-[11px] ${
                    kind === 'frame'
                      ? 'text-white/75 dark:text-black/70'
                      : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  Khung dọc 9:16, lặp lại nhẹ nhàng
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setKind('journal')}
              className={`rounded-2xl p-3 text-left transition-colors cursor-pointer flex items-start gap-2.5 ${
                kind === 'journal'
                  ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                  : 'bg-[#F6F6F5] dark:bg-[#1E1E1E] text-[#111111] dark:text-[#F5F5F5]'
              }`}
            >
              <Video className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-semibold">Journal (Nhật ký)</div>
                <div
                  className={`text-[11px] ${
                    kind === 'journal'
                      ? 'text-white/75 dark:text-black/70'
                      : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  Nhật ký ý định & video ngang 16:9
                </div>
              </div>
            </button>
          </div>

          {/* Step 2: INTENT FIRST */}
          <div className="space-y-3 rounded-2xl bg-[#F9F9F8] dark:bg-[#1A1A1A] p-4 border border-black/6 dark:border-white/10">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                1. Chọn ý định chính của bạn
              </span>
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                Đã chọn {selectedIntents.length}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {INTENT_TAGS.map((tag) => {
                const active = selectedIntents.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleIntent(tag.id)}
                    className={`min-h-[34px] px-3 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FACC15] text-[#111111] font-semibold'
                        : 'bg-white dark:bg-[#242424] text-neutral-700 dark:text-neutral-300 border border-black/8 dark:border-white/10 hover:text-[#111111] dark:hover:text-white'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                    <span>{tag.label}</span>
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              value={customIntentNote}
              onChange={(e) => setCustomIntentNote(e.target.value)}
              placeholder="Dòng ý định riêng (tùy chọn): 'Muốn tìm bạn học cùng tối nay', 'Cần một góc yên để thở'..."
              className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#222222] border border-black/8 dark:border-white/10 px-3.5 py-2 text-xs text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
            />
          </div>

          {/* Step 3: Gắn video từ Máy, Kho mẫu, hoặc URL */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                2. Nguồn video
              </span>
              <div className="inline-flex items-center rounded-full bg-[#F4F4F4] dark:bg-[#1E1E1E] p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setSourceMode('file');
                    setErrorMsg(null);
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    sourceMode === 'file'
                      ? 'bg-[#FACC15] text-[#111111] font-semibold'
                      : 'text-neutral-600 dark:text-neutral-300'
                  }`}
                >
                  <Upload className="w-3 h-3" />
                  <span>Từ thiết bị</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSourceMode('sample');
                    setErrorMsg(null);
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    sourceMode === 'sample'
                      ? 'bg-[#FACC15] text-[#111111] font-semibold'
                      : 'text-neutral-600 dark:text-neutral-300'
                  }`}
                >
                  <FolderHeart className="w-3 h-3" />
                  <span>Video mẫu</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSourceMode('url');
                    setErrorMsg(null);
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    sourceMode === 'url'
                      ? 'bg-[#FACC15] text-[#111111] font-semibold'
                      : 'text-neutral-600 dark:text-neutral-300'
                  }`}
                >
                  <Link2 className="w-3 h-3" />
                  <span>Dán liên kết</span>
                </button>
              </div>
            </div>

            {/* MODE 1: FILE FROM DEVICE WITH DRAG & DROP */}
            {sourceMode === 'file' && (
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`rounded-2xl border-2 border-dashed p-4 transition-all cursor-pointer text-center space-y-2 ${
                  isDragging
                    ? 'border-[#FACC15] bg-[#FEF9C3]/20 dark:bg-[#2A2410]/40'
                    : selectedFile
                    ? 'border-black/20 dark:border-white/20 bg-[#F9F9F8] dark:bg-[#1B1B1B]'
                    : 'border-black/15 dark:border-white/15 bg-[#F9F9F8] dark:bg-[#1B1B1B] hover:border-black/30 dark:hover:border-white/30'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/*"
                  onChange={handleFileChange}
                  className="sr-only"
                  aria-label="Chọn file video từ thiết bị"
                />

                <div className="flex flex-col items-center justify-center gap-1.5">
                  <div className="w-10 h-10 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] flex items-center justify-center">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    {selectedFile ? selectedFile.name : 'Kéo thả video vào đây hoặc bấm để chọn'}
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {selectedFile
                      ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · Đã trích xuất ảnh bìa & sẵn sàng`
                      : 'Hỗ trợ .mp4, .webm, .mov — lưu trữ an toàn & mượt mà trên trình duyệt'}
                  </div>
                </div>

                {isExtractingMeta && (
                  <div className="text-[11px] text-[#CA8A04] dark:text-[#FACC15] inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3 animate-spin" />
                    <span>Đang trích xuất ảnh xem trước video...</span>
                  </div>
                )}
              </div>
            )}

            {/* MODE 2: SAMPLES PRESETS */}
            {sourceMode === 'sample' && (
              <div className="space-y-2">
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Chọn 1 clip có sẵn để thử nghiệm đăng video và trải nghiệm ngay:
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {SAMPLE_VIDEO_PRESETS.map((p) => {
                    const active = selectedPresetId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleSelectPreset(p)}
                        className={`p-2.5 rounded-2xl text-left border transition-all cursor-pointer ${
                          active
                            ? 'border-[#FACC15] bg-[#FEF9C3]/40 dark:bg-[#2A2410]/70'
                            : 'border-black/5 dark:border-white/10 bg-[#F9F9F8] dark:bg-[#1B1B1B] hover:border-black/20'
                        }`}
                      >
                        <div className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
                          {p.name}
                        </div>
                        <div className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate">
                          {p.tagline}
                        </div>
                        <div className="mt-1 text-[10px] font-medium text-[#CA8A04] dark:text-[#FACC15] uppercase tracking-wider">
                          {p.kind} · {p.durationLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* MODE 3: URL (Direct MP4 or YouTube) */}
            {sourceMode === 'url' && (
              <div className="space-y-1.5">
                <input
                  type="url"
                  value={videoLink}
                  onChange={(e) => {
                    setVideoLink(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="Dán link https://.../video.mp4 hoặc link YouTube..."
                  aria-label="Đường dẫn video"
                  className="w-full min-h-[42px] rounded-2xl bg-[#F9F9F8] dark:bg-[#1E1E1E] border border-black/10 dark:border-white/10 px-4 py-2 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                />
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 px-1">
                  Hỗ trợ link video phát trực tiếp (.mp4, .webm) hoặc link YouTube / YouTube Shorts.
                </div>
              </div>
            )}

            {/* Live Video Preview Box */}
            {activePreviewUrl && (
              <div className="rounded-2xl overflow-hidden bg-black max-h-52 flex items-center justify-center relative">
                {isYouTube ? (
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${isYouTube}?rel=0&modestbranding=1`}
                    title="Xem trước"
                    className="w-full h-48 border-0"
                    allowFullScreen
                  />
                ) : (
                  <video
                    src={activePreviewUrl}
                    poster={generatedPosterUrl}
                    controls
                    playsInline
                    muted
                    onLoadedMetadata={(e) => {
                      const sec = e.currentTarget.duration;
                      setDetectedDuration(formatSecondsDuration(sec));
                    }}
                    className="w-full max-h-52 object-contain"
                  />
                )}
              </div>
            )}
          </div>

          {/* Step 4: Tiêu đề & Dòng ghi chú */}
          <div className="space-y-2.5">
            <span className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] block">
              3. Tiêu đề & dòng ghi chú ngắn
            </span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                kind === 'frame'
                  ? 'Một dòng ngắn cho khung hình này...'
                  : 'Tiêu đề nhật ký...'
              }
              className="w-full min-h-[42px] rounded-2xl bg-[#F9F9F8] dark:bg-[#1E1E1E] border border-black/8 dark:border-white/10 px-4 py-2 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
            />
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ghi chú nhẹ nhàng kèm theo (tùy chọn)..."
              className="w-full rounded-2xl bg-[#F9F9F8] dark:bg-[#1E1E1E] border border-black/8 dark:border-white/10 px-4 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#FACC15] resize-none"
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 px-4 py-2.5 text-xs text-red-700 dark:text-red-300"
            >
              {errorMsg}
            </div>
          )}

          {/* Submit */}
          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="min-h-[42px] px-5 py-2 rounded-full bg-[#F4F4F4] dark:bg-[#222222] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] cursor-pointer hover:bg-neutral-200 dark:hover:bg-[#2A2A2A] transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[42px] px-6 py-2 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>
                {submitting
                  ? 'Đang lưu video...'
                  : kind === 'frame'
                  ? 'Đăng Frame'
                  : 'Đăng Journal'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
