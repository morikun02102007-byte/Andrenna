import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Feather,
  LayoutGrid,
  LogOut,
  MessageCircle,
  Search,
  User,
  Users,
  Waypoints,
  X,
} from 'lucide-react';
import {
  PRESET_AVATARS,
  type IntentMatch,
  type Profile,
  type Signal,
} from '../types/andrenna';
import { ThemeSwitcher } from './ThemeSwitcher';

export type NavSection =
  | 'discover'
  | 'assistant'
  | 'intents'
  | 'community'
  | 'messages'
  | 'profile';

interface FloatingChromeProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  profile: Profile;
  signals: Signal[];
  sessions: IntentMatch[];
  onOpenSession: (matchId: string) => void;
  onSeedDemo: () => Promise<void>;
  seeding: boolean;
  onSignOut: () => Promise<void>;
  onOpenProfileDrawer: () => void;
}

const NAV_ITEMS: Array<{
  id: Exclude<NavSection, 'profile'>;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'discover', label: 'Khám phá & Stories', icon: LayoutGrid },
  { id: 'assistant', label: 'AI Assistant', icon: Feather },
  { id: 'intents', label: 'Kết nối Intent', icon: Waypoints },
  { id: 'community', label: 'Community & Role-play', icon: Users },
  { id: 'messages', label: 'Tin nhắn', icon: MessageCircle },
];

export const AvatarBadge: React.FC<{
  profile: Profile;
  sizeClass?: string;
  textClass?: string;
}> = ({ profile, sizeClass = 'w-10 h-10', textClass = 'text-sm' }) => {
  const av = profile.avatar_url || '';
  if (av.startsWith('data:image')) {
    return (
      <img
        src={av}
        alt={profile.display_name}
        className={`${sizeClass} rounded-full object-cover`}
      />
    );
  }
  if (av.startsWith('preset:')) {
    const presetId = av.replace('preset:', '');
    const preset = PRESET_AVATARS.find((p) => p.id === presetId);
    if (preset) {
      return (
        <span
          className={`${sizeClass} rounded-full flex items-center justify-center font-display ${textClass}`}
          style={{ backgroundColor: preset.bg, color: preset.fg }}
        >
          {preset.symbol}
        </span>
      );
    }
  }
  const initial = (profile.display_name || 'A').trim().charAt(0).toUpperCase();
  return (
    <span
      className={`${sizeClass} rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] font-display font-semibold flex items-center justify-center ${textClass}`}
    >
      {initial}
    </span>
  );
};

export const FloatingChrome: React.FC<FloatingChromeProps> = ({
  activeSection,
  onNavigate,
  searchQuery,
  onSearchChange,
  profile,
  signals,
  sessions,
  onOpenSession,
  onSeedDemo,
  seeding,
  onSignOut,
  onOpenProfileDrawer,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const recentSignals = signals.slice(0, 3);

  return (
    <>
      {/* DESKTOP TOP FLOATING CONTROLS */}
      <div className="hidden md:flex fixed top-5 left-24 right-6 z-30 items-center justify-between gap-6 pointer-events-none">
        <div className="flex items-center gap-6 pointer-events-auto">
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="font-display text-base font-bold tracking-[0.14em] uppercase text-[#111111] dark:text-[#F5F5F5] whitespace-nowrap cursor-pointer"
          >
            ANDRENNA
          </button>

          <div className="w-72 lg:w-96 h-10 rounded-full bg-[#F4F4F4] focus-within:bg-[#ECECEC] dark:bg-[#1C1C1C] dark:focus-within:bg-[#242424] px-4 flex items-center gap-2.5 transition-colors">
            <Search className="w-4 h-4 text-neutral-400 dark:text-neutral-500 shrink-0" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                if (
                  activeSection !== 'discover' &&
                  activeSection !== 'community' &&
                  activeSection !== 'intents'
                ) {
                  onNavigate('discover');
                }
              }}
              placeholder="Tìm Stories, Intent, mọi người..."
              aria-label="Tìm kiếm trên ANDRENNA"
              className="w-full bg-transparent text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Xóa tìm kiếm"
                className="text-neutral-400 hover:text-[#111111] dark:hover:text-[#F5F5F5] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 pointer-events-auto">
          <ThemeSwitcher variant="icon" />

          {/* Notification Bell */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                setProfileMenuOpen(false);
              }}
              aria-label="Hoạt động gần đây"
              className="w-10 h-10 rounded-full bg-[#F4F4F4] hover:bg-[#E8E8E8] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-[#111111] dark:text-[#F5F5F5] flex items-center justify-center transition-colors relative cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {(sessions.length > 0 || recentSignals.length > 0) && (
                <span className="absolute top-2.5 right-2.5 w-1.5 h-1.5 rounded-full bg-[#111111] dark:bg-[#F5F5F5]" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-4 space-y-3 z-50">
                <div className="flex items-center justify-between px-1">
                  <span className="font-display text-sm font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    Hoạt động gần đây
                  </span>
                  <span className="text-xs text-neutral-400 dark:text-neutral-500 tabular-nums">
                    {sessions.length} chat · {signals.length} story
                  </span>
                </div>

                {sessions.length === 0 && recentSignals.length === 0 ? (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 px-1 py-2">
                    Chưa có cuộc trò chuyện hay Story mới nào lúc này.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-72 overflow-y-auto calm-scroll">
                    {sessions.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          onOpenSession(s.id);
                          setNotifOpen(false);
                        }}
                        className="w-full text-left rounded-2xl bg-white hover:bg-neutral-100 dark:bg-[#222222] dark:hover:bg-[#2A2A2A] px-3.5 py-2.5 transition-colors cursor-pointer"
                      >
                        <div className="text-xs font-medium text-[#111111] dark:text-[#F5F5F5] truncate">
                          Nhắn 1-1 với {s.partner?.display_name || 'Thành viên'}
                        </div>
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                          @{s.partner?.handle || 'member'} · {s.match_score}% phù hợp
                        </div>
                      </button>
                    ))}
                    {recentSignals.map((sig) => (
                      <button
                        key={sig.id}
                        type="button"
                        onClick={() => {
                          onNavigate('discover');
                          setNotifOpen(false);
                        }}
                        className="w-full text-left rounded-2xl bg-white hover:bg-neutral-100 dark:bg-[#222222] dark:hover:bg-[#2A2A2A] px-3.5 py-2.5 transition-colors cursor-pointer"
                      >
                        <div className="text-xs font-medium text-[#111111] dark:text-[#F5F5F5] truncate">
                          {sig.symbol} {sig.profile?.display_name || 'Thành viên'} vừa đăng Story
                        </div>
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                          {sig.caption}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Profile Avatar Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen((v) => !v);
                setNotifOpen(false);
              }}
              aria-label="Mở menu hồ sơ"
              className="rounded-full overflow-hidden hover:opacity-90 transition-opacity cursor-pointer flex items-center justify-center"
            >
              <AvatarBadge profile={profile} sizeClass="w-10 h-10" />
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-3 space-y-1 z-50">
                <div className="px-3 py-2">
                  <div className="font-display text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
                    {profile.display_name}
                  </div>
                  <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate tabular-nums">
                    @{profile.handle} · {profile.completed_connections} phiên
                  </div>
                </div>

                <div className="px-3 py-2 space-y-1.5">
                  <div className="text-[11px] text-neutral-400 dark:text-neutral-500">
                    Chế độ giao diện
                  </div>
                  <ThemeSwitcher variant="segmented" />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onNavigate('profile');
                    setProfileMenuOpen(false);
                  }}
                  className="w-full text-left rounded-2xl px-3 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] hover:bg-white dark:hover:bg-[#222222] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <User className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                  <span>Hồ sơ & Tùy chỉnh</span>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    await onSeedDemo();
                    setProfileMenuOpen(false);
                  }}
                  disabled={seeding}
                  className="w-full text-left rounded-2xl px-3 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] hover:bg-white dark:hover:bg-[#222222] flex items-center gap-2.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Users className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                  <span>{seeding ? 'Đang tạo...' : 'Tạo 6 thành viên mẫu'}</span>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    setProfileMenuOpen(false);
                    await onSignOut();
                  }}
                  className="w-full text-left rounded-2xl px-3 py-2.5 text-sm text-neutral-600 dark:text-neutral-300 hover:bg-white dark:hover:bg-[#222222] hover:text-[#111111] dark:hover:text-[#F5F5F5] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* DESKTOP LEFT FLOATING VERTICAL ICON MENU */}
      <nav
        aria-label="Điều hướng chính"
        className="hidden md:flex fixed left-5 top-1/2 -translate-y-1/2 z-40 flex-col items-center gap-1.5 rounded-full bg-[#111111] dark:bg-[#1C1C1C] p-1.5"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              className={`relative group w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                active
                  ? 'bg-white text-[#111111] dark:bg-[#F5F5F5] dark:text-[#111111]'
                  : 'text-neutral-400 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
              {item.id === 'messages' && sessions.length > 0 && !active && (
                <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-white" />
              )}
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity absolute left-14 whitespace-nowrap rounded-full bg-[#111111] dark:bg-[#242424] text-white text-xs font-medium px-3 py-1.5">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* MOBILE TOP FLOATING CORNER CONTROLS */}
      <div className="md:hidden fixed top-4 left-4 right-4 z-30 pointer-events-none flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="pointer-events-auto font-display text-sm font-bold tracking-[0.14em] uppercase text-[#111111] dark:text-[#F5F5F5] bg-white/90 dark:bg-[#0B0B0B]/90 backdrop-blur-sm px-3.5 py-2 rounded-full cursor-pointer"
          >
            ANDRENNA
          </button>

          <div className="flex items-center gap-2 pointer-events-auto">
            <ThemeSwitcher variant="icon" />

            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Tìm kiếm"
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                mobileSearchOpen
                  ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                  : 'bg-[#F4F4F4]/95 dark:bg-[#1C1C1C]/95 backdrop-blur-sm text-[#111111] dark:text-[#F5F5F5]'
              }`}
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenProfileDrawer}
              aria-label="Mở menu cá nhân"
              className="rounded-full overflow-hidden flex items-center justify-center cursor-pointer"
            >
              <AvatarBadge profile={profile} sizeClass="w-10 h-10" />
            </button>
          </div>
        </div>

        {mobileSearchOpen && (
          <div className="pointer-events-auto h-11 rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] px-4 flex items-center gap-2.5">
            <Search className="w-4 h-4 text-neutral-400 dark:text-neutral-500 shrink-0" />
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                if (
                  activeSection !== 'discover' &&
                  activeSection !== 'community' &&
                  activeSection !== 'intents'
                ) {
                  onNavigate('discover');
                }
              }}
              placeholder="Tìm Stories, Intent, mọi người..."
              className="w-full bg-transparent text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                setMobileSearchOpen(false);
              }}
              aria-label="Đóng tìm kiếm"
              className="text-neutral-500 dark:text-neutral-400 p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* MOBILE BOTTOM FLOATING PILL MENU */}
      <nav
        aria-label="Điều hướng di động"
        className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40 rounded-full bg-[#111111] dark:bg-[#1C1C1C] px-2 py-1.5 flex items-center gap-1"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              className={`relative w-11 h-11 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                active
                  ? 'bg-white text-[#111111] dark:bg-[#F5F5F5] dark:text-[#111111]'
                  : 'text-neutral-400'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
              {item.id === 'messages' && sessions.length > 0 && !active && (
                <span className="absolute top-2.5 right-2.5 w-1.5 h-1.5 rounded-full bg-white" />
              )}
            </button>
          );
        })}
      </nav>
    </>
  );
};
