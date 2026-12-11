import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth, useClerk, useUser } from '@clerk/react';
import { AccountSwitcherModal } from './components/AccountSwitcherModal';
import { AuthGate } from './components/AuthGate';
import { ChatRoomPanel } from './components/ChatRoomPanel';
import { CommunityRoleplayView } from './components/CommunityRoleplayView';
import { CreateVideoModal } from './components/CreateVideoModal';
import { DiscoverView } from './components/DiscoverView';
import { FloatingChrome, type NavSection } from './components/FloatingChrome';
import {
  IntentConnectionsView,
  type PartnerHint,
} from './components/IntentConnectionsView';
import { JournalsView } from './components/JournalsView';
import { LandingPage } from './components/LandingPage';
import { LegalCenterView } from './components/LegalCenterView';
import { MinimalFooter, type InfoRoute } from './components/MinimalFooter';
import { OnboardingModal } from './components/OnboardingModal';
import {
  ProfileView,
  type ProfileUpdateInput,
} from './components/ProfileView';
import { ReconsentModal } from './components/ReconsentModal';
import { SettingsView } from './components/SettingsView';
import {
  applyUserSettingsToDocument,
  loadUserSettings,
} from './lib/userSettings';
import { useLanguage } from './lib/i18n';
import {
  deleteVideoBlob,
  loadVideoFeedPosts,
  saveVideoFeedPosts,
  type VideoPost,
  type VideoPostKind,
} from './lib/videoFeedStore';
import {
  closeChatSession,
  fetchActiveSignals,
  fetchCommunityProfiles,
  fetchMyActiveIntent,
  fetchUserSessions,
  getLocalSessionProfile,
  needsLegalReconsent,
  recordLegalReconsent,
  signOutLocalFallback,
  startOrOpenChatSession,
  syncClerkUserProfile,
  updateProfile,
  type ClerkUserLike,
} from './lib/andrennaService';
import {
  ensureCometChatSession,
  logoutCometChatSession,
} from './lib/cometChatService';
import type {
  Intent,
  IntentMatch,
  MatchCandidate,
  Profile,
  Signal,
} from './types/andrenna';

type PublicView = 'landing' | 'signin' | 'signup';

const SECTION_TO_PATH: Record<NavSection, string> = {
  journals: '/journals',
  discover: '/discover',
  intents: '/intents',
  community: '/community',
  messages: '/messages',
  profile: '/profile',
  settings: '/settings',
};

function readInitialSectionFromPath(): NavSection {
  if (typeof window === 'undefined') return 'journals';
  const clean = window.location.pathname.replace(/\/+$/, '') || '/';
  const match = (Object.entries(SECTION_TO_PATH) as Array<[NavSection, string]>).find(
    ([, p]) => p === clean
  );
  return match ? match[0] : 'journals';
}

interface WorkspaceShellProps {
  clerkEnabled: boolean;
  initializing: boolean;
  profile: Profile | null;
  setProfile: React.Dispatch<React.SetStateAction<Profile | null>>;
  clerkUser?: ClerkUserLike | null;
  onPerformSignOut: () => Promise<void>;
  onResetSessionTracking?: () => void;
}

const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  clerkEnabled,
  initializing,
  profile,
  setProfile,
  clerkUser,
  onPerformSignOut,
  onResetSessionTracking,
}) => {
  const { t, pages } = useLanguage();
  const [publicView, setPublicView] = useState<PublicView>('landing');
  const [infoRoute, setInfoRoute] = useState<InfoRoute | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [accountSwitcherOpen, setAccountSwitcherOpen] = useState(false);
  const [switchingAuthMode, setSwitchingAuthMode] = useState<'signin' | 'signup' | null>(
    null
  );

  const [signals, setSignals] = useState<Signal[]>([]);
  const [communityProfiles, setCommunityProfiles] = useState<Profile[]>([]);
  const [activeIntent, setActiveIntent] = useState<Intent | null>(null);
  const [sessions, setSessions] = useState<IntentMatch[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection>(readInitialSectionFromPath);
  const [searchQuery, setSearchQuery] = useState('');

  // Video Discovery Feed (Journals + Frames)
  const [videoPosts, setVideoPosts] = useState<VideoPost[]>(() => loadVideoFeedPosts());
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createDefaultKind, setCreateDefaultKind] = useState<VideoPostKind>('journal');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const initializedForIdRef = useRef<string | null>(null);

  const loadWorkspaceData = useCallback(async (userProfile: Profile) => {
    const [sigs, intent, userSessions, members] = await Promise.all([
      fetchActiveSignals(),
      fetchMyActiveIntent(userProfile.id),
      fetchUserSessions(userProfile.id),
      fetchCommunityProfiles(userProfile.id),
    ]);
    setSignals(sigs);
    setActiveIntent(intent);
    setSessions(userSessions);
    setCommunityProfiles(members);
    setActiveSessionId((prev) => {
      if (prev && userSessions.some((s) => s.id === prev)) return prev;
      return userSessions[0]?.id ?? null;
    });
  }, []);

  useEffect(() => {
    if (!profile) {
      initializedForIdRef.current = null;
      return;
    }
    applyUserSettingsToDocument(loadUserSettings(profile.id));
    if (initializedForIdRef.current === profile.id) return;
    initializedForIdRef.current = profile.id;
    setShowOnboarding(profile.onboarding_completed === false);
    loadWorkspaceData(profile);
    void ensureCometChatSession(profile);
  }, [profile, loadWorkspaceData]);

  useEffect(() => {
    saveVideoFeedPosts(videoPosts);
  }, [videoPosts]);

  // Synchronize internal SPA section route with browser URL
  useEffect(() => {
    if (!profile || typeof window === 'undefined') return;
    const targetPath = SECTION_TO_PATH[activeSection] || '/journals';
    if (window.location.pathname !== targetPath) {
      window.history.replaceState(null, '', targetPath);
    }
  }, [profile, activeSection]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      setActiveSection(readInitialSectionFromPath());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleOpenCreateVideo = useCallback(() => {
    setCreateDefaultKind('journal');
    setCreateModalOpen(true);
  }, []);

  const handlePublishVideoPost = useCallback((newPost: VideoPost) => {
    setVideoPosts((prev) => [newPost, ...prev]);
    setActiveSection('journals');
    setToastMessage('Đã đăng Journal mới thành công!');
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  const handleToggleLikeVideo = useCallback((postId: string) => {
    setVideoPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const nextLiked = !post.likedByMe;
        return {
          ...post,
          likedByMe: nextLiked,
          likesCount: Math.max(0, post.likesCount + (nextLiked ? 1 : -1)),
        };
      })
    );
  }, []);

  const handleToggleSaveVideo = useCallback((postId: string) => {
    setVideoPosts((prev) =>
      prev.map((post) =>
        post.id === postId ? { ...post, savedByMe: !post.savedByMe } : post
      )
    );
  }, []);

  const handleDeleteVideoPost = useCallback((postId: string) => {
    setVideoPosts((prev) => {
      const target = prev.find((p) => p.id === postId);
      if (target?.blobKey) {
        deleteVideoBlob(target.blobKey);
      }
      return prev.filter((p) => p.id !== postId);
    });
    setToastMessage('Đã xóa chia sẻ video.');
    setTimeout(() => setToastMessage(null), 3000);
  }, []);

  const handleLocalAuthenticated = async (loggedInProfile: Profile) => {
    initializedForIdRef.current = loggedInProfile.id;
    setSwitchingAuthMode(null);
    setAccountSwitcherOpen(false);
    setProfile(loggedInProfile);
    setShowOnboarding(loggedInProfile.onboarding_completed === false);
    setActiveSessionId(null);
    setActiveSection('journals');
    await Promise.all([
      loadWorkspaceData(loggedInProfile),
      ensureCometChatSession(loggedInProfile),
    ]);
  };

  const handleUpdateProfile = async (updates: ProfileUpdateInput) => {
    if (!profile) return;
    setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
    const updated = await updateProfile(profile.id, updates, clerkUser);
    if (updated) {
      setProfile(updated);
    }
  };

  const handleCompleteOnboarding = async () => {
    setShowOnboarding(false);
    if (profile) {
      await handleUpdateProfile({ onboarding_completed: true });
    }
  };

  const handleAcceptReconsent = async () => {
    if (!profile) return;
    const updated = await recordLegalReconsent(profile.id, 'reconsent', clerkUser);
    if (updated) setProfile(updated);
  };

  const handleSignOut = async () => {
    await logoutCometChatSession();
    await onPerformSignOut();
    onResetSessionTracking?.();
    initializedForIdRef.current = null;
    setProfile(null);
    setPublicView('landing');
    setShowOnboarding(false);
    setSignals([]);
    setCommunityProfiles([]);
    setActiveIntent(null);
    setSessions([]);
    setActiveSessionId(null);
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.replaceState(null, '', '/');
    }
  };

  const handleStartChatFromCandidate = async (candidate: MatchCandidate) => {
    if (!profile) return;
    const candidateIntentTags = [
      candidate.intent.inferred_topic,
      ...(candidate.intent.seeking || []).slice(0, 2),
    ].filter((v): v is string => Boolean(v && v.trim()));
    const session = await startOrOpenChatSession({
      currentUserId: profile.id,
      partnerId: candidate.profile.id,
      intentAId: activeIntent?.id || null,
      intentBId: candidate.intent.id,
      matchScore: candidate.match_score,
      matchReason: candidate.match_reason,
      intentTags: candidateIntentTags,
    });
    if (session) {
      const updated = await fetchUserSessions(profile.id);
      setSessions(updated);
      setActiveSessionId(session.id);
      setActiveSection('messages');
    }
  };

  const handleStartChatWithMember = async (
    partnerId: string,
    reason: string,
    initialMessage?: string,
    partnerHint?: PartnerHint
  ) => {
    if (!profile) return;
    const session = await startOrOpenChatSession({
      currentUserId: profile.id,
      partnerId,
      intentAId: activeIntent?.id || null,
      matchScore: 90,
      matchReason: reason,
      intentTags: partnerHint?.intent_tags,
      initialMessage,
      partnerHint,
    });
    if (session) {
      const updated = await fetchUserSessions(profile.id);
      setSessions(updated);
      setActiveSessionId(session.id);
      setActiveSection('messages');
    }
  };

  const handleCloseSession = async (matchId: string) => {
    if (!profile) return;
    const nextCount = await closeChatSession(matchId, profile.id);
    if (typeof nextCount === 'number') {
      setProfile((prev) =>
        prev ? { ...prev, completed_connections: nextCount } : prev
      );
    }
    const updatedSessions = await fetchUserSessions(profile.id);
    setSessions(updatedSessions);
    setActiveSessionId(updatedSessions[0]?.id ?? null);
  };

  if (initializing) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#0B0B0B] flex items-center justify-center text-sm text-neutral-400 dark:text-neutral-500">
        {pages.app.loadingSpace}
      </div>
    );
  }

  // Public views: Legal Center / Landing Page / Sign In / Sign Up
  if (!profile) {
    if (infoRoute && publicView === 'landing') {
      return (
        <LegalCenterView
          activeRoute={infoRoute}
          onSelectRoute={setInfoRoute}
          onClose={() => setInfoRoute(null)}
        />
      );
    }

    if (publicView === 'landing') {
      return (
        <LandingPage
          onStartSignUp={() => {
            setInfoRoute(null);
            setPublicView('signup');
          }}
          onStartSignIn={() => {
            setInfoRoute(null);
            setPublicView('signin');
          }}
          onOpenInfo={setInfoRoute}
        />
      );
    }
    return (
      <AuthGate
        clerkEnabled={clerkEnabled}
        initialView={publicView === 'signin' ? 'signin' : 'signup'}
        onBackToLanding={() => setPublicView('landing')}
        onLocalAuthenticated={handleLocalAuthenticated}
      />
    );
  }

  if (switchingAuthMode) {
    return (
      <AuthGate
        clerkEnabled={clerkEnabled}
        initialView={switchingAuthMode}
        backButtonLabel={t.auth.backToWorkspace}
        onBackToLanding={() => setSwitchingAuthMode(null)}
        onLocalAuthenticated={handleLocalAuthenticated}
      />
    );
  }

  const requiresReconsent = needsLegalReconsent(profile);
  const isFullHeightView = activeSection === 'messages';

  return (
    <div className="min-h-screen w-full bg-white dark:bg-[#0B0B0B] text-[#111111] dark:text-[#F5F5F5]">
      <FloatingChrome
        activeSection={activeSection}
        onNavigate={setActiveSection}
        onOpenCreateVideo={() => handleOpenCreateVideo()}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        profile={profile}
        signals={signals}
        sessions={sessions}
        onOpenSession={(matchId) => {
          setActiveSessionId(matchId);
          setActiveSection('messages');
        }}
        onSignOut={handleSignOut}
        onOpenAccountSwitcher={() => setAccountSwitcherOpen(true)}
        onReplayOnboarding={() => setShowOnboarding(true)}
        onOpenInfo={setInfoRoute}
      />

      {toastMessage && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
          <div className="rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] px-4 py-2 text-xs font-semibold shadow-xl border border-black/10 dark:border-white/20 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#FACC15]" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      <CreateVideoModal
        open={createModalOpen}
        defaultKind={createDefaultKind}
        currentUser={profile}
        onClose={() => setCreateModalOpen(false)}
        onPublished={handlePublishVideoPost}
      />

      <AccountSwitcherModal
        open={accountSwitcherOpen}
        clerkEnabled={clerkEnabled}
        currentProfile={profile}
        onClose={() => setAccountSwitcherOpen(false)}
        onSwitchedLocalProfile={handleLocalAuthenticated}
        onOpenAuthForSwitch={(mode) => {
          setAccountSwitcherOpen(false);
          if (clerkEnabled) {
            setProfile(null);
            setPublicView(mode);
          } else {
            setSwitchingAuthMode(mode);
          }
        }}
      />

      {requiresReconsent && (
        <ReconsentModal
          profile={profile}
          onAccept={handleAcceptReconsent}
          onSignOut={handleSignOut}
        />
      )}

      {!requiresReconsent && showOnboarding && (
        <OnboardingModal
          displayName={profile.display_name}
          onComplete={handleCompleteOnboarding}
        />
      )}

      {infoRoute && (
        <LegalCenterView
          activeRoute={infoRoute}
          onSelectRoute={setInfoRoute}
          onClose={() => setInfoRoute(null)}
          embeddedInModal
        />
      )}

      {/* Full-Canvas Content Area */}
      <main
        className={
          isFullHeightView
            ? 'w-full h-[100dvh] flex flex-col px-4 pt-20 pb-24 md:pl-24 md:pr-8 md:pt-22 md:pb-6 overflow-hidden'
            : 'w-full min-h-screen px-4 pt-20 pb-28 md:pl-24 md:pr-8 md:pt-24 md:pb-14'
        }
      >
        {activeSection === 'journals' && (
          <JournalsView
            posts={videoPosts}
            currentUserId={profile.id}
            globalSearchQuery={searchQuery}
            onToggleLike={handleToggleLikeVideo}
            onToggleSave={handleToggleSaveVideo}
            onDeletePost={handleDeleteVideoPost}
            onOpenCreateVideo={() => handleOpenCreateVideo()}
            onOpenIntentSearch={() => setActiveSection('intents')}
            onStartChatWithMember={handleStartChatWithMember}
          />
        )}

        {activeSection === 'discover' && (
          <DiscoverView
            currentUser={profile}
            signals={signals}
            searchQuery={searchQuery}
            onSignalCreated={(sig) =>
              setSignals((prev) => [sig, ...prev.filter((s) => s.id !== sig.id)])
            }
            onSignalDeleted={(signalId) =>
              setSignals((prev) => prev.filter((s) => s.id !== signalId))
            }
            onStartChatWithMember={handleStartChatWithMember}
          />
        )}

        {activeSection === 'intents' && (
          <IntentConnectionsView
            currentUser={profile}
            activeIntent={activeIntent}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            posts={videoPosts}
            communityProfiles={communityProfiles}
            signals={signals}
            sessions={sessions}
            onStartChat={handleStartChatFromCandidate}
            onStartChatWithMember={handleStartChatWithMember}
            onOpenSession={(matchId) => {
              setActiveSessionId(matchId);
              setActiveSection('messages');
            }}
            onOpenJournals={() => setActiveSection('journals')}
            onOpenCreateVideo={() => handleOpenCreateVideo()}
            onToggleLikeVideo={handleToggleLikeVideo}
            onToggleSaveVideo={handleToggleSaveVideo}
          />
        )}

        {activeSection === 'community' && (
          <CommunityRoleplayView
            currentUser={profile}
            communityProfiles={communityProfiles}
            searchQuery={searchQuery}
            onStartChatWithMember={handleStartChatWithMember}
            onSwitchToCharacterProfile={handleLocalAuthenticated}
          />
        )}

        {activeSection === 'messages' && (
          <ChatRoomPanel
            currentUser={profile}
            sessions={sessions}
            activeSessionId={activeSessionId}
            onSelectSession={setActiveSessionId}
            onCloseSession={handleCloseSession}
            onOpenJournals={() => setActiveSection('journals')}
            onOpenIntentSearch={() => setActiveSection('intents')}
          />
        )}

        {activeSection === 'profile' && (
          <ProfileView
            profile={profile}
            activeIntent={activeIntent}
            signals={signals}
            onUpdateProfile={handleUpdateProfile}
            onSignalDeleted={(signalId) =>
              setSignals((prev) => prev.filter((s) => s.id !== signalId))
            }
            onOpenSettings={() => setActiveSection('settings')}
            onOpenJournals={() => setActiveSection('journals')}
            onOpenSignals={() => setActiveSection('discover')}
          />
        )}

        {activeSection === 'settings' && (
          <SettingsView
            profile={profile}
            onUpdateProfile={handleUpdateProfile}
            onOpenProfile={() => setActiveSection('profile')}
            onOpenAccountSwitcher={() => setAccountSwitcherOpen(true)}
            onReplayOnboarding={() => setShowOnboarding(true)}
            onOpenInfo={setInfoRoute}
            onSignOut={handleSignOut}
          />
        )}

        {!isFullHeightView && (
          <div className="max-w-7xl mx-auto mt-10">
            <MinimalFooter onOpenInfo={setInfoRoute} compact />
          </div>
        )}
      </main>
    </div>
  );
};

const ClerkAppShell: React.FC = () => {
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const { signOut } = useClerk();

  const [initializing, setInitializing] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const syncedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;

    if (!isLoaded) {
      setInitializing(true);
      return;
    }

    if (!isSignedIn || !user) {
      syncedUserIdRef.current = null;
      getLocalSessionProfile()
        .then((localProfile) => {
          if (!active) return;
          setProfile(localProfile);
        })
        .finally(() => {
          if (active) setInitializing(false);
        });
      return () => {
        active = false;
      };
    }

    if (syncedUserIdRef.current === user.id) {
      setInitializing(false);
      return;
    }

    setInitializing(true);
    syncClerkUserProfile(user as unknown as ClerkUserLike)
      .then(({ profile: synced }) => {
        if (!active) return;
        syncedUserIdRef.current = user.id;
        setProfile(synced);
      })
      .finally(() => {
        if (active) setInitializing(false);
      });

    return () => {
      active = false;
    };
  }, [isLoaded, isSignedIn, user]);

  return (
    <WorkspaceShell
      clerkEnabled
      initializing={initializing}
      profile={profile}
      setProfile={setProfile}
      clerkUser={(user as unknown as ClerkUserLike) || null}
      onPerformSignOut={async () => {
        await signOutLocalFallback();
        if (isSignedIn) {
          await signOut();
        }
      }}
      onResetSessionTracking={() => {
        syncedUserIdRef.current = null;
      }}
    />
  );
};

const LocalAppShell: React.FC = () => {
  const [initializing, setInitializing] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    let mounted = true;
    getLocalSessionProfile()
      .then((p) => {
        if (!mounted) return;
        if (p) setProfile(p);
      })
      .finally(() => {
        if (mounted) setInitializing(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <WorkspaceShell
      clerkEnabled={false}
      initializing={initializing}
      profile={profile}
      setProfile={setProfile}
      onPerformSignOut={signOutLocalFallback}
    />
  );
};

export default function App({ clerkEnabled = false }: { clerkEnabled?: boolean }) {
  if (clerkEnabled) {
    return <ClerkAppShell />;
  }
  return <LocalAppShell />;
}
