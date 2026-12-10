import React, { useEffect, useState } from 'react';
import { useClerk, useSession, useSessionList } from '@clerk/react';
import {
  AlertCircle,
  ArrowLeftRight,
  Check,
  Eye,
  EyeOff,
  LogIn,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  listLocalAccounts,
  removeLocalAccountFromDevice,
  signInLocalFallback,
  signOutLocalFallback,
  switchLocalAccount,
  type SavedAccountSummary,
} from '../lib/andrennaService';
import { useLanguage } from '../lib/i18n';
import type { Profile } from '../types/andrenna';
import { AvatarBadge } from './FloatingChrome';

interface AccountSwitcherModalProps {
  open: boolean;
  clerkEnabled: boolean;
  currentProfile: Profile;
  onClose: () => void;
  onSwitchedLocalProfile: (nextProfile: Profile) => Promise<void> | void;
  onOpenAuthForSwitch: (mode: 'signin' | 'signup') => void;
}

const ClerkAccountSwitcherBody: React.FC<{
  currentProfile: Profile;
  onClose: () => void;
  onOpenAuthForSwitch: (mode: 'signin' | 'signup') => void;
}> = ({ currentProfile, onClose, onOpenAuthForSwitch }) => {
  const { t } = useLanguage();
  const { isLoaded, sessions, setActive } = useSessionList();
  const { session: activeSession } = useSession();
  const clerk = useClerk();
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const otherSessions = (sessions || []).filter(
    (s) => s.id !== activeSession?.id && s.status === 'active'
  );

  const handleSwitchSession = async (sessionId: string) => {
    if (!setActive || switchingId) return;
    setError(null);
    setSwitchingId(sessionId);
    try {
      await setActive({ session: sessionId });
      onClose();
    } catch {
      setError('Không thể chuyển phiên tài khoản lúc này.');
    } finally {
      setSwitchingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="flex items-start gap-2 rounded-2xl bg-red-50 dark:bg-red-950/60 px-3.5 py-2.5 text-xs text-red-800 dark:text-red-200">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 px-1">
          {t.accountSwitcher.currentAccount}
        </div>
        <div className="rounded-2xl bg-[#FEF9C3]/75 dark:bg-[#2A2410] border border-[#FACC15]/70 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <AvatarBadge profile={currentProfile} sizeClass="w-10 h-10 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
                {currentProfile.display_name}
              </div>
              <div className="text-xs text-neutral-600 dark:text-neutral-400 truncate">
                @{currentProfile.handle}
              </div>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#FACC15] text-[#111111] text-[11px] font-semibold shrink-0 inline-flex items-center gap-1">
            <Check className="w-3 h-3" />
            <span>{t.accountSwitcher.activeBadge}</span>
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 px-1">
          {t.accountSwitcher.otherAccounts}
        </div>

        {!isLoaded ? (
          <div className="rounded-2xl bg-[#F6F6F6] dark:bg-[#191919] px-4 py-3 text-xs text-neutral-500">
            ...
          </div>
        ) : otherSessions.length === 0 ? (
          <div className="rounded-2xl bg-[#F6F6F6] dark:bg-[#191919] px-4 py-3 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
            {t.accountSwitcher.clerkNote}
          </div>
        ) : (
          <div className="space-y-2 max-h-56 overflow-y-auto calm-scroll">
            {otherSessions.map((sess) => {
              const u = sess.user;
              const name =
                u?.fullName ||
                `${u?.firstName || ''} ${u?.lastName || ''}`.trim() ||
                u?.primaryEmailAddress?.emailAddress ||
                'Member';
              const email = u?.primaryEmailAddress?.emailAddress || '';
              const isBusy = switchingId === sess.id;
              return (
                <div
                  key={sess.id}
                  className="rounded-2xl bg-[#F6F6F6] dark:bg-[#191919] px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {u?.imageUrl ? (
                      <img
                        src={u.imageUrl}
                        alt={name}
                        className="w-9 h-9 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <span className="w-9 h-9 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-semibold flex items-center justify-center shrink-0">
                        {name.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#111111] dark:text-[#F5F5F5] truncate">
                        {name}
                      </div>
                      {email && (
                        <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                          {email}
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(switchingId)}
                    onClick={() => handleSwitchSession(sess.id)}
                    className="min-h-[34px] px-3.5 py-1.5 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {isBusy ? t.accountSwitcher.switchingBtn : t.accountSwitcher.switchBtn}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
        <button
          type="button"
          onClick={async () => {
            onClose();
            await signOutLocalFallback();
            if (activeSession) {
              await clerk.signOut();
            }
            onOpenAuthForSwitch('signin');
          }}
          className="min-h-[42px] px-4 py-2 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1E1E1E] dark:hover:bg-[#282828] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <LogIn className="w-3.5 h-3.5" />
          <span>{t.accountSwitcher.signInAnotherBtn}</span>
        </button>

        <button
          type="button"
          onClick={async () => {
            onClose();
            await signOutLocalFallback();
            if (activeSession) {
              await clerk.signOut();
            }
            onOpenAuthForSwitch('signup');
          }}
          className="min-h-[42px] px-4 py-2 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-xs font-semibold text-[#111111] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>{t.accountSwitcher.createNewBtn}</span>
        </button>
      </div>
    </div>
  );
};

const LocalAccountSwitcherBody: React.FC<{
  currentProfile: Profile;
  onClose: () => void;
  onSwitchedLocalProfile: (nextProfile: Profile) => Promise<void> | void;
  onOpenAuthForSwitch: (mode: 'signin' | 'signup') => void;
}> = ({ currentProfile, onClose, onSwitchedLocalProfile, onOpenAuthForSwitch }) => {
  const { t } = useLanguage();
  const [accounts, setAccounts] = useState<SavedAccountSummary[]>([]);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [quickLoginOpen, setQuickLoginOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submittingLogin, setSubmittingLogin] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshAccounts = () => {
    setAccounts(listLocalAccounts());
  };

  useEffect(() => {
    refreshAccounts();
  }, [currentProfile.id]);

  const otherAccounts = accounts.filter((acc) => acc.id !== currentProfile.id);

  const handleSwitchTo = async (userId: string) => {
    if (switchingId) return;
    setError(null);
    setSwitchingId(userId);
    try {
      const nextProfile = await switchLocalAccount(userId);
      if (nextProfile) {
        await onSwitchedLocalProfile(nextProfile);
        onClose();
      }
    } finally {
      setSwitchingId(null);
    }
  };

  const handleRemoveAccount = (userId: string) => {
    removeLocalAccountFromDevice(userId);
    refreshAccounts();
  };

  const handleQuickSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmittingLogin(true);
    try {
      const res = await signInLocalFallback({
        email: email.trim().toLowerCase(),
        password,
      });
      if (res.error || !res.profile) {
        setError(res.error || t.accountSwitcher.invalidCredentials);
        return;
      }
      await onSwitchedLocalProfile(res.profile);
      onClose();
    } finally {
      setSubmittingLogin(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl bg-red-50 dark:bg-red-950/60 px-3.5 py-2.5 text-xs text-red-800 dark:text-red-200"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Active Account */}
      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 px-1">
          {t.accountSwitcher.currentAccount}
        </div>
        <div className="rounded-2xl bg-[#FEF9C3]/75 dark:bg-[#2A2410] border border-[#FACC15]/70 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <AvatarBadge profile={currentProfile} sizeClass="w-10 h-10 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
                {currentProfile.display_name}
              </div>
              <div className="text-xs text-neutral-600 dark:text-neutral-400 truncate">
                @{currentProfile.handle}
                {accounts.find((a) => a.id === currentProfile.id)?.email
                  ? ` · ${accounts.find((a) => a.id === currentProfile.id)?.email}`
                  : ''}
              </div>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#FACC15] text-[#111111] text-[11px] font-semibold shrink-0 inline-flex items-center gap-1">
            <Check className="w-3 h-3" />
            <span>{t.accountSwitcher.activeBadge}</span>
          </span>
        </div>
      </div>

      {/* Saved Accounts List */}
      {!quickLoginOpen && (
        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 px-1">
            {t.accountSwitcher.otherAccounts}
          </div>

          {otherAccounts.length === 0 ? (
            <div className="rounded-2xl bg-[#F6F6F6] dark:bg-[#191919] px-4 py-3.5 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              {t.accountSwitcher.noOtherAccounts}
            </div>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto calm-scroll pr-0.5">
              {otherAccounts.map((acc) => {
                const isBusy = switchingId === acc.id;
                return (
                  <div
                    key={acc.id}
                    className="rounded-2xl bg-[#F6F6F6] hover:bg-[#EFEFEF] dark:bg-[#191919] dark:hover:bg-[#222222] px-4 py-3 flex items-center justify-between gap-2.5 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <AvatarBadge profile={acc.profile} sizeClass="w-9 h-9 shrink-0" textClass="text-xs" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#111111] dark:text-[#F5F5F5] truncate">
                          {acc.profile.display_name}
                        </div>
                        <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                          @{acc.profile.handle}
                          {acc.email ? ` · ${acc.email}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={Boolean(switchingId)}
                        onClick={() => handleSwitchTo(acc.id)}
                        className="min-h-[34px] px-3.5 py-1.5 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <ArrowLeftRight className="w-3 h-3" />
                        <span>
                          {isBusy ? t.accountSwitcher.switchingBtn : t.accountSwitcher.switchBtn}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveAccount(acc.id)}
                        aria-label={t.accountSwitcher.removeBtn}
                        title={t.accountSwitcher.removeBtn}
                        className="w-8 h-8 rounded-full hover:bg-white dark:hover:bg-[#2A2A2A] text-neutral-400 hover:text-red-600 dark:hover:text-red-400 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Inline Quick Sign-In Form OR Action Buttons */}
      {quickLoginOpen ? (
        <form
          onSubmit={handleQuickSignIn}
          className="rounded-2xl bg-[#F6F6F6] dark:bg-[#191919] p-4 space-y-3"
        >
          <div className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
            {t.accountSwitcher.quickSignInTitle}
          </div>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t.accountSwitcher.emailPlaceholder}
            className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#111111] px-3.5 py-2 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none border border-black/[0.06] dark:border-white/[0.08]"
          />
          <div className="relative flex items-center">
            <input
              type={showPass ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.accountSwitcher.passwordPlaceholder}
              className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#111111] pl-3.5 pr-10 py-2 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none border border-black/[0.06] dark:border-white/[0.08]"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              aria-label="Toggle password"
              className="absolute right-2 w-8 h-8 rounded-full flex items-center justify-center text-neutral-400 hover:text-[#111111] dark:hover:text-[#F5F5F5] cursor-pointer"
            >
              {showPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setQuickLoginOpen(false);
                setError(null);
              }}
              className="min-h-[38px] px-4 py-1.5 rounded-full bg-white hover:bg-neutral-100 dark:bg-[#242424] text-xs font-medium text-neutral-600 dark:text-neutral-300 cursor-pointer"
            >
              {t.accountSwitcher.backBtn}
            </button>
            <button
              type="submit"
              disabled={submittingLogin}
              className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium cursor-pointer disabled:opacity-50"
            >
              {submittingLogin
                ? t.accountSwitcher.switchingBtn
                : t.accountSwitcher.signInSubmit}
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setQuickLoginOpen(true);
            }}
            className="min-h-[42px] px-4 py-2 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1E1E1E] dark:hover:bg-[#282828] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>{t.accountSwitcher.signInAnotherBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAuthForSwitch('signup');
            }}
            className="min-h-[42px] px-4 py-2 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-xs font-semibold text-[#111111] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{t.accountSwitcher.createNewBtn}</span>
          </button>
        </div>
      )}
    </div>
  );
};

export const AccountSwitcherModal: React.FC<AccountSwitcherModalProps> = ({
  open,
  clerkEnabled,
  currentProfile,
  onClose,
  onSwitchedLocalProfile,
  onOpenAuthForSwitch,
}) => {
  const { t } = useLanguage();

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.accountSwitcher.title}
    >
      <div
        className="fixed inset-0 bg-black/30 dark:bg-black/65 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-md rounded-3xl bg-white dark:bg-[#111111] border border-black/[0.08] dark:border-white/[0.1] shadow-2xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
              {t.accountSwitcher.title}
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              {t.accountSwitcher.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.accountSwitcher.closeBtn}
            className="w-9 h-9 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1E1E1E] dark:hover:bg-[#282828] flex items-center justify-center text-[#111111] dark:text-[#F5F5F5] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {clerkEnabled ? (
          <ClerkAccountSwitcherBody
            currentProfile={currentProfile}
            onClose={onClose}
            onOpenAuthForSwitch={onOpenAuthForSwitch}
          />
        ) : (
          <LocalAccountSwitcherBody
            currentProfile={currentProfile}
            onClose={onClose}
            onSwitchedLocalProfile={onSwitchedLocalProfile}
            onOpenAuthForSwitch={onOpenAuthForSwitch}
          />
        )}
      </div>
    </div>
  );
};
