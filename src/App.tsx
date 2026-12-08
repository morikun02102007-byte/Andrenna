import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth, useClerk, useUser } from '@clerk/react';
import { AuthGate } from './components/AuthGate';
import { ChatRoomPanel } from './components/ChatRoomPanel';
import { CommunityRoleplayView } from './components/CommunityRoleplayView';
import { CompanionPanel, type CompleteConnectPayload } from './components/CompanionPanel';
import { DiscoverView } from './components/DiscoverView';
import { FloatingChrome, type NavSection } from './components/FloatingChrome';
import { IntentConnectionsView } from './components/IntentConnectionsView';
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
  buildSmartFallback,
  type AssistantResponsePayload,
} from './lib/assistantFallback';
import {
  createPrivateConversationId,
  loadPrivateConversations,
  savePrivateConversations,
  upsertConversationInList,
} from './lib/privateChatHistory';
import {
  applyUserSettingsToDocument,
  loadUserSettings,
} from './lib/userSettings';
import { loadUserGroqKey } from './lib/groqSettings';
import {
  closeChatSession,
  fetchActiveSignals,
  fetchCommunityProfiles,
  fetchMyActiveIntent,
  fetchUserSessions,
  findKindredMatches,
  getLocalSessionProfile,
  needsLegalReconsent,
  recordLegalReconsent,
  saveActiveIntent,
  signOutLocalFallback,
  startOrOpenChatSession,
  syncClerkUserProfile,
  updateProfile,
  type ClerkUserLike,
} from './lib/andrennaService';
import type {
  CompanionMessage,
  GroqModelId,
  Intent,
  IntentDomainCategory,
  IntentMatch,
  LifeNeedSuggestion,
  MatchCandidate,
  PrivateConversationSession,
  Profile,
  Signal,
  SpaceSuggestion,
} from './types/andrenna';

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
  const [communityProfiles, setCommunityProfiles] = useState<Profile[]>([]);
  const [activeIntent, setActiveIntent] = useState<Intent | null>(null);
  const [sessions, setSessions] = useState<IntentMatch[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection>('assistant');
  const [searchQuery, setSearchQuery] = useState('');

  const [companionMessages, setCompanionMessages] = useState<CompanionMessage[]>([]);
  const [loadingReply, setLoadingReply] = useState(false);

  const [selectedGroqModel, setSelectedGroqModel] = useState<GroqModelId>(
    'companion'
  );
  const [reasoningEnabled, setReasoningEnabled] = useState(false);
  const [incognitoMode, setIncognitoMode] = useState(false);
  const [privateConversations, setPrivateConversations] = useState<
    PrivateConversationSession[]
  >([]);
  const [activeConversationId, setActiveConversationId] = useState<string>(() =>
    createPrivateConversationId()
  );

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
    setCompanionMessages([]);
    setActiveConversationId(createPrivateConversationId());
    setPrivateConversations(loadPrivateConversations(profile.id));
    loadWorkspaceData(profile);
  }, [profile, loadWorkspaceData]);

  // Persist private chat history strictly in browser localStorage when not in incognito mode
  useEffect(() => {
    if (!profile || incognitoMode || companionMessages.length === 0) return;
    setPrivateConversations((prev) => {
      const next = upsertConversationInList(prev, {
        id: activeConversationId,
        messages: companionMessages,
        modelId: selectedGroqModel,
        reasoningEnabled,
      });
      savePrivateConversations(profile.id, next);
      return next;
    });
  }, [
    profile,
    incognitoMode,
    companionMessages,
    activeConversationId,
    selectedGroqModel,
    reasoningEnabled,
  ]);

  // Ensure incognito session stays strictly in memory and wipes on close
  useEffect(() => {
    if (!incognitoMode) return;
    const handleUnload = () => {
      setCompanionMessages([]);
    };
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [incognitoMode]);

  const handleLocalAuthenticated = async (loggedInProfile: Profile) => {
    initializedForIdRef.current = loggedInProfile.id;
    setProfile(loggedInProfile);
    setShowOnboarding(loggedInProfile.onboarding_completed === false);
    setCompanionMessages([]);
    setActiveConversationId(createPrivateConversationId());
    setPrivateConversations(loadPrivateConversations(loggedInProfile.id));
    setActiveSection('assistant');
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
    setCommunityProfiles([]);
    setActiveIntent(null);
    setSessions([]);
    setActiveSessionId(null);
    setCompanionMessages([]);
    setPrivateConversations([]);
    setIncognitoMode(false);
    setActiveConversationId(createPrivateConversationId());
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

    const streamingAiId = `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const upsertAssistantBubble = (patch: Partial<CompanionMessage>) => {
      setCompanionMessages((prev) => {
        const idx = prev.findIndex((m) => m.id === streamingAiId);
        if (idx === -1) {
          return [
            ...prev,
            {
              id: streamingAiId,
              role: 'assistant',
              content: '',
              created_at: new Date().toISOString(),
              ...patch,
            },
          ];
        }
        const next = [...prev];
        next[idx] = { ...next[idx], ...patch };
        return next;
      });
    };

    setCompanionMessages((prev) => [...prev, userMsg]);
    setLoadingReply(true);

    try {
      let data: AssistantResponsePayload | null = null;
      const savedGroqKey = loadUserGroqKey();
      try {
        const response = await fetch('/api/assistant', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/x-ndjson, application/json',
            ...(savedGroqKey ? { 'x-groq-api-key': savedGroqKey } : {}),
          },
          body: JSON.stringify({
            message: text,
            history: nextHistory,
            profile: {
              display_name: profile.display_name,
              comfort_tags: profile.comfort_tags,
            },
            forceMatch,
            stream: false,
            model: selectedGroqModel,
            reasoningEnabled,
            groqApiKey: savedGroqKey || undefined,
            difyApiKey: savedGroqKey || undefined,
            conversation_id: activeConversationId,
            user: profile.id,
          }),
        });

        const contentType = response.headers.get('content-type') || '';

        if (response.ok && contentType.includes('application/x-ndjson') && response.body) {
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? '';

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed) continue;
              try {
                const evt = JSON.parse(trimmed) as {
                  type?: 'thinking' | 'partial' | 'done';
                  thinking?: string;
                  reply?: string;
                  payload?: Partial<AssistantResponsePayload>;
                };
                if (evt.type === 'thinking' && typeof evt.thinking === 'string' && evt.thinking) {
                  upsertAssistantBubble({ thinking: evt.thinking });
                } else if (evt.type === 'partial' && typeof evt.reply === 'string' && evt.reply) {
                  upsertAssistantBubble({ content: evt.reply });
                } else if (evt.type === 'done' && evt.payload && typeof evt.payload.reply === 'string') {
                  data = {
                    reply: evt.payload.reply,
                    thinking: evt.payload.thinking ?? null,
                    follow_ups: evt.payload.follow_ups || [],
                    model_used: evt.payload.model_used,
                    hasIntent: Boolean(evt.payload.hasIntent),
                    intent: evt.payload.intent ?? null,
                    life_suggestions: evt.payload.life_suggestions || [],
                    space_suggestions: evt.payload.space_suggestions || [],
                  };
                  upsertAssistantBubble({
                    content: data.reply,
                    thinking: data.thinking,
                    model_used: data.model_used,
                  });
                }
              } catch {
                // Ignore incomplete NDJSON line
              }
            }
          }

          if (buffer.trim()) {
            try {
              const evt = JSON.parse(buffer.trim()) as {
                type?: 'thinking' | 'partial' | 'done';
                payload?: Partial<AssistantResponsePayload>;
              };
              if (evt.type === 'done' && evt.payload && typeof evt.payload.reply === 'string') {
                data = {
                  reply: evt.payload.reply,
                  thinking: evt.payload.thinking ?? null,
                  follow_ups: evt.payload.follow_ups || [],
                  model_used: evt.payload.model_used,
                  hasIntent: Boolean(evt.payload.hasIntent),
                  intent: evt.payload.intent ?? null,
                  life_suggestions: evt.payload.life_suggestions || [],
                  space_suggestions: evt.payload.space_suggestions || [],
                };
              }
            } catch {
              // Ignore trailing fragment
            }
          }
        } else if (response.ok && contentType.includes('application/json')) {
          const parsed = (await response.json()) as Partial<AssistantResponsePayload>;
          if (parsed && typeof parsed.reply === 'string') {
            data = {
              reply: parsed.reply,
              thinking: parsed.thinking ?? null,
              follow_ups: parsed.follow_ups || [],
              model_used: parsed.model_used,
              hasIntent: Boolean(parsed.hasIntent),
              intent: parsed.intent ?? null,
              life_suggestions: parsed.life_suggestions || [],
              space_suggestions: parsed.space_suggestions || [],
            };
          }
        }
      } catch {
        // Fall through to resilient local assistant analyzer
      }

      if (!data) {
        data = buildSmartFallback(text, profile.comfort_tags || [], forceMatch, {
          reasoningEnabled,
          modelId: selectedGroqModel,
        });
      }

      let savedIntent: Intent | null = activeIntent;
      let matches: MatchCandidate[] | undefined;

      if (data.hasIntent && data.intent) {
        try {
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
        } catch {
          matches = [];
        }
      }

      upsertAssistantBubble({
        content: data.reply,
        thinking: data.thinking ?? null,
        follow_ups: data.follow_ups || [],
        model_used: data.model_used || selectedGroqModel,
        matches,
        inferred_topic: data.intent?.inferred_topic ?? null,
        intent_category: data.intent?.category,
        is_collab_intent: data.intent?.is_collab,
        life_suggestions: data.life_suggestions || [],
        space_suggestions: data.space_suggestions || [],
      });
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

  const handleCompleteConnect = async ({
    target,
    conditionsSummary,
    greetingText,
  }: CompleteConnectPayload) => {
    if (!profile) return;

    const fullReason = conditionsSummary
      ? `${target.summaryReason} · Điều kiện & lưu ý: ${conditionsSummary}`
      : target.summaryReason;

    if (target.partnerId) {
      const session = await startOrOpenChatSession({
        currentUserId: profile.id,
        partnerId: target.partnerId,
        intentAId: activeIntent?.id || null,
        intentBId: target.intentId || null,
        matchScore: target.matchScore ?? 90,
        matchReason: fullReason,
        initialMessage: greetingText,
      });
      if (session) {
        const updated = await fetchUserSessions(profile.id);
        setSessions(updated);
        setActiveSessionId(session.id);
        setActiveSection('messages');
      }
      return;
    }

    // Open life-need invitation when no specific partnerId is attached yet:
    // Save enriched intent with Step A requirements and chosen greeting as icebreaker
    const saved = await saveActiveIntent({
      userId: profile.id,
      rawInput: `${target.topic}${conditionsSummary ? ` (${conditionsSummary})` : ''}`,
      inferredTopic: target.topic,
      pace: 'gentle',
      seeking: conditionsSummary ? conditionsSummary.split(' · ') : [target.topic],
      offering: ['sự tôn trọng', 'nhịp giao tiếp nhẹ nhàng'],
      comfortTags:
        target.comfortTags.length > 0 ? target.comfortTags : profile.comfort_tags,
      implicitNeed: target.summaryReason,
      icebreaker: greetingText,
    });
    if (saved) {
      setActiveIntent(saved);
    }

    const confirmMsg: CompanionMessage = {
      id: `ai-connect-${Date.now()}`,
      role: 'assistant',
      content: `Mình đã lưu ý định "${target.topic}"${
        conditionsSummary ? ` cùng lưu ý (${conditionsSummary})` : ''
      } và lời chào mở đầu của bạn:\n“${greetingText}”\n\nKhi có thành viên cùng tần số ghé qua hoặc bạn mời bạn bè tham gia, lời chào và bối cảnh này sẽ sẵn sàng để mở phòng trò chuyện 1-1 ngay nhé.`,
      created_at: new Date().toISOString(),
    };
    setCompanionMessages((prev) => [...prev, confirmMsg]);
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
        assistantChatActive={companionMessages.length > 0 || loadingReply}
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
        onSignOut={handleSignOut}
        onReplayOnboarding={() => setShowOnboarding(true)}
        onOpenInfo={setInfoRoute}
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

        {activeSection === 'assistant' && (
          <CompanionPanel
            currentUser={profile}
            messages={companionMessages}
            loadingReply={loadingReply}
            selectedModel={selectedGroqModel}
            onSelectModel={setSelectedGroqModel}
            reasoningEnabled={reasoningEnabled}
            onToggleReasoning={setReasoningEnabled}
            incognitoMode={incognitoMode}
            onToggleIncognito={(next) => {
              setIncognitoMode(next);
              if (next) {
                setCompanionMessages([]);
                setActiveConversationId(createPrivateConversationId());
              } else {
                setCompanionMessages([]);
                setActiveConversationId(createPrivateConversationId());
              }
            }}
            conversations={privateConversations}
            activeConversationId={activeConversationId}
            onSelectConversation={(convId) => {
              const found = privateConversations.find((c) => c.id === convId);
              if (!found) return;
              setIncognitoMode(false);
              setActiveConversationId(found.id);
              setCompanionMessages(found.messages);
              setSelectedGroqModel(found.model_id);
              setReasoningEnabled(found.reasoning_enabled);
            }}
            onRenameConversation={(convId, newTitle) => {
              const trimmed = newTitle.trim();
              if (!trimmed) return;
              setPrivateConversations((prev) => {
                const next = prev.map((c) =>
                  c.id === convId ? { ...c, title: trimmed } : c
                );
                savePrivateConversations(profile.id, next);
                return next;
              });
            }}
            onDeleteConversation={(convId) => {
              setPrivateConversations((prev) => {
                const next = prev.filter((c) => c.id !== convId);
                savePrivateConversations(profile.id, next);
                return next;
              });
              if (activeConversationId === convId) {
                setCompanionMessages([]);
                setActiveConversationId(createPrivateConversationId());
              }
            }}
            onSendMessage={handleSendCompanion}
            onCompleteConnect={handleCompleteConnect}
            onSignalCreated={(sig) => {
              setSignals((prev) => [sig, ...prev.filter((s) => s.id !== sig.id)]);
              setActiveSection('discover');
            }}
            onNavigateSection={setActiveSection}
            onResetChat={() => {
              setCompanionMessages([]);
              setActiveConversationId(createPrivateConversationId());
            }}
          />
        )}

        {activeSection === 'intents' && (
          <IntentConnectionsView
            currentUser={profile}
            activeIntent={activeIntent}
            searchQuery={searchQuery}
            onStartChat={handleStartChatFromCandidate}
            onOpenAssistant={() => setActiveSection('assistant')}
          />
        )}

        {activeSection === 'community' && (
          <CommunityRoleplayView
            currentUser={profile}
            communityProfiles={communityProfiles}
            searchQuery={searchQuery}
            onStartChatWithMember={handleStartChatWithMember}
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
            signals={signals}
            onUpdateProfile={handleUpdateProfile}
            onSignalDeleted={(signalId) =>
              setSignals((prev) => prev.filter((s) => s.id !== signalId))
            }
            onOpenSettings={() => setActiveSection('settings')}
            onOpenAssistant={() => setActiveSection('assistant')}
            onOpenSignals={() => setActiveSection('discover')}
          />
        )}

        {activeSection === 'settings' && (
          <SettingsView
            profile={profile}
            onUpdateProfile={handleUpdateProfile}
            onOpenProfile={() => setActiveSection('profile')}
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
