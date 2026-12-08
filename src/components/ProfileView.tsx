import React, { useMemo, useState } from 'react';
import {
  Check,
  Feather,
  Image as ImageIcon,
  Pencil,
  Plus,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  ExtendedProfileMeta,
  Intent,
  Profile,
  Signal,
} from '../types/andrenna';
import {
  COMFORT_TAGS,
  GENDER_OPTIONS,
  PRESET_AVATARS,
  PRESET_COVERS,
} from '../types/andrenna';
import { deleteSignal } from '../lib/andrennaService';
import { loadUserSettings } from '../lib/userSettings';
import { AvatarBadge } from './FloatingChrome';

export type ProfileUpdateInput = Partial<
  Pick<Profile, 'display_name' | 'handle' | 'bio' | 'comfort_tags'>
> &
  ExtendedProfileMeta;

interface ProfileViewProps {
  profile: Profile;
  activeIntent: Intent | null;
  signals: Signal[];
  onUpdateProfile: (updates: ProfileUpdateInput) => Promise<void>;
  onSignalDeleted: (signalId: string) => void;
  onOpenSettings: () => void;
  onOpenAssistant: () => void;
  onOpenSignals: () => void;
}

async function compressUpload(
  file: File,
  maxWidth: number,
  maxHeight: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ratio = Math.min(maxWidth / img.width, maxHeight / img.height, 1);
        canvas.width = Math.max(1, Math.round(img.width * ratio));
        canvas.height = Math.max(1, Math.round(img.height * ratio));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => reject(new Error('Không thể đọc ảnh.'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Không thể đọc tệp.'));
    reader.readAsDataURL(file);
  });
}

function formatHoursLeft(expiresAt: string): string {
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return 'sắp hết hạn';
  return `còn ${Math.max(1, Math.ceil(diff / (1000 * 60 * 60)))} giờ`;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  activeIntent,
  signals,
  onUpdateProfile,
  onSignalDeleted,
  onOpenSettings,
  onOpenAssistant,
  onOpenSignals,
}) => {
  const [editingIdentity, setEditingIdentity] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.display_name || '');
  const [handleDraft, setHandleDraft] = useState(profile.handle || '');
  const [savingIdentity, setSavingIdentity] = useState(false);

  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState(profile.bio || '');
  const [savingBio, setSavingBio] = useState(false);

  const [showVisualPicker, setShowVisualPicker] = useState(false);
  const [deletingSignalId, setDeletingSignalId] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const userSettings = useMemo(() => loadUserSettings(profile.id), [profile.id]);

  const mySignals = useMemo(
    () => signals.filter((s) => s.user_id === profile.id),
    [signals, profile.id]
  );

  const notifySaved = (label = 'Đã lưu thay đổi') => {
    setSavedNotice(label);
    window.setTimeout(() => {
      setSavedNotice((cur) => (cur === label ? null : cur));
    }, 2400);
  };

  const handleToggleTag = async (tag: string) => {
    const current = profile.comfort_tags || [];
    const next = current.includes(tag)
      ? current.filter((t) => t !== tag)
      : [...current, tag];
    await onUpdateProfile({ comfort_tags: next });
    notifySaved('Đã cập nhật nhãn thoải mái');
  };

  const handleSaveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = nameDraft.trim();
    const cleanHandle = handleDraft
      .trim()
      .toLowerCase()
      .replace(/^@+/, '')
      .replace(/[^a-z0-9_]/g, '');
    if (!trimmedName) return;
    setSavingIdentity(true);
    try {
      await onUpdateProfile({
        display_name: trimmedName,
        ...(cleanHandle.length >= 2 ? { handle: cleanHandle } : {}),
      });
      setEditingIdentity(false);
      notifySaved('Đã lưu thông tin hồ sơ');
    } finally {
      setSavingIdentity(false);
    }
  };

  const handleSaveBio = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBio(true);
    try {
      await onUpdateProfile({ bio: bioDraft.trim() });
      setEditingBio(false);
      notifySaved('Đã lưu giới thiệu');
    } finally {
      setSavingBio(false);
    }
  };

  const handleChangeAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressUpload(file, 200, 200);
    await onUpdateProfile({ avatar_url: dataUrl });
    notifySaved('Đã lưu ảnh đại diện');
  };

  const handleChangeCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressUpload(file, 960, 320);
    await onUpdateProfile({ cover_url: dataUrl });
    notifySaved('Đã lưu ảnh bìa');
  };

  const handleDeleteOwnSignal = async (sigId: string) => {
    if (deletingSignalId === sigId) return;
    setDeletingSignalId(sigId);
    try {
      await deleteSignal(sigId, profile.id);
      onSignalDeleted(sigId);
    } finally {
      setDeletingSignalId(null);
    }
  };

  const coverUrl = profile.cover_url || '';
  const presetCover = coverUrl.startsWith('preset:')
    ? PRESET_COVERS.find((c) => c.id === coverUrl.replace('preset:', ''))
    : PRESET_COVERS[0];

  const genderLabel = GENDER_OPTIONS.find((g) => g.value === profile.gender)?.label;

  return (
    <div className="w-full max-w-4xl mx-auto py-2 space-y-8">
      {/* Page Header */}
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111111] dark:text-[#F5F5F5]">
            Profile
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Trang cá nhân của bạn trên ANDRENNA · Tối giản và riêng tư theo nhịp riêng
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={onOpenSignals}
            className="min-h-[42px] px-4 py-2 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Đăng Signal</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[42px] px-4 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-xs font-medium text-white dark:text-[#111111] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Mở Settings</span>
          </button>
        </div>
      </div>

      {/* Hero Cover + Avatar Card */}
      <section className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] overflow-hidden pb-7">
        <div className="h-36 sm:h-48 w-full relative overflow-hidden bg-[#EAEAEA] dark:bg-[#222222]">
          {coverUrl.startsWith('data:image') ? (
            <img
              src={coverUrl}
              alt="Ảnh bìa hồ sơ"
              className="w-full h-full object-cover"
              style={{ objectPosition: `center ${profile.cover_position || 'center'}` }}
            />
          ) : (
            <div
              className="w-full h-full"
              style={{
                background:
                  presetCover?.css ||
                  'linear-gradient(135deg, #F5F5F5 0%, #E0E0E0 100%)',
              }}
            />
          )}

          <div className="absolute top-3 right-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowVisualPicker((v) => !v)}
              className="px-3 py-1.5 rounded-full bg-white/90 hover:bg-white text-[11px] font-medium text-[#111111] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ImageIcon className="w-3 h-3" />
              <span>{showVisualPicker ? 'Ẩn bộ chọn' : 'Chọn mẫu bìa & avatar'}</span>
            </button>

            <label className="px-3 py-1.5 rounded-full bg-white/90 hover:bg-white text-[11px] font-medium text-[#111111] inline-flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-3 h-3" />
              <span>Tải ảnh bìa</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleChangeCover}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        <div className="px-6 sm:px-8 -mt-10 flex items-end justify-between gap-4">
          <div className="relative">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white dark:bg-[#161616] p-1">
              <AvatarBadge
                profile={profile}
                sizeClass="w-full h-full"
                textClass="text-2xl"
              />
            </div>
            <label
              aria-label="Đổi ảnh đại diện"
              className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] flex items-center justify-center cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <input
                type="file"
                accept="image/*"
                onChange={handleChangeAvatar}
                className="sr-only"
              />
            </label>
          </div>

          {savedNotice && (
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111111] dark:text-[#F5F5F5] pb-1">
              <Check className="w-3.5 h-3.5" />
              <span>{savedNotice}</span>
            </div>
          )}
        </div>

        {/* Preset Visual Selector */}
        {showVisualPicker && (
          <div className="mx-6 sm:mx-8 mt-5 rounded-2xl bg-white dark:bg-[#1E1E1E] p-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-xs text-neutral-400 dark:text-neutral-500">
                  Biểu tượng Avatar tối giản
                </div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  {PRESET_AVATARS.map((av) => {
                    const value = `preset:${av.id}`;
                    const selected = profile.avatar_url === value;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={async () => {
                          await onUpdateProfile({ avatar_url: value });
                          notifySaved('Đã đổi avatar');
                        }}
                        aria-label={av.label}
                        className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-display cursor-pointer transition-all ${
                          selected
                            ? 'ring-2 ring-[#111111] dark:ring-[#F5F5F5] ring-offset-2 ring-offset-white dark:ring-offset-[#1E1E1E]'
                            : ''
                        }`}
                        style={{ backgroundColor: av.bg, color: av.fg }}
                      >
                        {av.symbol}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs text-neutral-400 dark:text-neutral-500">
                  Mẫu ảnh bìa & căn vị trí
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {PRESET_COVERS.map((cv) => {
                    const value = `preset:${cv.id}`;
                    const selected = profile.cover_url === value;
                    return (
                      <button
                        key={cv.id}
                        type="button"
                        onClick={async () => {
                          await onUpdateProfile({ cover_url: value });
                          notifySaved('Đã đổi mẫu bìa');
                        }}
                        className={`px-3 py-1.5 rounded-full text-xs cursor-pointer transition-colors ${
                          selected
                            ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111] font-medium'
                            : 'bg-[#F4F4F4] dark:bg-[#262626] text-neutral-600 dark:text-neutral-300'
                        }`}
                      >
                        {cv.label}
                      </button>
                    );
                  })}

                  <span className="text-neutral-300 dark:text-neutral-700">|</span>

                  {(
                    [
                      { value: 'top', label: 'Trên' },
                      { value: 'center', label: 'Giữa' },
                      { value: 'bottom', label: 'Dưới' },
                    ] as const
                  ).map((pos) => (
                    <button
                      key={pos.value}
                      type="button"
                      onClick={async () => {
                        await onUpdateProfile({ cover_position: pos.value });
                        notifySaved('Đã căn lại ảnh bìa');
                      }}
                      className={`px-2.5 py-1 rounded-full text-[11px] cursor-pointer ${
                        (profile.cover_position || 'center') === pos.value
                          ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                          : 'bg-[#F4F4F4] dark:bg-[#262626] text-neutral-500 dark:text-neutral-400'
                      }`}
                    >
                      {pos.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Identity + Meta */}
        <div className="px-6 sm:px-8 pt-4 space-y-2">
          {editingIdentity ? (
            <form onSubmit={handleSaveIdentity} className="space-y-3 pt-1 max-w-lg">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder="Tên hiển thị"
                  className="min-h-[42px] rounded-full bg-white dark:bg-[#222222] px-4 py-2 text-sm font-medium text-[#111111] dark:text-[#F5F5F5] focus:outline-none"
                />
                <input
                  type="text"
                  value={handleDraft}
                  onChange={(e) => setHandleDraft(e.target.value)}
                  placeholder="handle (không dấu)"
                  className="min-h-[42px] rounded-full bg-white dark:bg-[#222222] px-4 py-2 text-sm text-[#111111] dark:text-[#F5F5F5] focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={savingIdentity}
                  className="min-h-[38px] px-4 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-medium cursor-pointer"
                >
                  {savingIdentity ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(profile.display_name || '');
                    setHandleDraft(profile.handle || '');
                    setEditingIdentity(false);
                  }}
                  className="min-h-[38px] px-3.5 rounded-full bg-white dark:bg-[#222222] text-xs text-neutral-600 dark:text-neutral-300 cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            </form>
          ) : (
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
                {profile.display_name}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setNameDraft(profile.display_name || '');
                  setHandleDraft(profile.handle || '');
                  setEditingIdentity(true);
                }}
                aria-label="Chỉnh sửa tên và handle"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F5F5F5] cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Chỉnh sửa tên / @handle</span>
              </button>
            </div>
          )}

          <div className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 tabular-nums">
            @{profile.handle} · {profile.completed_connections} phiên trò chuyện ·{' '}
            {mySignals.length} Signal đang bật
            {genderLabel ? ` · ${genderLabel}` : ''}
            {userSettings.showBirthDateOnProfile && profile.birth_date
              ? ` · ${profile.birth_date}`
              : ''}
          </div>
        </div>
      </section>

      {/* Two-Column Body: Bio & Tags + Intent & Signals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Bio */}
          <section className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-[#111111] dark:text-[#F5F5F5]">
                Giới thiệu nhịp giao tiếp
              </h3>
              {!editingBio && (
                <button
                  type="button"
                  onClick={() => {
                    setBioDraft(profile.bio || '');
                    setEditingBio(true);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-[#111111] dark:hover:text-[#F5F5F5] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Sửa</span>
                </button>
              )}
            </div>

            {editingBio ? (
              <form onSubmit={handleSaveBio} className="space-y-3">
                <textarea
                  rows={3}
                  value={bioDraft}
                  onChange={(e) => setBioDraft(e.target.value)}
                  placeholder="Viết vài dòng nhẹ nhàng về sở thích hoặc nhịp độ bạn thích..."
                  className="w-full rounded-2xl bg-white dark:bg-[#222222] px-4 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none resize-none"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={savingBio}
                    className="min-h-[38px] px-4 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-medium cursor-pointer"
                  >
                    {savingBio ? 'Đang lưu...' : 'Lưu'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBioDraft(profile.bio || '');
                      setEditingBio(false);
                    }}
                    className="min-h-[38px] px-4 rounded-full bg-white dark:bg-[#222222] text-xs text-neutral-600 dark:text-neutral-300 cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              </form>
            ) : (
              <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                {profile.bio ||
                  'Chưa có giới thiệu — bạn có thể thêm vài dòng nhẹ nhàng bất cứ lúc nào.'}
              </p>
            )}
          </section>

          {/* Comfort Tags */}
          <section className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-6 space-y-3.5">
            <div className="space-y-0.5">
              <h3 className="font-display text-base font-semibold text-[#111111] dark:text-[#F5F5F5]">
                Nhãn thoải mái
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Giúp AI Assistant và người cùng tần số hiểu ranh giới giao tiếp của bạn
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {COMFORT_TAGS.map((tag) => {
                const active = (profile.comfort_tags || []).includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleToggleTag(tag)}
                    className={`inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                        : 'bg-white text-neutral-600 hover:text-[#111111] dark:bg-[#222222] dark:text-neutral-300 dark:hover:text-[#F5F5F5]'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Active Intent */}
          <section className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-[#111111] dark:text-[#F5F5F5]">
                Intent đang hoạt động
              </h3>
              <button
                type="button"
                onClick={onOpenAssistant}
                className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-[#111111] dark:hover:text-[#F5F5F5] cursor-pointer"
              >
                <Feather className="w-3.5 h-3.5" />
                <span>AI Assistant</span>
              </button>
            </div>

            {activeIntent ? (
              <div className="space-y-1.5">
                <div className="text-sm font-medium text-[#111111] dark:text-[#F5F5F5]">
                  {activeIntent.inferred_topic || 'Kết nối nhẹ nhàng'}
                </div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  Nhịp độ {activeIntent.pace === 'slow' ? 'chậm rãi' : 'dịu nhẹ'} ·{' '}
                  {activeIntent.seeking.slice(0, 3).join(', ')}
                </div>
              </div>
            ) : (
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                Chưa có Intent nào. Hãy trò chuyện với AI Assistant khi bạn muốn tìm người cùng tần số.
              </p>
            )}
          </section>

          {/* My Active Signals */}
          <section className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-6 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-[#111111] dark:text-[#F5F5F5]">
                Signals 12h của bạn
              </h3>
              <button
                type="button"
                onClick={onOpenSignals}
                className="text-xs font-medium text-neutral-500 hover:text-[#111111] dark:hover:text-[#F5F5F5] cursor-pointer"
              >
                Xem danh sách
              </button>
            </div>

            {mySignals.length === 0 ? (
              <div className="space-y-3">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Chưa có signals nào bạn đăng trong 12 giờ qua.
                </p>
                <button
                  type="button"
                  onClick={onOpenSignals}
                  className="min-h-[38px] px-4 py-1.5 rounded-full bg-white hover:bg-neutral-100 dark:bg-[#222222] dark:hover:bg-[#2A2A2A] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
                >
                  Tạo Signal mới
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {mySignals.map((sig) => (
                  <div
                    key={sig.id}
                    className="rounded-2xl bg-white dark:bg-[#222222] p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="text-xs text-neutral-400 dark:text-neutral-500 tabular-nums">
                        {sig.symbol || '✦'} · {formatHoursLeft(sig.expires_at)}
                        {sig.story_data?.music_title
                          ? ` · ${sig.story_data.music_title}`
                          : ''}
                      </div>
                      <p className="text-sm text-[#111111] dark:text-[#F5F5F5] line-clamp-2">
                        {sig.caption}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={deletingSignalId === sig.id}
                      onClick={() => handleDeleteOwnSignal(sig.id)}
                      aria-label="Xóa Signal"
                      className="w-8 h-8 rounded-full bg-[#F4F4F4] hover:bg-neutral-200 dark:bg-[#2E2E2E] text-neutral-400 hover:text-red-500 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
