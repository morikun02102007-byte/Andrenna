import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth, useClerk, useUser } from '@clerk/react';
import { AccountSwitcherModal } from './components/AccountSwitcherModal';
import { AuthGate } from './components/AuthGate';
import { CallAiCenter } from './components/CallAiCenter';
import { ChatRoomPanel } from './components/ChatRoomPanel';
import { CommunityRoleplayView } from './components/CommunityRoleplayView';
import { CompanionPanel, type CompleteConnectPayload } from './components/CompanionPanel';
import { DiscoverView } from './components/DiscoverView';
import { FloatingChrome, type NavSection } from './components/FloatingChrome';
import { Headphones, MessageSquare } from 'lucide-react';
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
  createPrivateConversationId,
  loadPrivateConversations,
  savePrivateConversations,
  upsertConversationInList,
} from './lib/privateChatHistory';
import {
  applyUserSettingsToDocument,
  loadUserSettings,
} from './lib/userSettings';
import { useLanguage } from './lib/i18n';
import { getOrCreateAnonUserId } from './lib/anonUser';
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
import {
  DEFAULT_GROQ_MODEL_ID,
  type AndrennaModeId,
  type AssistantResponsePayload,
  type CompanionMessage,
  type Intent,
  type IntentMatch,
  type MatchCandidate,
  type PrivateConversationSession,
  type Profile,
  type Signal,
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
  const { language, t, pages } = useLanguage();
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

  const [activeSection, setActiveSection] = useState<NavSection>('assistant');
  const [searchQuery, setSearchQuery] = useState('');

  const [companionMessages, setCompanionMessages] = useState<CompanionMessage[]>([]);
  const [loadingReply, setLoadingReply] = useState(false);
  const [assistantViewMode, setAssistantViewMode] = useState<'call_ai' | 'chat'>('call_ai');

  const [selectedMode, setSelectedMode] = useState<AndrennaModeId>('companion');
  const [selectedGroqModel, setSelectedGroqModel] = useState<string>(DEFAULT_GROQ_MODEL_ID);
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
        modelId: selectedMode,
        groqModel: selectedGroqModel,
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
    selectedMode,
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
    setSwitchingAuthMode(null);
    setAccountSwitcherOpen(false);
    setProfile(loggedInProfile);
    setShowOnboarding(loggedInProfile.onboarding_completed === false);
    setCompanionMessages([]);
    setActiveConversationId(createPrivateConversationId());
    setIncognitoMode(false);
    setActiveSessionId(null);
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
      let groqErrorMessage: string | null = null;
      const anonUser = getOrCreateAnonUserId(profile.id);

      try {
        const response = await fetch('/api/assistant', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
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
            mode: selectedMode,
            model: selectedGroqModel,
            reasoningEnabled,
            user: anonUser,
          }),
        });

        const contentType = response.headers.get('content-type') || '';

        if (response.ok && contentType.includes('application/json')) {
          const parsed = (await response.json()) as Partial<AssistantResponsePayload>;
          if (parsed && typeof parsed.reply === 'string' && parsed.reply.trim()) {
            data = {
              reply: parsed.reply,
              thinking: parsed.thinking ?? null,
              follow_ups: parsed.follow_ups || [],
              model_used: parsed.model_used,
              mode_used: parsed.mode_used,
              error_notice: parsed.error_notice ?? null,
              hasIntent: Boolean(parsed.hasIntent),
              intent: parsed.intent ?? null,
              life_suggestions: parsed.life_suggestions || [],
              space_suggestions: parsed.space_suggestions || [],
              card_sections: parsed.card_sections,
            };
          }
        } else if (contentType.includes('application/json')) {
          const errJson = (await response.json()) as { error?: string };
          if (errJson?.error) groqErrorMessage = errJson.error;
        }
      } catch {
        // Handled explicitly below via error notice
      }

      if (!data) {
        upsertAssistantBubble({
          content: '',
          thinking: null,
          follow_ups: [],
          model_used: selectedGroqModel,
          error_notice: groqErrorMessage || pages.app.groqErrorNotice,
        });
        return;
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
        error_notice: data.error_notice ?? null,
        matches,
        inferred_topic: data.intent?.inferred_topic ?? null,
        intent_category: data.intent?.category,
        is_collab_intent: data.intent?.is_collab,
        life_suggestions: data.life_suggestions || [],
        space_suggestions: data.space_suggestions || [],
        card_sections: data.card_sections,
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

    let dynamicAiNote = '';
    try {
      const anonUser = getOrCreateAnonUserId(profile.id);
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `[Hệ thống: Người dùng ${profile.display_name} vừa gửi lời chào kết nối 1-1 tới "${target.displayName}" về chủ đề "${target.topic}". Lời chào: "${greetingText}". Điều kiện: "${conditionsSummary || 'Nhẹ nhàng, tôn trọng'}"] Hãy gửi 1 phản hồi ngắn (2 câu) động viên người dùng, ghi nhận sự dũng cảm và chân thành của họ khi mở lòng kết nối qua ANDRENNA.`,
          profile: {
            display_name: profile.display_name,
            comfort_tags: profile.comfort_tags,
          },
          forceMatch: false,
          mode: 'companion',
          model: selectedGroqModel,
          user: anonUser,
        }),
      });
      const resData = (await res.json()) as { reply?: string };
      if (resData?.reply && resData.reply.trim()) {
        dynamicAiNote = resData.reply.trim();
      }
    } catch {
      // Fallback to structure below
    }

    const suffixParts = pages.app.savedIntentGreetingSuffix.split('\n\n');
    const headerNote = suffixParts[0] || '';
    const footerNote = suffixParts.slice(1).join('\n\n');
    const confirmMsg: CompanionMessage = {
      id: `ai-connect-${Date.now()}`,
      role: 'assistant',
      content: dynamicAiNote
        ? `${dynamicAiNote}\n\n*Ý định:* "${target.topic}"${
            conditionsSummary ? ` (${conditionsSummary})` : ''
          }\n*Lời chào của bạn:* “${greetingText}”`
        : `${pages.app.savedIntentReplyPrefix} "${target.topic}"${
            conditionsSummary ? ` ${pages.app.savedIntentNotesLabel} (${conditionsSummary})` : ''
          } ${headerNote}\n“${greetingText}”${footerNote ? `\n\n${footerNote}` : ''}`,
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
        {pages.app.loadingSpace}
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
        onOpenAccountSwitcher={() => setAccountSwitcherOpen(true)}
        onReplayOnboarding={() => setShowOnboarding(true)}
        onOpenInfo={setInfoRoute}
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
          <div className="w-full flex-1 flex flex-col min-h-0 space-y-4">
            {/* View Mode Toggle: Call AI (Primary Agora Engine) vs Chat Chữ */}
            <div className="w-full max-w-4xl mx-auto flex items-center justify-between gap-3 border-b border-black/[0.05] dark:border-white/[0.07] pb-2 shrink-0">
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#F4F4F4] dark:bg-[#181818]">
                <button
                  type="button"
                  onClick={() => setAssistantViewMode('call_ai')}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer ${
                    assistantViewMode === 'call_ai'
                      ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111] shadow-xs'
                      : 'text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white'
                  }`}
                >
                  <Headphones className="w-3.5 h-3.5 text-[#FACC15]" />
                  <span>Call AI (Agora Voice Engine)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAssistantViewMode('chat')}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer ${
                    assistantViewMode === 'chat'
                      ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111] shadow-xs'
                      : 'text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Chat chữ</span>
                </button>
              </div>

              <span className="text-[11px] text-neutral-400 hidden sm:inline">
                {assistantViewMode === 'call_ai'
                  ? 'Trải nghiệm chính: Gọi thoại tương tác AI thời gian thực'
                  : 'Trải nghiệm nhắn tin riêng tư'}
              </span>
            </div>

            {assistantViewMode === 'call_ai' ? (
              <CallAiCenter
                currentUser={profile}
                onCompleteConnect={handleCompleteConnect}
                onNavigateSection={setActiveSection}
                onSwitchToChat={() => setAssistantViewMode('chat')}
              />
            ) : (
              <CompanionPanel
                currentUser={profile}
                messages={companionMessages}
                loadingReply={loadingReply}
                selectedModel={selectedMode}
                onSelectModel={setSelectedMode}
                selectedGroqModel={selectedGroqModel}
                onSelectGroqModel={setSelectedGroqModel}
                reasoningEnabled={reasoningEnabled}
                onToggleReasoning={setReasoningEnabled}
                incognitoMode={incognitoMode}
                onToggleIncognito={(next) => {
                  setIncognitoMode(next);
                  setCompanionMessages([]);
                  setActiveConversationId(createPrivateConversationId());
                }}
                conversations={privateConversations}
                activeConversationId={activeConversationId}
                onSelectConversation={(convId) => {
                  const found = privateConversations.find((c) => c.id === convId);
                  if (!found) return;
                  setIncognitoMode(false);
                  setActiveConversationId(found.id);
                  setCompanionMessages(found.messages);
                  const safeMode: AndrennaModeId =
                    found.model_id === 'deep_reasoning' || found.model_id === 'intent_iseo'
                      ? found.model_id
                      : 'companion';
                  setSelectedMode(safeMode);
                  if (found.groq_model) {
                    setSelectedGroqModel(found.groq_model);
                  }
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
          </div>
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
