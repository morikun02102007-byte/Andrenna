import React, { useCallback, useEffect, useState } from 'react';
import { AuthGate } from './components/AuthGate';
import { ChatRoomPanel } from './components/ChatRoomPanel';
import { CommunityRoleplayView } from './components/CommunityRoleplayView';
import { CompanionPanel } from './components/CompanionPanel';
import { DiscoverView } from './components/DiscoverView';
import { FloatingChrome, type NavSection } from './components/FloatingChrome';
import { IntentConnectionsView } from './components/IntentConnectionsView';
import { MobileProfileDrawer, ProfileView } from './components/ProfileView';
import {
  closeChatSession,
  fetchActiveIntentsWithProfiles,
  fetchActiveSignals,
  fetchCommunityProfiles,
  fetchMyActiveIntent,
  fetchUserSessions,
  findKindredMatches,
  getCurrentSessionProfile,
  saveActiveIntent,
  seedSixDemoMembers,
  signOutMember,
  startOrOpenChatSession,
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
    content: `Welcome to Andrenna, ${displayName}. There is no newsfeed, no follower count, and no rush here. Share how your day feels—in English or Tiếng Việt—or tap Find Kindred Matches whenever you are ready.`,
    created_at: new Date().toISOString(),
  };
}

export default function App() {
  const [initializing, setInitializing] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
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
    let mounted = true;
    getCurrentSessionProfile()
      .then(async (p) => {
        if (!mounted) return;
        if (p) {
          setProfile(p);
          setCompanionMessages([createWelcomeMessage(p.display_name)]);
          await loadWorkspaceData(p);
        }
      })
      .finally(() => {
        if (mounted) setInitializing(false);
      });
    return () => {
      mounted = false;
    };
  }, [loadWorkspaceData]);

  const handleAuthenticated = async (loggedInProfile: Profile) => {
    setProfile(loggedInProfile);
    setCompanionMessages([createWelcomeMessage(loggedInProfile.display_name)]);
    setActiveSection('discover');
    await loadWorkspaceData(loggedInProfile);
  };

  const handleSignOut = async () => {
    await signOutMember();
    setProfile(null);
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
        setSeedFeedback(`Unable to seed demo members: ${res.error}`);
      } else {
        await loadWorkspaceData(profile);
        setSeedFeedback('6 demo members added across Signals, Discover, and Intents.');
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
          'I had a brief hiccup reaching the companion service, but I am still right here. Please try again whenever you feel ready.',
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
      <div className="min-h-screen bg-white flex items-center justify-center text-sm text-neutral-400">
        Preparing your quiet space...
      </div>
    );
  }

  if (!profile) {
    return <AuthGate onAuthenticated={handleAuthenticated} />;
  }

  const isFullHeightView =
    activeSection === 'assistant' || activeSection === 'messages';

  return (
    <div className="min-h-screen w-full bg-white text-[#111111]">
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
        onProfileUpdated={setProfile}
        onSeedDemo={handleSeedDemo}
        seeding={seeding}
        seedFeedback={seedFeedback}
        onSignOut={handleSignOut}
      />

      {/* Full-Canvas Content Area (Auto-padded around fixed floating menus) */}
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
            onProfileUpdated={setProfile}
            onSeedDemo={handleSeedDemo}
            seeding={seeding}
            seedFeedback={seedFeedback}
            onSignOut={handleSignOut}
          />
        )}
      </main>
    </div>
  );
}
