import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Bell,
  Compass,
  LayoutGrid,
  LogOut,
  MessageCircle,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  User,
  Users,
  Video,
  Waypoints,
  X,
} from 'lucide-react';
import {
  PRESET_AVATARS,
  type IntentMatch,
  type Profile,
  type Signal,
} from '../types/andrenna';
import { useLanguage } from '../lib/i18n';
import type { InfoRoute } from './MinimalFooter';
import { ThemeSwitcher } from './ThemeSwitcher';

export type NavSection =
  | 'journals'
  | 'discover'
  | 'intents'
  | 'community'
  | 'messages'
  | 'profile'
  | 'settings';

interface FloatingChromeProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  onOpenCreateVideo: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  profile: Profile;
  signals: Signal[];
  sessions: IntentMatch[];
  onOpenSession: (matchId: string) => void;
  onSignOut: () => Promise<void>;
  onOpenAccountSwitcher: () => void;
  onReplayOnboarding: () => void;
  onOpenInfo: (route: InfoRoute) => void;
}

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

interface UserMenuPanelProps {
  profile: Profile;
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  onClose: () => void;
  onSignOut: () => Promise<void>;
  onOpenAccountSwitcher: () => void;
  onReplayOnboarding: () => void;
  onOpenInfo: (route: InfoRoute) => void;
}

const UserMenuPanel: React.FC<UserMenuPanelProps> = ({
  profile,
  activeSection,
  onNavigate,
  onClose,
  onSignOut,
  onOpenAccountSwitcher,
  onReplayOnboarding,
  onOpenInfo,
}) => {
  const { t } = useLanguage();

  return (
    <div
      role="menu"
      aria-label="User Menu"
      className="absolute right-0 mt-2 w-72 max-h-[82vh] overflow-y-auto calm-scroll rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] border border-black/5 dark:border-white/10 shadow-[0_14px_40px_rgba(0,0,0,0.09)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.5)] p-3 space-y-1.5 z-50"
    >
      {/* Header Summary */}
      <div className="flex items-center gap-3 px-2.5 py-2">
        <AvatarBadge profile={profile} sizeClass="w-10 h-10 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="font-display text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
            {profile.display_name}
          </div>
          <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate tabular-nums">
            @{profile.handle} · {profile.completed_connections} {t.nav.sessionsUnit}
          </div>
        </div>
      </div>

      <div className="h-px bg-black/5 dark:bg-white/10 mx-2" />

      {/* Main User Menu Items */}
      <div className="space-y-0.5">
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onNavigate('profile');
            onClose();
          }}
          className={`w-full text-left rounded-2xl px-3 py-2.5 text-sm flex items-center gap-2.5 transition-colors cursor-pointer ${
            activeSection === 'profile'
              ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111] font-medium'
              : 'text-[#111111] dark:text-[#F5F5F5] hover:bg-white dark:hover:bg-[#222222]'
          }`}
        >
          <User className="w-4 h-4 shrink-0 opacity-75" />
          <span>{t.nav.profile}</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onNavigate('settings');
            onClose();
          }}
          className={`w-full text-left rounded-2xl px-3 py-2.5 text-sm flex items-center gap-2.5 transition-colors cursor-pointer ${
            activeSection === 'settings'
              ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111] font-medium'
              : 'text-[#111111] dark:text-[#F5F5F5] hover:bg-white dark:hover:bg-[#222222]'
          }`}
        >
          <Settings className="w-4 h-4 shrink-0 opacity-75" />
          <span>{t.nav.settings}</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            onOpenAccountSwitcher();
          }}
          className="w-full text-left rounded-2xl px-3 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] hover:bg-[#FEF9C3] dark:hover:bg-[#2A2410] flex items-center gap-2.5 transition-colors cursor-pointer font-medium"
        >
          <ArrowLeftRight className="w-4 h-4 shrink-0 text-[#CA8A04] dark:text-[#FACC15]" />
          <span>{t.nav.switchAccount}</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            onReplayOnboarding();
          }}
          className="w-full text-left rounded-2xl px-3 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] hover:bg-white dark:hover:bg-[#222222] flex items-center gap-2.5 transition-colors cursor-pointer"
        >
          <Compass className="w-4 h-4 shrink-0 text-neutral-500 dark:text-neutral-400" />
          <span>{t.nav.guide}</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            onOpenInfo('hub');
          }}
          className="w-full text-left rounded-2xl px-3 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] hover:bg-white dark:hover:bg-[#222222] flex items-center gap-2.5 transition-colors cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4 shrink-0 text-neutral-500 dark:text-neutral-400" />
          <span>{t.nav.legal}</span>
        </button>
      </div>

      <div className="h-px bg-black/5 dark:bg-white/10 mx-2" />

      {/* Theme Mode */}
      <div className="px-2.5 py-1.5 space-y-1.5">
        <div className="text-[11px] text-neutral-400 dark:text-neutral-500">
          {t.nav.themeMode}
        </div>
        <ThemeSwitcher variant="segmented" />
      </div>

      <div className="h-px bg-black/5 dark:bg-white/10 mx-2" />

      {/* Log Out */}
      <button
        type="button"
        role="menuitem"
        onClick={async () => {
          onClose();
          await onSignOut();
        }}
        className="w-full text-left rounded-2xl px-3 py-2.5 text-sm text-neutral-600 dark:text-neutral-300 hover:bg-white dark:hover:bg-[#222222] hover:text-red-600 dark:hover:text-red-400 flex items-center gap-2.5 transition-colors cursor-pointer"
      >
        <LogOut className="w-4 h-4 shrink-0" />
        <span>{t.nav.logout}</span>
      </button>
    </div>
  );
};

export const FloatingChrome: React.FC<FloatingChromeProps> = ({
  activeSection,
  onNavigate,
  onOpenCreateVideo,
  searchQuery,
  onSearchChange,
  profile,
  signals,
  sessions,
  onOpenSession,
  onSignOut,
  onOpenAccountSwitcher,
  onReplayOnboarding,
  onOpenInfo,
}) => {
  const { t } = useLanguage();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const leftNavItems: Array<{
    id: Exclude<NavSection, 'profile' | 'settings'>;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'journals', label: t.nav.journals, icon: Video },
    { id: 'discover', label: t.nav.discover, icon: LayoutGrid },
  ];

  const rightNavItems: Array<{
    id: Exclude<NavSection, 'profile' | 'settings'>;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'intents', label: t.nav.intents, icon: Waypoints },
    { id: 'community', label: t.nav.community, icon: Users },
    { id: 'messages', label: t.nav.messages, icon: MessageCircle },
  ];

  const allNavItems = [...leftNavItems, ...rightNavItems];

  const notifRef = useRef<HTMLDivElement>(null);
  const desktopProfileRef = useRef<HTMLDivElement>(null);
  const mobileProfileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      const inDesktopProfile =
        desktopProfileRef.current && desktopProfileRef.current.contains(target);
      const inMobileProfile =
        mobileProfileRef.current && mobileProfileRef.current.contains(target);
      if (!inDesktopProfile && !inMobileProfile) {
        setProfileMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProfileMenuOpen(false);
        setNotifOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const recentSignals = signals.slice(0, 3);
  const isAccountSection = activeSection === 'profile' || activeSection === 'settings';

  const handleGlobalSearchInput = (value: string) => {
    onSearchChange(value);
    if (
      activeSection !== 'journals' &&
      activeSection !== 'discover' &&
      activeSection !== 'community' &&
      activeSection !== 'intents'
    ) {
      onNavigate('journals');
    }
  };

  return (
    <>
      {/* DESKTOP TOP FLOATING CONTROLS */}
      <div className="hidden md:flex fixed top-5 left-24 right-6 z-30 items-center justify-between gap-6 pointer-events-none">
        <div className="flex items-center gap-6 pointer-events-auto">
          <button
            type="button"
            onClick={() => onNavigate('journals')}
            className="font-display text-base font-bold tracking-[0.14em] uppercase text-[#111111] dark:text-[#F5F5F5] whitespace-nowrap cursor-pointer"
          >
            ANDRENNA
          </button>

          <div className="w-72 lg:w-96 h-10 rounded-full bg-[#F4F4F4] focus-within:bg-[#ECECEC] dark:bg-[#1C1C1C] dark:focus-within:bg-[#242424] px-4 flex items-center gap-2.5 transition-colors">
            <Search className="w-4 h-4 text-neutral-400 dark:text-neutral-500 shrink-0" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => handleGlobalSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  onNavigate('intents');
                }
              }}
              placeholder={t.nav.searchPlaceholder}
              aria-label={t.nav.searchPlaceholder}
              className="w-full bg-transparent text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label={t.nav.clearSearch}
                className="text-neutral-400 hover:text-[#111111] dark:hover:text-[#F5F5F5] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('intents')}
                title="Intent Search Engine"
                aria-label="Mở Intent Search Engine"
                className="text-neutral-400 hover:text-[#111111] dark:hover:text-[#F5F5F5] cursor-pointer"
              >
                <Waypoints className="w-3.5 h-3.5" />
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
              aria-label={t.nav.recentActivity}
              className="w-10 h-10 rounded-full bg-[#F4F4F4] hover:bg-[#E8E8E8] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-[#111111] dark:text-[#F5F5F5] flex items-center justify-center transition-colors relative cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {(sessions.length > 0 || recentSignals.length > 0) && (
                <span className="absolute top-2.5 right-2.5 w-1.5 h-1.5 rounded-full bg-[#111111] dark:bg-[#F5F5F5]" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] border border-black/5 dark:border-white/10 shadow-[0_14px_40px_rgba(0,0,0,0.09)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.5)] p-4 space-y-3 z-50">
                <div className="flex items-center justify-between px-1">
                  <span className="font-display text-sm font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    {t.nav.recentActivity}
                  </span>
                  <span className="text-xs text-neutral-400 dark:text-neutral-500 tabular-nums">
                    {sessions.length} {t.nav.chatCountSuffix} · {signals.length} {t.nav.signalCountSuffix}
                  </span>
                </div>

                {sessions.length === 0 && recentSignals.length === 0 ? (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 px-1 py-2">
                    {t.nav.noRecentActivity}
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
                          @{s.partner?.handle || 'thanhvien'} · {s.match_score}% phù hợp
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
                          {sig.symbol} {sig.profile?.display_name || 'Thành viên'} vừa đăng Signal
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

          {/* Desktop Profile Avatar Dropdown */}
          <div className="relative" ref={desktopProfileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen((v) => !v);
                setNotifOpen(false);
              }}
              aria-haspopup="menu"
              aria-expanded={profileMenuOpen}
              aria-label={t.nav.openUserMenu}
              className={`rounded-full overflow-hidden transition-all cursor-pointer flex items-center justify-center ${
                profileMenuOpen || isAccountSection
                  ? 'ring-2 ring-[#111111] dark:ring-[#F5F5F5] ring-offset-2 ring-offset-white dark:ring-offset-[#0B0B0B]'
                  : 'hover:opacity-90'
              }`}
            >
              <AvatarBadge profile={profile} sizeClass="w-10 h-10" />
            </button>

            {profileMenuOpen && (
              <UserMenuPanel
                profile={profile}
                activeSection={activeSection}
                onNavigate={onNavigate}
                onClose={() => setProfileMenuOpen(false)}
                onSignOut={onSignOut}
                onOpenAccountSwitcher={onOpenAccountSwitcher}
                onReplayOnboarding={onReplayOnboarding}
                onOpenInfo={onOpenInfo}
              />
            )}
          </div>
        </div>
      </div>

      {/* DESKTOP LEFT FLOATING VERTICAL ICON MENU WITH + BUTTON */}
      <nav
        aria-label="Navigation"
        className="hidden md:flex fixed left-5 top-1/2 -translate-y-1/2 z-40 flex-col items-center gap-1.5 rounded-full bg-[#111111] dark:bg-[#1C1C1C] p-1.5"
      >
        <button
          type="button"
          onClick={onOpenCreateVideo}
          aria-label="Đăng Journal mới"
          className="relative group w-10 h-10 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white mb-0.5"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
          <span className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity absolute left-14 whitespace-nowrap rounded-full bg-[#111111] dark:bg-[#242424] text-white text-xs font-medium px-3 py-1.5">
            Đăng Journal (+)
          </span>
        </button>

        {allNavItems.map((item) => {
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
            onClick={() => onNavigate('journals')}
            className="pointer-events-auto font-display text-sm font-bold tracking-[0.14em] uppercase text-[#111111] dark:text-[#F5F5F5] bg-white/90 dark:bg-[#0B0B0B]/90 backdrop-blur-sm px-3.5 py-2 rounded-full cursor-pointer whitespace-nowrap"
          >
            ANDRENNA
          </button>

          <div className="flex items-center gap-2 pointer-events-auto">
            <ThemeSwitcher variant="icon" />

            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen((v) => !v);
                setProfileMenuOpen(false);
              }}
              aria-label={t.nav.openSearch}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                mobileSearchOpen
                  ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                  : 'bg-[#F4F4F4]/95 dark:bg-[#1C1C1C]/95 backdrop-blur-sm text-[#111111] dark:text-[#F5F5F5]'
              }`}
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Mobile Profile Avatar Dropdown */}
            <div className="relative" ref={mobileProfileRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                aria-label={t.nav.openUserMenu}
                className={`rounded-full overflow-hidden flex items-center justify-center cursor-pointer transition-all ${
                  profileMenuOpen || isAccountSection
                    ? 'ring-2 ring-[#111111] dark:ring-[#F5F5F5] ring-offset-2 ring-offset-white dark:ring-offset-[#0B0B0B]'
                    : ''
                }`}
              >
                <AvatarBadge profile={profile} sizeClass="w-10 h-10" />
              </button>

              {profileMenuOpen && (
                <UserMenuPanel
                  profile={profile}
                  activeSection={activeSection}
                  onNavigate={onNavigate}
                  onClose={() => setProfileMenuOpen(false)}
                  onSignOut={onSignOut}
                  onOpenAccountSwitcher={onOpenAccountSwitcher}
                  onReplayOnboarding={onReplayOnboarding}
                  onOpenInfo={onOpenInfo}
                />
              )}
            </div>
          </div>
        </div>

        {mobileSearchOpen && (
          <div className="pointer-events-auto h-11 rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] px-4 flex items-center gap-2.5">
            <Search className="w-4 h-4 text-neutral-400 dark:text-neutral-500 shrink-0" />
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => handleGlobalSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  onNavigate('intents');
                  setMobileSearchOpen(false);
                }
              }}
              placeholder={t.nav.searchPlaceholder}
              className="w-full bg-transparent text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                setMobileSearchOpen(false);
              }}
              aria-label={t.nav.closeSearch}
              className="text-neutral-500 dark:text-neutral-400 p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* MOBILE BOTTOM FLOATING PILL MENU WITH CENTERED + VIDEO UPLOAD BUTTON */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40 rounded-full bg-[#111111] dark:bg-[#1C1C1C] px-2 py-1.5 flex items-center gap-1 shadow-lg max-w-[calc(100vw-20px)]"
      >
        {leftNavItems.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                active
                  ? 'bg-white text-[#111111] dark:bg-[#F5F5F5] dark:text-[#111111]'
                  : 'text-neutral-400'
              }`}
            >
              <Icon className="w-[17px] h-[17px]" />
            </button>
          );
        })}

        {/* Prominent Centered + Publish Journal Button */}
        <button
          type="button"
          onClick={onOpenCreateVideo}
          aria-label="Đăng Journal mới"
          className="mx-0.5 w-11 h-11 rounded-full bg-[#FACC15] hover:bg-[#EAB308] active:scale-95 text-[#111111] flex items-center justify-center transition-all cursor-pointer shrink-0 shadow-sm"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
        </button>

        {rightNavItems.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                active
                  ? 'bg-white text-[#111111] dark:bg-[#F5F5F5] dark:text-[#111111]'
                  : 'text-neutral-400'
              }`}
            >
              <Icon className="w-[17px] h-[17px]" />
              {item.id === 'messages' && sessions.length > 0 && !active && (
                <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-white" />
              )}
            </button>
          );
        })}
      </nav>
    </>
  );
};
