import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth, useClerk, useUser } from '@clerk/react';
import { AuthGate } from './components/AuthGate';
import { ChatRoomPanel } from './components/ChatRoomPanel';
import { CommunityRoleplayView } from './components/CommunityRoleplayView';
import { CompanionPanel } from './components/CompanionPanel';
import { DiscoverView } from './components/DiscoverView';
import { FloatingChrome, type NavSection } from './components/FloatingChrome';
import { IntentConnectionsView } from './components/IntentConnectionsView';
import { LandingPage } from './components/LandingPage';
import { LegalCenterView } from './components/LegalCenterView';
import { MinimalFooter, type InfoRoute } from './components/MinimalFooter';
import { OnboardingModal } from './components/OnboardingModal';
import {
  MobileProfileDrawer,
  ProfileView,
  type ProfileUpdateInput,
} from './components/ProfileView';
import { ReconsentModal } from './components/ReconsentModal';
import {
  closeChatSession,
  fetchActiveIntentsWithProfiles,
  fetchActiveSignals,
  fetchCommunityProfiles,
  fetchMyActiveIntent,
  fetchUserSessions,
  findKindredMatches,
  getLocalSessionProfile,
  needsLegalReconsent,
  recordLegalReconsent,
  saveActiveIntent,
  seedSixDemoMembers,
  signOutLocalFallback,
  startOrOpenChatSession,
  syncClerkUserProfile,
  updateProfile,
  type ClerkUserLike,
} from './lib/andrennaService';
import type {
  CompanionMessage,
  Intent,
  IntentMatch,
  MatchCandidate,
  Profile,
  Signal,
} from './types/andrenna';

function createWelcomeMessage(displayName: string): CompanionMessage {
  return {
    id: 'welcome-msg',
    role: 'assistant',
    content: `Chào ${displayName}, mừng bạn đến với ANDRENNA. Ở đây không có newsfeed ồn ào, không đếm lượt thích hay người theo dõi. Bạn cứ thoải mái kể về ngày hôm nay—bằng tiếng Việt hoặc tiếng Anh—hoặc bấm "Tìm người cùng tần số" bất cứ lúc nào nhé.`,
    created_at: new Date().toISOString(),
  };
}

type PublicView = 'landing' | 'signin' | 'signup';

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
  const [publicView, setPublicView] = useState<PublicView>('landing');
  const [infoRoute, setInfoRoute] = useState<InfoRoute | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const [signals, setSignals] = useState<Signal[]>([]);
  const [communityIntents, setCommunityIntents] = useState<Intent[]>([]);
  const [communityProfiles, setCommunityProfiles] = useState<Profile[]>([]);
  const [activeIntent, setActiveIntent] = useState<Intent | null>(null);
  const [sessions, setSessions] = useState<IntentMatch[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection>('discover');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [companionMessages, setCompanionMessages] = useState<CompanionMessage[]>([]);
  const [loadingReply, setLoadingReply] = useState(false);

  const [seeding, setSeeding] = useState(false);
  const [seedFeedback, setSeedFeedback] = useState<string | null>(null);

  const initializedForIdRef = useRef<string | null>(null);

  const loadWorkspaceData = useCallback(async (userProfile: Profile) => {
    const [sigs, intent, userSessions, otherIntents, members] = await Promise.all([
      fetchActiveSignals(),
      fetchMyActiveIntent(userProfile.id),
      fetchUserSessions(userProfile.id),
      fetchActiveIntentsWithProfiles(userProfile.id),
      fetchCommunityProfiles(userProfile.id),
    ]);
    setSignals(sigs);
    setActiveIntent(intent);
    setSessions(userSessions);
    setCommunityIntents(otherIntents);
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
    if (initializedForIdRef.current === profile.id) return;
    initializedForIdRef.current = profile.id;
    setShowOnboarding(profile.onboarding_completed === false);
    setCompanionMessages([createWelcomeMessage(profile.display_name)]);
    loadWorkspaceData(profile);
  }, [profile, loadWorkspaceData]);

  const handleLocalAuthenticated = async (loggedInProfile: Profile) => {
    initializedForIdRef.current = loggedInProfile.id;
    setProfile(loggedInProfile);
    setShowOnboarding(loggedInProfile.onboarding_completed === false);
    setCompanionMessages([createWelcomeMessage(loggedInProfile.display_name)]);
    setActiveSection('discover');
    await loadWorkspaceData(loggedInProfile);
  };

  const handleUpdateProfile = async (updates: ProfileUpdateInput) => {
    if (!profile) return;
    // Optimistically apply changes immediately, then persist to Supabase & Clerk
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
    await onPerformSignOut();
    onResetSessionTracking?.();
    initializedForIdRef.current = null;
    setProfile(null);
    setPublicView('landing');
    setShowOnboarding(false);
    setSignals([]);
    setCommunityIntents([]);
    setCommunityProfiles([]);
    setActiveIntent(null);
    setSessions([]);
    setActiveSessionId(null);
    setCompanionMessages([]);
    setSeedFeedback(null);
    setMobileDrawerOpen(false);
  };

  const handleSeedDemo = async () => {
    if (!profile || seeding) return;
    setSeeding(true);
    setSeedFeedback(null);
    try {
      const res = await seedSixDemoMembers();
      if (res.error) {
        setSeedFeedback(`Không thể tạo thành viên mẫu: ${res.error}`);
      } else {
        await loadWorkspaceData(profile);
        setSeedFeedback('Đã thêm 6 thành viên mẫu vào Stories, Khám phá và Intent.');
      }
    } finally {
      setSeeding(false);
    }
  };

  const handleSendCompanion = async (text: string, forceMatch = false) => {
    if (!profile) return;

    const userMsg: CompanionMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      created_at: new Date().toISOString(),
    };

    const nextHistory = [...companionMessages, userMsg].slice(-8).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setCompanionMessages((prev) => [...prev, userMsg]);
    setLoadingReply(true);

    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: nextHistory,
          profile: {
            display_name: profile.display_name,
            comfort_tags: profile.comfort_tags,
          },
          forceMatch,
        }),
      });

      const data = (await response.json()) as {
        reply: string;
        hasIntent: boolean;
        intent: {
          inferred_topic: string;
          pace: string;
          seeking: string[];
          offering: string[];
          comfort_tags: string[];
          implicit_need: string;
          icebreaker: string;
        } | null;
      };

      let savedIntent: Intent | null = activeIntent;
      let matches: MatchCandidate[] | undefined;

      if (data.hasIntent && data.intent) {
        savedIntent = await saveActiveIntent({
          userId: profile.id,
          rawInput: text,
          inferredTopic: data.intent.inferred_topic,
          pace: data.intent.pace,
          seeking: data.intent.seeking,
          offering: data.intent.offering,
          comfortTags: data.intent.comfort_tags,
          implicitNeed: data.intent.implicit_need,
          icebreaker: data.intent.icebreaker,
        });
        if (savedIntent) setActiveIntent(savedIntent);
        matches = await findKindredMatches(profile, savedIntent);
      }

      const aiMsg: CompanionMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        created_at: new Date().toISOString(),
        matches,
        inferred_topic: data.intent?.inferred_topic ?? null,
      };
      setCompanionMessages((prev) => [...prev, aiMsg]);
    } catch {
      const errMsg: CompanionMessage = {
        id: `ai-err-${Date.now()}`,
        role: 'assistant',
        content:
          'Kết nối với AI Assistant vừa bị gián đoạn một chút, nhưng mình vẫn ở đây. Bạn thử gửi lại nhé.',
        created_at: new Date().toISOString(),
      };
      setCompanionMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoadingReply(false);
    }
  };

  const handleStartChatFromCandidate = async (candidate: MatchCandidate) => {
    if (!profile) return;
    const session = await startOrOpenChatSession({
      currentUserId: profile.id,
      partnerId: candidate.profile.id,
      intentAId: activeIntent?.id || null,
      intentBId: candidate.intent.id,
      matchScore: candidate.match_score,
      matchReason: candidate.match_reason,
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
    initialMessage?: string
  ) => {
    if (!profile) return;
    const session = await startOrOpenChatSession({
      currentUserId: profile.id,
      partnerId,
      intentAId: activeIntent?.id || null,
      matchScore: 90,
      matchReason: reason,
      initialMessage,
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
        Đang mở không gian của bạn...
      </div>
    );
  }

  // Khách chưa đăng nhập -> Legal Center / Landing Page / Sign In / Sign Up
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

  const requiresReconsent = needsLegalReconsent(profile);

  const isFullHeightView =
    activeSection === 'assistant' || activeSection === 'messages';

  return (
    <div className="min-h-screen w-full bg-white dark:bg-[#0B0B0B] text-[#111111] dark:text-[#F5F5F5]">
      <FloatingChrome
        activeSection={activeSection}
        onNavigate={setActiveSection}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        profile={profile}
        signals={signals}
        sessions={sessions}
        onOpenSession={(matchId) => {
          setActiveSessionId(matchId);
          setActiveSection('messages');
        }}
        onSeedDemo={handleSeedDemo}
        seeding={seeding}
        onSignOut={handleSignOut}
        onOpenProfileDrawer={() => setMobileDrawerOpen(true)}
      />

      <MobileProfileDrawer
        open={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        profile={profile}
        activeIntent={activeIntent}
        onUpdateProfile={handleUpdateProfile}
        onSeedDemo={handleSeedDemo}
        seeding={seeding}
        seedFeedback={seedFeedback}
        onSignOut={handleSignOut}
        onReplayOnboarding={() => {
          setMobileDrawerOpen(false);
          setShowOnboarding(true);
        }}
        onOpenInfo={(route) => {
          setMobileDrawerOpen(false);
          setInfoRoute(route);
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
            ? 'w-full h-screen flex flex-col px-4 pt-20 pb-24 md:pl-24 md:pr-8 md:pt-22 md:pb-6 overflow-hidden'
            : 'w-full min-h-screen px-4 pt-20 pb-28 md:pl-24 md:pr-8 md:pt-24 md:pb-14'
        }
      >
        {activeSection === 'discover' && (
          <DiscoverView
            currentUser={profile}
            signals={signals}
            intents={communityIntents}
            searchQuery={searchQuery}
            onSignalCreated={(sig) => setSignals((prev) => [sig, ...prev])}
            onStartChatWithMember={handleStartChatWithMember}
            onOpenAssistant={() => setActiveSection('assistant')}
            onSeedDemo={handleSeedDemo}
            seeding={seeding}
          />
        )}

        {activeSection === 'assistant' && (
          <CompanionPanel
            currentUser={profile}
            messages={companionMessages}
            loadingReply={loadingReply}
            onSendMessage={handleSendCompanion}
            onStartChat={handleStartChatFromCandidate}
            onSeedDemo={handleSeedDemo}
            seeding={seeding}
          />
        )}

        {activeSection === 'intents' && (
          <IntentConnectionsView
            currentUser={profile}
            activeIntent={activeIntent}
            searchQuery={searchQuery}
            onStartChat={handleStartChatFromCandidate}
            onOpenAssistant={() => setActiveSection('assistant')}
            onSeedDemo={handleSeedDemo}
            seeding={seeding}
          />
        )}

        {activeSection === 'community' && (
          <CommunityRoleplayView
            currentUser={profile}
            communityProfiles={communityProfiles}
            searchQuery={searchQuery}
            onStartChatWithMember={handleStartChatWithMember}
            onSeedDemo={handleSeedDemo}
            seeding={seeding}
          />
        )}

        {activeSection === 'messages' && (
          <ChatRoomPanel
            currentUser={profile}
            sessions={sessions}
            activeSessionId={activeSessionId}
            onSelectSession={setActiveSessionId}
            onCloseSession={handleCloseSession}
          />
        )}

        {activeSection === 'profile' && (
          <ProfileView
            profile={profile}
            activeIntent={activeIntent}
            onUpdateProfile={handleUpdateProfile}
            onSeedDemo={handleSeedDemo}
            seeding={seeding}
            seedFeedback={seedFeedback}
            onSignOut={handleSignOut}
            onReplayOnboarding={() => setShowOnboarding(true)}
            onOpenInfo={setInfoRoute}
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
      setProfile(null);
      setInitializing(false);
      return;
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
        await signOut();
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
