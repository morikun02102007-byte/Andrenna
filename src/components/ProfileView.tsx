import React, { useState } from 'react';
import { Check, Compass, LogOut, Pencil, Upload, Users, X } from 'lucide-react';
import {
  COMFORT_TAGS,
  GENDER_OPTIONS,
  PRESET_COVERS,
  type Intent,
  type Profile,
} from '../types/andrenna';
import { updateProfile } from '../lib/andrennaService';
import { AvatarBadge } from './FloatingChrome';
import type { InfoRoute } from './MinimalFooter';

interface ProfileContentProps {
  profile: Profile;
  activeIntent: Intent | null;
  onProfileUpdated: (updated: Profile) => void;
  onSeedDemo: () => Promise<void>;
  seeding: boolean;
  seedFeedback: string | null;
  onSignOut: () => Promise<void>;
  onReplayOnboarding: () => void;
  onOpenInfo: (route: InfoRoute) => void;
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

const ProfileCore: React.FC<ProfileContentProps> = ({
  profile,
  activeIntent,
  onProfileUpdated,
  onSeedDemo,
  seeding,
  seedFeedback,
  onSignOut,
  onReplayOnboarding,
  onOpenInfo,
}) => {
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState(profile.bio || '');
  const [savingBio, setSavingBio] = useState(false);

  const handleToggleTag = async (tag: string) => {
    const current = profile.comfort_tags || [];
    const next = current.includes(tag)
      ? current.filter((t) => t !== tag)
      : [...current, tag];
    const updated = await updateProfile(profile.id, { comfort_tags: next });
    if (updated) onProfileUpdated(updated);
  };

  const handleSaveBio = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBio(true);
    try {
      const updated = await updateProfile(profile.id, { bio: bioDraft.trim() });
      if (updated) onProfileUpdated(updated);
      setEditingBio(false);
    } finally {
      setSavingBio(false);
    }
  };

  const handleChangeAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressUpload(file, 160, 160);
    const updated = await updateProfile(profile.id, { avatar_url: dataUrl });
    if (updated) onProfileUpdated(updated);
  };

  const handleChangeCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressUpload(file, 720, 260);
    const updated = await updateProfile(profile.id, { cover_url: dataUrl });
    if (updated) onProfileUpdated(updated);
  };

  const coverUrl = profile.cover_url || '';
  const presetCover = coverUrl.startsWith('preset:')
    ? PRESET_COVERS.find((c) => c.id === coverUrl.replace('preset:', ''))
    : PRESET_COVERS[0];

  const genderLabel = GENDER_OPTIONS.find((g) => g.value === profile.gender)?.label;

  return (
    <div className="space-y-8">
      {/* Cover + Avatar Showcase */}
      <div className="rounded-3xl bg-[#F7F7F7] overflow-hidden pb-6">
        <div className="h-32 sm:h-40 w-full relative overflow-hidden bg-[#EAEAEA]">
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
                  presetCover?.css || 'linear-gradient(135deg, #F5F5F5 0%, #E0E0E0 100%)',
              }}
            />
          )}

          <label className="absolute top-3 right-3 px-3 py-1.5 rounded-full bg-white/90 text-[11px] font-medium text-[#111111] inline-flex items-center gap-1.5 cursor-pointer hover:bg-white">
            <Upload className="w-3 h-3" />
            <span>Đổi ảnh bìa</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleChangeCover}
              className="sr-only"
            />
          </label>
        </div>

        <div className="px-6 -mt-9 flex items-end justify-between gap-4">
          <div className="relative group">
            <div className="w-18 h-18 rounded-full bg-white p-1">
              <AvatarBadge
                profile={profile}
                sizeClass="w-full h-full"
                textClass="text-xl"
              />
            </div>
            <label
              aria-label="Đổi ảnh đại diện"
              className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-[#111111] text-white flex items-center justify-center cursor-pointer"
            >
              <Upload className="w-3 h-3" />
              <input
                type="file"
                accept="image/*"
                onChange={handleChangeAvatar}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        <div className="px-6 pt-3 space-y-1">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111111]">
            {profile.display_name}
          </h2>
          <div className="text-xs sm:text-sm text-neutral-500 tabular-nums">
            @{profile.handle} · {profile.completed_connections} phiên trò chuyện
            {genderLabel ? ` · ${genderLabel}` : ''}
            {profile.birth_date ? ` · ${profile.birth_date}` : ''}
          </div>
        </div>
      </div>

      {/* Bio */}
      <div className="space-y-2">
        <div className="text-xs text-neutral-400">Giới thiệu về nhịp độ của bạn</div>
        {editingBio ? (
          <form onSubmit={handleSaveBio} className="space-y-3">
            <textarea
              rows={3}
              value={bioDraft}
              onChange={(e) => setBioDraft(e.target.value)}
              placeholder="Viết vài dòng nhẹ nhàng về sở thích hoặc cách bạn thích trò chuyện..."
              className="w-full rounded-2xl bg-[#F4F4F4] px-4 py-3 text-sm text-[#111111] focus:outline-none resize-none"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={savingBio}
                className="min-h-[40px] px-4 py-2 rounded-full bg-[#111111] text-white text-xs font-medium cursor-pointer"
              >
                {savingBio ? 'Đang lưu...' : 'Lưu'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setBioDraft(profile.bio || '');
                  setEditingBio(false);
                }}
                className="min-h-[40px] px-4 py-2 rounded-full bg-[#F4F4F4] text-xs text-neutral-600 cursor-pointer"
              >
                Hủy
              </button>
            </div>
          </form>
        ) : (
          <div>
            <p className="text-sm text-neutral-700 leading-relaxed">
              {profile.bio || 'Chưa có giới thiệu—bạn có thể thêm vài dòng bất cứ lúc nào.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setBioDraft(profile.bio || '');
                setEditingBio(true);
              }}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-neutral-400 hover:text-[#111111] cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Chỉnh sửa giới thiệu</span>
            </button>
          </div>
        )}
      </div>

      {/* Comfort Preferences */}
      <div className="space-y-3">
        <div className="text-xs text-neutral-400">Nhãn thoải mái</div>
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
                    ? 'bg-[#111111] text-white'
                    : 'bg-[#F4F4F4] text-neutral-600 hover:text-[#111111]'
                }`}
              >
                {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                <span>{tag}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Intent */}
      <div className="space-y-2">
        <div className="text-xs text-neutral-400">Intent đang hoạt động</div>
        <div className="rounded-3xl bg-[#F7F7F7] p-5">
          {activeIntent ? (
            <div className="space-y-1">
              <div className="text-sm font-medium text-[#111111]">
                {activeIntent.inferred_topic || 'Kết nối nhẹ nhàng'}
              </div>
              <div className="text-xs text-neutral-500">
                Nhịp độ {activeIntent.pace === 'slow' ? 'chậm rãi' : 'dịu nhẹ'} ·{' '}
                {activeIntent.seeking.slice(0, 3).join(', ')}
              </div>
            </div>
          ) : (
            <p className="text-xs text-neutral-500">
              Chưa có Intent nào. Hãy trò chuyện cùng AI Assistant khi bạn muốn tìm người cùng tần số.
            </p>
          )}
        </div>
      </div>

      {/* Pháp lý & Quyền riêng tư */}
      <div className="space-y-2.5">
        <div className="text-xs text-neutral-400">Pháp lý & Quyền riêng tư</div>
        <div className="rounded-3xl bg-[#F7F7F7] p-5 space-y-3">
          {profile.legal_consent ? (
            <div className="text-xs text-neutral-600 leading-relaxed">
              Đã xác nhận đồng ý{' '}
              <span className="font-medium text-[#111111]">
                Điều khoản v{profile.legal_consent.terms_version}
              </span>{' '}
              &{' '}
              <span className="font-medium text-[#111111]">
                Quyền riêng tư v{profile.legal_consent.privacy_version}
              </span>{' '}
              vào{' '}
              {new Date(profile.legal_consent.accepted_at).toLocaleString('vi-VN')}
            </div>
          ) : (
            <div className="text-xs text-neutral-500">
              Chưa ghi nhận xác nhận điều khoản phiên bản mới nhất.
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onOpenInfo('hub')}
              className="px-3 py-1.5 rounded-full bg-white hover:bg-neutral-100 text-xs font-medium text-[#111111] transition-colors cursor-pointer"
            >
              Legal Center
            </button>
            <button
              type="button"
              onClick={() => onOpenInfo('account-deletion')}
              className="px-3 py-1.5 rounded-full bg-white hover:bg-neutral-100 text-xs font-medium text-[#111111] transition-colors cursor-pointer"
            >
              Xóa tài khoản & dữ liệu
            </button>
            <button
              type="button"
              onClick={() => onOpenInfo('about')}
              className="px-3 py-1.5 rounded-full bg-white hover:bg-neutral-100 text-xs font-medium text-[#111111] transition-colors cursor-pointer"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => onOpenInfo('contact')}
              className="px-3 py-1.5 rounded-full bg-white hover:bg-neutral-100 text-xs font-medium text-[#111111] transition-colors cursor-pointer"
            >
              Contact
            </button>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-3 pt-2">
        <button
          type="button"
          onClick={onReplayOnboarding}
          className="w-full min-h-[46px] px-5 py-2.5 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] text-sm font-medium text-[#111111] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Compass className="w-4 h-4" />
          <span>Xem lại hướng dẫn sử dụng</span>
        </button>

        <button
          type="button"
          onClick={onSeedDemo}
          disabled={seeding}
          className="w-full min-h-[46px] px-5 py-2.5 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] text-sm font-medium text-[#111111] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
        >
          <Users className="w-4 h-4" />
          <span>{seeding ? 'Đang tạo...' : 'Tạo 6 thành viên mẫu'}</span>
        </button>

        {seedFeedback && (
          <p className="text-xs text-neutral-500 text-center">{seedFeedback}</p>
        )}

        <button
          type="button"
          onClick={onSignOut}
          className="w-full min-h-[46px] px-5 py-2.5 rounded-full bg-[#111111] hover:bg-neutral-800 text-sm font-medium text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </div>
  );
};

export const ProfileView: React.FC<ProfileContentProps> = (props) => {
  return (
    <div className="w-full max-w-2xl mx-auto py-4">
      <ProfileCore {...props} />
    </div>
  );
};

interface MobileProfileDrawerProps extends ProfileContentProps {
  open: boolean;
  onClose: () => void;
}

export const MobileProfileDrawer: React.FC<MobileProfileDrawerProps> = ({
  open,
  onClose,
  ...rest
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 md:hidden bg-black/35 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Menu cá nhân"
    >
      <div className="w-[88%] max-w-sm h-full bg-white overflow-y-auto calm-scroll p-6 space-y-6">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-neutral-400">Hồ sơ của bạn</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng menu"
            className="w-10 h-10 rounded-full bg-[#F4F4F4] flex items-center justify-center text-[#111111] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ProfileCore {...rest} />
      </div>
    </div>
  );
};
