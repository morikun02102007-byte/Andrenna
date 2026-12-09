import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Compass,
  Eye,
  LogOut,
  ShieldCheck,
  Sliders,
  User,
} from 'lucide-react';
import type { Profile } from '../types/andrenna';
import { COMFORT_TAGS, GENDER_OPTIONS } from '../types/andrenna';
import {
  loadUserSettings,
  saveUserSettings,
  type DefaultPaceMode,
  type FontScaleMode,
  type UserSettings,
} from '../lib/userSettings';
import { useLanguage } from '../lib/i18n';
import { LanguageSwitcher } from './LanguageSwitcher';
import type { InfoRoute } from './MinimalFooter';
import type { ProfileUpdateInput } from './ProfileView';
import { ThemeSwitcher } from './ThemeSwitcher';

type SettingsTab = 'account' | 'appearance' | 'privacy' | 'legal';

interface SettingsViewProps {
  profile: Profile;
  onUpdateProfile: (updates: ProfileUpdateInput) => Promise<void>;
  onOpenProfile: () => void;
  onOpenAccountSwitcher: () => void;
  onReplayOnboarding: () => void;
  onOpenInfo: (route: InfoRoute) => void;
  onSignOut: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  onUpdateProfile,
  onOpenProfile,
  onOpenAccountSwitcher,
  onReplayOnboarding,
  onOpenInfo,
  onSignOut,
}) => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<SettingsTab>('account');

  const settingsTabs: Array<{
    id: SettingsTab;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'account',
      label: t.settings.tabs.account.label,
      description: t.settings.tabs.account.description,
      icon: User,
    },
    {
      id: 'appearance',
      label: t.settings.tabs.appearance.label,
      description: t.settings.tabs.appearance.description,
      icon: Eye,
    },
    {
      id: 'privacy',
      label: t.settings.tabs.privacy.label,
      description: t.settings.tabs.privacy.description,
      icon: Sliders,
    },
    {
      id: 'legal',
      label: t.settings.tabs.legal.label,
      description: t.settings.tabs.legal.description,
      icon: ShieldCheck,
    },
  ];
  const [settings, setSettings] = useState<UserSettings>(() =>
    loadUserSettings(profile.id)
  );

  const [firstName, setFirstName] = useState(profile.first_name || '');
  const [lastName, setLastName] = useState(profile.last_name || '');
  const [displayName, setDisplayName] = useState(profile.display_name || '');
  const [handle, setHandle] = useState(profile.handle || '');
  const [birthDate, setBirthDate] = useState(profile.birth_date || '');
  const [gender, setGender] = useState(profile.gender || 'prefer_not_to_say');
  const [savingAccount, setSavingAccount] = useState(false);

  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const flashNotice = (label = 'Đã lưu cài đặt') => {
    setSavedNotice(label);
    window.setTimeout(() => {
      setSavedNotice((cur) => (cur === label ? null : cur));
    }, 2400);
  };

  const updatePref = <K extends keyof UserSettings>(
    key: K,
    value: UserSettings[K],
    notice = 'Đã cập nhật tùy chọn'
  ) => {
    const next = saveUserSettings(profile.id, { ...settings, [key]: value });
    setSettings(next);
    flashNotice(notice);
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanDisplay =
      displayName.trim() || `${firstName.trim()} ${lastName.trim()}`.trim();
    if (!cleanDisplay) return;
    setSavingAccount(true);
    try {
      await onUpdateProfile({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        display_name: cleanDisplay,
        handle: handle.trim(),
        birth_date: birthDate,
        gender,
      });
      flashNotice('Đã lưu thông tin tài khoản');
    } finally {
      setSavingAccount(false);
    }
  };

  const handleToggleComfortTag = async (tag: string) => {
    const current = profile.comfort_tags || [];
    const next = current.includes(tag)
      ? current.filter((t) => t !== tag)
      : [...current, tag];
    await onUpdateProfile({ comfort_tags: next });
    flashNotice('Đã cập nhật nhãn thoải mái');
  };

  return (
    <div className="w-full max-w-5xl mx-auto py-2 space-y-8">
      {/* Header */}
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111111] dark:text-[#F5F5F5]">
            {t.settings.title}
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {t.settings.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111111] dark:text-[#F5F5F5]">
              <Check className="w-3.5 h-3.5" />
              <span>{savedNotice}</span>
            </span>
          )}
          <button
            type="button"
            onClick={onOpenProfile}
            className="min-h-[42px] px-4 py-2 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <User className="w-3.5 h-3.5" />
            <span>{t.settings.viewProfile}</span>
          </button>
        </div>
      </div>

      {/* 2-Column Settings Architecture */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left Navigation */}
        <aside className="md:col-span-4 space-y-1.5 md:sticky md:top-24">
          <div className="flex md:flex-col gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {settingsTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`text-left rounded-2xl px-4 py-3 flex items-start gap-3 transition-colors shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                      : 'bg-[#F7F7F7] hover:bg-[#EFEFEF] dark:bg-[#161616] dark:hover:bg-[#1F1F1F] text-[#111111] dark:text-[#F5F5F5]'
                  }`}
                >
                  <Icon className="w-4 h-4 mt-0.5 shrink-0 opacity-80" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium whitespace-nowrap">
                      {tab.label}
                    </div>
                    <div
                      className={`hidden md:block text-[11px] truncate ${
                        active
                          ? 'text-white/75 dark:text-black/70'
                          : 'text-neutral-500 dark:text-neutral-400'
                      }`}
                    >
                      {tab.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Panel */}
        <div className="md:col-span-8 space-y-6">
          {activeTab === 'account' && (
            <div className="space-y-5">
              <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-6 sm:p-7 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 max-w-md">
                  <h2 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    {t.settings.switchAccountTitle}
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                    {t.settings.switchAccountDesc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenAccountSwitcher}
                  className="min-h-[42px] px-5 py-2 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-xs font-semibold text-[#111111] inline-flex items-center gap-2 transition-colors cursor-pointer shrink-0"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span>{t.settings.switchAccountBtn}</span>
                </button>
              </div>

              <form
                onSubmit={handleSaveAccount}
                className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-6 sm:p-7 space-y-5"
              >
                <div className="space-y-1">
                  <h2 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    {t.settings.accountSectionTitle}
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {t.settings.accountSectionDesc}
                  </p>
                </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">
                    Họ
                  </span>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Nguyễn"
                    className="w-full min-h-[44px] rounded-2xl bg-white dark:bg-[#222222] px-4 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">
                    Tên
                  </span>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Minh"
                    className="w-full min-h-[44px] rounded-2xl bg-white dark:bg-[#222222] px-4 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">
                    Tên hiển thị trên ANDRENNA
                  </span>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Tên bạn muốn mọi người thấy"
                    className="w-full min-h-[44px] rounded-2xl bg-white dark:bg-[#222222] px-4 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">
                    @handle định danh
                  </span>
                  <input
                    type="text"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    placeholder="vidu_tenban"
                    className="w-full min-h-[44px] rounded-2xl bg-white dark:bg-[#222222] px-4 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">
                    Ngày sinh
                  </span>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-2xl bg-white dark:bg-[#222222] px-4 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">
                    Giới tính
                  </span>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full min-h-[44px] rounded-2xl bg-white dark:bg-[#222222] px-4 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] focus:outline-none cursor-pointer"
                  >
                    {GENDER_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="pt-2 flex items-center justify-end">
                <button
                  type="submit"
                  disabled={savingAccount}
                  className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
                >
                  {savingAccount ? t.settings.savingBtn : t.settings.saveAccountBtn}
                </button>
              </div>
              </form>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-6 sm:p-7 space-y-6">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                  {t.settings.appearanceTitle}
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {t.settings.appearanceDesc}
                </p>
              </div>

              <div className="space-y-4">
                <div className="rounded-2xl bg-white dark:bg-[#222222] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-[#111111] dark:text-[#F5F5F5]">
                      {t.settings.languageTitle}
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      {t.settings.languageDesc}
                    </div>
                  </div>
                  <div className="w-48">
                    <LanguageSwitcher variant="full" align="right" />
                  </div>
                </div>

                <div className="rounded-2xl bg-white dark:bg-[#222222] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-[#111111] dark:text-[#F5F5F5]">
                      {t.settings.themeTitle}
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      {t.settings.themeDesc}
                    </div>
                  </div>
                  <ThemeSwitcher variant="segmented" />
                </div>

                <div className="rounded-2xl bg-white dark:bg-[#222222] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-[#111111] dark:text-[#F5F5F5]">
                      Cỡ chữ hiển thị
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      Phóng nhẹ cỡ chữ giúp đọc tin nhắn và văn bản dài thoải mái hơn
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1 rounded-full bg-[#F4F4F4] dark:bg-[#1A1A1A] p-1">
                    {(
                      [
                        { id: 'default', label: 'Tiêu chuẩn' },
                        { id: 'comfortable', label: 'Chữ lớn' },
                      ] as Array<{ id: FontScaleMode; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updatePref('fontScale', opt.id, 'Đã đổi cỡ chữ')}
                        className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                          settings.fontScale === opt.id
                            ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                            : 'text-neutral-600 dark:text-neutral-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="rounded-2xl bg-white dark:bg-[#222222] p-4 flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <div className="text-sm font-medium text-[#111111] dark:text-[#F5F5F5]">
                      Giảm hiệu ứng chuyển động
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      Tắt các hiệu ứng chuyển cảnh nhằm hạn chế mỏi mắt hoặc rối thị giác
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.reduceMotion}
                    onChange={(e) =>
                      updatePref('reduceMotion', e.target.checked, 'Đã lưu tùy chọn chuyển động')
                    }
                    className="w-5 h-5 accent-[#111111] dark:accent-[#F5F5F5] cursor-pointer"
                  />
                </label>

                <label className="rounded-2xl bg-white dark:bg-[#222222] p-4 flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <div className="text-sm font-medium text-[#111111] dark:text-[#F5F5F5]">
                      Âm thanh dịu nhẹ trên Signals
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      Cho phép tự động phát nhạc nền nhẹ khi bạn mở xem một Signal
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.soundEnabled}
                    onChange={(e) =>
                      updatePref('soundEnabled', e.target.checked, 'Đã lưu cài đặt âm thanh')
                    }
                    className="w-5 h-5 accent-[#111111] dark:accent-[#F5F5F5] cursor-pointer"
                  />
                </label>
              </div>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-6 sm:p-7 space-y-6">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                  Nhịp giao tiếp & Quyền riêng tư
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Kiểm soát cách mọi người nhìn thấy bạn và tốc độ phản hồi mặc định.
                </p>
              </div>

              <div className="space-y-4">
                <div className="rounded-2xl bg-white dark:bg-[#222222] p-4 space-y-2.5">
                  <div className="text-sm font-medium text-[#111111] dark:text-[#F5F5F5]">
                    Nhịp độ phản hồi mong muốn mặc định
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'slow', label: 'Nhịp chậm 12h–24h' },
                        { id: 'gentle', label: 'Dịu nhẹ, không giục rep' },
                        { id: 'open', label: 'Cởi mở khi rảnh' },
                      ] as Array<{ id: DefaultPaceMode; label: string }>
                    ).map((pace) => (
                      <button
                        key={pace.id}
                        type="button"
                        onClick={() =>
                          updatePref('defaultPace', pace.id, 'Đã lưu nhịp giao tiếp')
                        }
                        className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                          settings.defaultPace === pace.id
                            ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                            : 'bg-[#F4F4F4] dark:bg-[#2B2B2B] text-neutral-600 dark:text-neutral-300'
                        }`}
                      >
                        {pace.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="rounded-2xl bg-white dark:bg-[#222222] p-4 flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <div className="text-sm font-medium text-[#111111] dark:text-[#F5F5F5]">
                      Gợi ý tôi trong mục Kết nối Intent
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      Cho phép AI Assistant ghép ý định đang mở của bạn với người có cùng tần số
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.allowIntentMatching}
                    onChange={(e) =>
                      updatePref('allowIntentMatching', e.target.checked)
                    }
                    className="w-5 h-5 accent-[#111111] dark:accent-[#F5F5F5] cursor-pointer"
                  />
                </label>

                <label className="rounded-2xl bg-white dark:bg-[#222222] p-4 flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <div className="text-sm font-medium text-[#111111] dark:text-[#F5F5F5]">
                      Nhận lời chào 1-1 từ Signals 12h
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      Người xem Signal của bạn có thể mở phòng nhắn tin riêng nhẹ nhàng
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.allowSignalReplies}
                    onChange={(e) =>
                      updatePref('allowSignalReplies', e.target.checked)
                    }
                    className="w-5 h-5 accent-[#111111] dark:accent-[#F5F5F5] cursor-pointer"
                  />
                </label>

                <label className="rounded-2xl bg-white dark:bg-[#222222] p-4 flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <div className="text-sm font-medium text-[#111111] dark:text-[#F5F5F5]">
                      Hiển thị ngày sinh trên trang Profile
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      Mặc định ẩn để giữ riêng tư tối đa
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.showBirthDateOnProfile}
                    onChange={(e) =>
                      updatePref('showBirthDateOnProfile', e.target.checked)
                    }
                    className="w-5 h-5 accent-[#111111] dark:accent-[#F5F5F5] cursor-pointer"
                  />
                </label>

                <div className="rounded-2xl bg-white dark:bg-[#222222] p-4 space-y-3">
                  <div className="text-sm font-medium text-[#111111] dark:text-[#F5F5F5]">
                    Nhãn thoải mái ưu tiên
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {COMFORT_TAGS.map((tag) => {
                      const active = (profile.comfort_tags || []).includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => handleToggleComfortTag(tag)}
                          className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                              : 'bg-[#F4F4F4] dark:bg-[#2B2B2B] text-neutral-600 dark:text-neutral-300'
                          }`}
                        >
                          {active && <Check className="w-3.5 h-3.5" />}
                          <span>{tag}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'legal' && (
            <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-6 sm:p-7 space-y-6">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                  Pháp lý, Dữ liệu & Phiên đăng nhập
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Minh bạch quyền dữ liệu và quản lý phiên tài khoản của bạn.
                </p>
              </div>

              <div className="rounded-2xl bg-white dark:bg-[#222222] p-4 space-y-3">
                {profile.legal_consent ? (
                  <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    Bạn đã đồng ý{' '}
                    <span className="font-medium text-[#111111] dark:text-[#F5F5F5]">
                      Điều khoản v{profile.legal_consent.terms_version}
                    </span>{' '}
                    &{' '}
                    <span className="font-medium text-[#111111] dark:text-[#F5F5F5]">
                      Quyền riêng tư v{profile.legal_consent.privacy_version}
                    </span>{' '}
                    vào{' '}
                    {new Date(profile.legal_consent.accepted_at).toLocaleString('vi-VN')}.
                  </p>
                ) : (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Chưa ghi nhận xác nhận điều khoản phiên bản mới nhất.
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenInfo('hub')}
                    className="px-3.5 py-2 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#2C2C2C] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
                  >
                    Trung tâm Pháp lý
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenInfo('privacy')}
                    className="px-3.5 py-2 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#2C2C2C] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
                  >
                    Chính sách Quyền riêng tư
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenInfo('account-deletion')}
                    className="px-3.5 py-2 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#2C2C2C] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
                  >
                    Xóa tài khoản & dữ liệu
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenInfo('contact')}
                    className="px-3.5 py-2 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#2C2C2C] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
                  >
                    Liên hệ hỗ trợ
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  type="button"
                  onClick={onReplayOnboarding}
                  className="flex-1 min-h-[46px] px-5 py-2.5 rounded-full bg-white hover:bg-neutral-100 dark:bg-[#222222] dark:hover:bg-[#2B2B2B] text-sm font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Compass className="w-4 h-4" />
                  <span>Xem lại hướng dẫn sử dụng</span>
                </button>

                <button
                  type="button"
                  onClick={onSignOut}
                  className="flex-1 min-h-[46px] px-5 py-2.5 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-sm font-medium text-white dark:text-[#111111] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Log Out · Đăng xuất</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
