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
import type { IntentMatch, Profile, Signal } from '../types/andrenna';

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
  { id: 'discover', label: 'Discover & Stories', icon: LayoutGrid },
  { id: 'assistant', label: 'AI Assistant', icon: Feather },
  { id: 'intents', label: 'Intent Connections', icon: Waypoints },
  { id: 'community', label: 'Community & Role-play', icon: Users },
  { id: 'messages', label: 'Messages', icon: MessageCircle },
];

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

  const initial = (profile.display_name || 'A').trim().charAt(0).toUpperCase();
  const recentSignals = signals.slice(0, 3);

  return (
    <>
      {/* DESKTOP TOP FLOATING CONTROLS (No traditional header bar, no border, no shadow) */}
      <div className="hidden md:flex fixed top-5 left-24 right-6 z-30 items-center justify-between gap-6 pointer-events-none">
        <div className="flex items-center gap-6 pointer-events-auto">
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="font-display text-base font-bold tracking-[0.14em] uppercase text-[#111111] whitespace-nowrap cursor-pointer"
          >
            ANDRENNA
          </button>

          <div className="w-72 lg:w-96 h-10 rounded-full bg-[#F4F4F4] focus-within:bg-[#ECECEC] px-4 flex items-center gap-2.5 transition-colors">
            <Search className="w-4 h-4 text-neutral-400 shrink-0" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                if (activeSection !== 'discover' && activeSection !== 'community' && activeSection !== 'intents') {
                  onNavigate('discover');
                }
              }}
              placeholder="Search signals, intents, members..."
              aria-label="Search Andrenna"
              className="w-full bg-transparent text-sm text-[#111111] placeholder:text-neutral-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="text-neutral-400 hover:text-[#111111] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 pointer-events-auto">
          {/* Notification Bell */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                setProfileMenuOpen(false);
              }}
              aria-label="Recent activity"
              className="w-10 h-10 rounded-full bg-[#F4F4F4] hover:bg-[#E8E8E8] text-[#111111] flex items-center justify-center transition-colors relative cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {(sessions.length > 0 || recentSignals.length > 0) && (
                <span className="absolute top-2.5 right-2.5 w-1.5 h-1.5 rounded-full bg-[#111111]" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-3xl bg-[#F7F7F7] p-4 space-y-3 z-50">
                <div className="flex items-center justify-between px-1">
                  <span className="font-display text-sm font-semibold text-[#111111]">
                    Quiet Activity
                  </span>
                  <span className="text-xs text-neutral-400 tabular-nums">
                    {sessions.length} chats · {signals.length} signals
                  </span>
                </div>

                {sessions.length === 0 && recentSignals.length === 0 ? (
                  <p className="text-xs text-neutral-500 px-1 py-2">
                    No active chats or signals right now.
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
                        className="w-full text-left rounded-2xl bg-white hover:bg-neutral-100 px-3.5 py-2.5 transition-colors cursor-pointer"
                      >
                        <div className="text-xs font-medium text-[#111111] truncate">
                          1-on-1 with {s.partner?.display_name || 'Member'}
                        </div>
                        <div className="text-[11px] text-neutral-500 truncate">
                          @{s.partner?.handle || 'member'} · {s.match_score}% fit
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
                        className="w-full text-left rounded-2xl bg-white hover:bg-neutral-100 px-3.5 py-2.5 transition-colors cursor-pointer"
                      >
                        <div className="text-xs font-medium text-[#111111] truncate">
                          {sig.symbol} {sig.profile?.display_name || 'Member'} posted a Signal
                        </div>
                        <div className="text-[11px] text-neutral-500 truncate">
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
              aria-label="Open profile menu"
              className="w-10 h-10 rounded-full bg-[#111111] hover:bg-neutral-800 text-white font-display text-sm font-semibold flex items-center justify-center transition-colors cursor-pointer"
            >
              {initial}
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-3xl bg-[#F7F7F7] p-3 space-y-1 z-50">
                <div className="px-3 py-2">
                  <div className="font-display text-sm font-semibold text-[#111111] truncate">
                    {profile.display_name}
                  </div>
                  <div className="text-xs text-neutral-500 truncate tabular-nums">
                    @{profile.handle} · {profile.completed_connections} sessions
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onNavigate('profile');
                    setProfileMenuOpen(false);
                  }}
                  className="w-full text-left rounded-2xl px-3 py-2.5 text-sm text-[#111111] hover:bg-white flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <User className="w-4 h-4 text-neutral-500" />
                  <span>Profile & Comfort Tags</span>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    await onSeedDemo();
                    setProfileMenuOpen(false);
                  }}
                  disabled={seeding}
                  className="w-full text-left rounded-2xl px-3 py-2.5 text-sm text-[#111111] hover:bg-white flex items-center gap-2.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Users className="w-4 h-4 text-neutral-500" />
                  <span>{seeding ? 'Seeding...' : 'Seed 6 Demo Members'}</span>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    setProfileMenuOpen(false);
                    await onSignOut();
                  }}
                  className="w-full text-left rounded-2xl px-3 py-2.5 text-sm text-neutral-600 hover:bg-white hover:text-[#111111] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-neutral-500" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* DESKTOP LEFT FLOATING VERTICAL ICON MENU (Icon-only, tooltips, zero text labels) */}
      <nav
        aria-label="Primary desktop navigation"
        className="hidden md:flex fixed left-5 top-1/2 -translate-y-1/2 z-40 flex-col items-center gap-1.5 rounded-full bg-[#111111] p-1.5"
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
                  ? 'bg-white text-[#111111]'
                  : 'text-neutral-400 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
              {item.id === 'messages' && sessions.length > 0 && !active && (
                <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-white" />
              )}
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity absolute left-14 whitespace-nowrap rounded-full bg-[#111111] text-white text-xs font-medium px-3 py-1.5">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* MOBILE TOP FLOATING CORNER CONTROLS (No traditional header bar) */}
      <div className="md:hidden fixed top-4 left-4 right-4 z-30 pointer-events-none flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="pointer-events-auto font-display text-sm font-bold tracking-[0.14em] uppercase text-[#111111] bg-white/90 backdrop-blur-sm px-3.5 py-2 rounded-full cursor-pointer"
          >
            ANDRENNA
          </button>

          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Toggle search"
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                mobileSearchOpen
                  ? 'bg-[#111111] text-white'
                  : 'bg-[#F4F4F4]/95 backdrop-blur-sm text-[#111111]'
              }`}
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenProfileDrawer}
              aria-label="Open profile menu"
              className="w-11 h-11 rounded-full bg-[#111111] text-white font-display text-sm font-semibold flex items-center justify-center cursor-pointer"
            >
              {initial}
            </button>
          </div>
        </div>

        {mobileSearchOpen && (
          <div className="pointer-events-auto h-11 rounded-full bg-[#F4F4F4] px-4 flex items-center gap-2.5">
            <Search className="w-4 h-4 text-neutral-400 shrink-0" />
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                if (activeSection !== 'discover' && activeSection !== 'community' && activeSection !== 'intents') {
                  onNavigate('discover');
                }
              }}
              placeholder="Search signals, intents, members..."
              className="w-full bg-transparent text-sm text-[#111111] placeholder:text-neutral-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                setMobileSearchOpen(false);
              }}
              aria-label="Close search"
              className="text-neutral-500 p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* MOBILE BOTTOM FLOATING PILL MENU (Icon-only, zero text labels, pinned) */}
      <nav
        aria-label="Primary mobile navigation"
        className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40 rounded-full bg-[#111111] px-2 py-1.5 flex items-center gap-1"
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
                active ? 'bg-white text-[#111111]' : 'text-neutral-400'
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
