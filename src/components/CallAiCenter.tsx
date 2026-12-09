import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Brain,
  Check,
  ChevronRight,
  Compass,
  CornerDownRight,
  Headphones,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  RefreshCw,
  Send,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AgoraVoiceCallService,
  type AgoraCallState,
  type VoiceTranscriptItem,
} from '../lib/agoraVoiceClient';
import {
  getAgoraVoiceSettings,
  saveAgoraVoiceSettings,
  resetAgoraVoiceSettings,
  type AgoraVoiceSettings,
  DEFAULT_AGORA_APP_ID,
  DEFAULT_AGORA_CHANNEL,
} from '../lib/agoraVoiceSettings';
import type {
  CompleteConnectPayload,
  ConnectTarget,
  GreetingDraft,
  InferredIntentPayload,
  IntentCardItem,
  IntentCardSection,
  IntentDomainCategory,
  LifeNeedSuggestion,
  MatchCandidate,
  Profile,
  SpaceSuggestion,
} from '../types/andrenna';
import type { NavSection } from './FloatingChrome';
import { getOrCreateAnonUserId } from '../lib/anonUser';
import { DEFAULT_GROQ_MODEL_ID } from '../types/andrenna';

export interface CallAiCenterProps {
  currentUser: Profile;
  onCompleteConnect: (payload: CompleteConnectPayload) => Promise<void>;
  onNavigateSection?: (section: NavSection) => void;
  onSwitchToChat?: () => void;
}

const COLLAB_QUICK_CONDITIONS = [
  'Phong cách tối giản, trao đổi thẳng thắn',
  'Nhịp làm việc chậm, không giục gấp',
  'Ưu tiên nhắn chữ, không họp voice',
  'Rõ vai trò & thời gian rảnh ngay từ đầu',
  'Tôn trọng ranh giới & tiến độ riêng',
];

const PERSONAL_QUICK_CONDITIONS = [
  'Xưng hô mình – bạn nhẹ nhàng',
  'Rep tin nhắn chậm, không áp lực',
  'Ưu tiên nhắn chữ hoàn toàn',
  'Lắng nghe, không vội khuyên bảo',
  'Giữ không gian riêng tư, tôn trọng ranh giới',
];

function isCollabCategory(category: IntentDomainCategory): boolean {
  return category === 'collab' || category === 'cowork';
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export const CallAiCenter: React.FC<CallAiCenterProps> = ({
  currentUser,
  onCompleteConnect,
  onNavigateSection,
  onSwitchToChat,
}) => {
  // Call Engine state
  const [callState, setCallState] = useState<AgoraCallState>('idle');
  const [volume, setVolume] = useState<number>(0);
  const [isAiSpeaking, setIsAiSpeaking] = useState<boolean>(false);
  const [durationSeconds, setDurationSeconds] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Transcripts & Inferred Intent
  const [transcripts, setTranscripts] = useState<VoiceTranscriptItem[]>([]);
  const [currentIntent, setCurrentIntent] = useState<InferredIntentPayload | null>(null);
  const [cardSections, setCardSections] = useState<IntentCardSection[]>([]);

  // Backup text input
  const [textInput, setTextInput] = useState<string>('');
  const [isSubmittingText, setIsSubmittingText] = useState<boolean>(false);

  // Agora Settings Modal
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [agoraSettings, setAgoraSettings] = useState<AgoraVoiceSettings>(() =>
    getAgoraVoiceSettings()
  );
  const [settingsSavedToast, setSettingsSavedToast] = useState<boolean>(false);

  // Connect flow state (Step A -> Step B)
  const [connectTarget, setConnectTarget] = useState<ConnectTarget | null>(null);
  const [connectStep, setConnectStep] = useState<'A' | 'B'>('A');
  const [selectedConditions, setSelectedConditions] = useState<string[]>([]);
  const [customCondition, setCustomCondition] = useState<string>('');
  const [loadingDrafts, setLoadingDrafts] = useState<boolean>(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [greetingDrafts, setGreetingDrafts] = useState<GreetingDraft[]>([]);
  const [editingCustomGreeting, setEditingCustomGreeting] = useState<boolean>(false);
  const [customGreetingText, setCustomGreetingText] = useState<string>('');
  const [submittingConnect, setSubmittingConnect] = useState<boolean>(false);

  const voiceServiceRef = useRef<AgoraVoiceCallService | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  // Initialize Agora Call Service
  useEffect(() => {
    const service = new AgoraVoiceCallService(
      {
        onStateChange: (nextState) => setCallState(nextState),
        onVolumeChange: (vol) => setVolume(vol),
        onAiSpeakingChange: (speaking) => setIsAiSpeaking(speaking),
        onTranscript: (item) => {
          setTranscripts((prev) => [...prev, item]);
          if (item.cardSections && item.cardSections.length > 0) {
            setCardSections(item.cardSections);
          }
        },
        onIntentInferred: (intent) => setCurrentIntent(intent),
        onCardSections: (sections) => setCardSections(sections),
        onError: (err) => setErrorMsg(err),
        onDurationTick: (sec) => setDurationSeconds(sec),
      },
      {
        displayName: currentUser.display_name,
        comfortTags: currentUser.comfort_tags,
      }
    );

    voiceServiceRef.current = service;

    return () => {
      service.endCall();
    };
  }, [currentUser.display_name, currentUser.comfort_tags]);

  // Auto-scroll transcript feed
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcripts]);

  // Handle Call Controls
  const handleStartCall = async () => {
    setErrorMsg(null);
    if (!voiceServiceRef.current) return;
    await voiceServiceRef.current.startCall();
    setIsMuted(voiceServiceRef.current.getIsMuted());
    setIsSpeakerOn(voiceServiceRef.current.getIsSpeakerOn());
  };

  const handleEndCall = async () => {
    if (!voiceServiceRef.current) return;
    await voiceServiceRef.current.endCall();
    setDurationSeconds(0);
    setVolume(0);
  };

  const handleToggleMute = () => {
    if (!voiceServiceRef.current) return;
    const nextMuted = voiceServiceRef.current.toggleMute();
    setIsMuted(nextMuted);
  };

  const handleToggleSpeaker = () => {
    if (!voiceServiceRef.current) return;
    const nextSpeaker = voiceServiceRef.current.toggleSpeaker();
    setIsSpeakerOn(nextSpeaker);
  };

  // Handle Backup Quick Text Input
  const handleSendText = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = textInput.trim();
    if (!text || isSubmittingText) return;

    setTextInput('');
    setIsSubmittingText(true);
    setErrorMsg(null);

    try {
      if (voiceServiceRef.current) {
        await voiceServiceRef.current.handleUserUtterance(text);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể gửi câu hỏi lúc này.');
    } finally {
      setIsSubmittingText(false);
    }
  };

  // Quick prompt chips
  const handleSelectQuickPrompt = async (prompt: string) => {
    setTextInput('');
    if (voiceServiceRef.current) {
      await voiceServiceRef.current.handleUserUtterance(prompt);
    }
  };

  // Save Agora Settings
  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const saved = saveAgoraVoiceSettings(agoraSettings);
    setAgoraSettings(saved);
    if (voiceServiceRef.current) {
      voiceServiceRef.current.updateSettings(saved);
    }
    setSettingsSavedToast(true);
    setTimeout(() => setSettingsSavedToast(false), 2500);
    setSettingsOpen(false);
  };

  const handleResetSettings = () => {
    const res = resetAgoraVoiceSettings();
    setAgoraSettings(res);
    if (voiceServiceRef.current) {
      voiceServiceRef.current.updateSettings(res);
    }
  };

  // Connect Flow Handlers
  const openConnectFlow = (target: ConnectTarget) => {
    setConnectTarget(target);
    setConnectStep('A');
    setSelectedConditions([]);
    setCustomCondition('');
    setGreetingDrafts([]);
    setEditingCustomGreeting(false);
    setCustomGreetingText('');
    setDraftError(null);
  };

  const toggleCondition = (label: string) => {
    setSelectedConditions((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const proceedToStepB = async (skipConditions: boolean) => {
    if (!connectTarget) return;
    if (skipConditions) {
      setSelectedConditions([]);
      setCustomCondition('');
    }
    setConnectStep('B');
    setEditingCustomGreeting(false);
    setCustomGreetingText('');
    setDraftError(null);
    setLoadingDrafts(true);

    try {
      const res = await fetch('/api/assistant/greetings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target: {
            displayName: connectTarget.displayName,
            topic: connectTarget.topic,
            category: connectTarget.category,
            summaryReason: connectTarget.summaryReason,
          },
          selectedConditions: skipConditions ? [] : selectedConditions,
          conditionsText: skipConditions ? '' : customCondition.trim(),
          userProfile: {
            display_name: currentUser.display_name,
            comfort_tags: currentUser.comfort_tags,
          },
          user: getOrCreateAnonUserId(currentUser.id),
          groqModel: DEFAULT_GROQ_MODEL_ID,
        }),
      });
      const data = (await res.json()) as { drafts?: GreetingDraft[]; error?: string };
      if (!res.ok || !Array.isArray(data.drafts) || data.drafts.length === 0) {
        setGreetingDrafts([]);
        setDraftError(data.error || 'Chưa thể tạo lời chào tự động. Bạn có thể tự viết bên dưới.');
      } else {
        setGreetingDrafts(data.drafts);
      }
    } catch {
      setGreetingDrafts([]);
      setDraftError('Không thể kết nối máy chủ để tạo lời chào gợi ý.');
    } finally {
      setLoadingDrafts(false);
    }
  };

  const handleConfirmSendGreeting = async (greetingText: string) => {
    if (!connectTarget || !greetingText.trim() || submittingConnect) return;
    setSubmittingConnect(true);
    try {
      const conditionsSummary = [
        ...selectedConditions,
        ...(customCondition.trim() ? [customCondition.trim()] : []),
      ].join(' · ');

      await onCompleteConnect({
        target: connectTarget,
        conditionsSummary,
        greetingText: greetingText.trim(),
      });

      // Add confirmation item to transcript
      setTranscripts((prev) => [
        ...prev,
        {
          id: `connect-done-${Date.now()}`,
          sender: 'ai',
          text: `Đã gửi lời chào kết nối tới ${connectTarget.displayName}: “${greetingText.trim()}”`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);

      setConnectTarget(null);
      setConnectStep('A');
    } finally {
      setSubmittingConnect(false);
    }
  };

  // Status Badge Label & Color
  const statusMeta = useMemo(() => {
    switch (callState) {
      case 'connecting':
        return {
          label: 'Đang kết nối Agora RTC...',
          dotClass: 'bg-[#FACC15] animate-ping',
          badgeClass: 'bg-[#FEF9C3] text-[#111111] dark:bg-[#2A2410] dark:text-[#FACC15]',
        };
      case 'listening':
        return {
          label: isMuted ? 'Micro đang tắt' : 'Đang lắng nghe bạn nói...',
          dotClass: isMuted ? 'bg-neutral-400' : 'bg-emerald-500 animate-pulse',
          badgeClass: isMuted
            ? 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'
            : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
        };
      case 'speaking':
        return {
          label: 'Andrenna AI đang phản hồi...',
          dotClass: 'bg-[#FACC15] animate-bounce',
          badgeClass: 'bg-[#FEF9C3] text-[#111111] dark:bg-[#2A2410] dark:text-[#FACC15]',
        };
      case 'disconnected':
        return {
          label: 'Đã ngắt máy',
          dotClass: 'bg-neutral-400',
          badgeClass: 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300',
        };
      case 'idle':
      default:
        return {
          label: 'Sẵn sàng gọi thoại AI',
          dotClass: 'bg-neutral-400',
          badgeClass: 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300',
        };
    }
  }, [callState, isMuted]);

  const isCallActive =
    callState === 'connecting' || callState === 'listening' || callState === 'speaking';

  // Compute visualizer scale from audio volume (0-100)
  const pulseScale = 1 + (volume / 100) * 0.45;
  const outerRingOpacity = Math.min(0.8, Math.max(0.15, volume / 90));

  return (
    <div className="w-full max-w-4xl mx-auto flex-1 flex flex-col min-h-0 space-y-6 pb-12">
      {/* 1. TOP HEADER BAR: Engine Title, Live Status, Timer & Settings */}
      <div className="flex items-center justify-between gap-3 flex-wrap border-b border-black/[0.06] dark:border-white/[0.08] pb-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#FACC15] flex items-center justify-center text-[#111111] shadow-xs shrink-0">
            <Headphones className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-base font-semibold text-[#111111] dark:text-[#F5F5F5]">
                Andrenna Call AI
              </h1>
              <span className="text-[11px] font-mono text-neutral-400 dark:text-neutral-500 uppercase">
                Agora Engine
              </span>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 hidden sm:block">
              Tương tác giọng nói thời gian thực & trích xuất ý định kết nối tự nhiên
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Status Badge */}
          <div
            className={`px-3 py-1 rounded-full text-xs font-medium inline-flex items-center gap-2 transition-colors ${statusMeta.badgeClass}`}
          >
            <span className={`w-2 h-2 rounded-full ${statusMeta.dotClass}`} />
            <span>{statusMeta.label}</span>
            {isCallActive && (
              <span className="font-mono text-[11px] font-semibold opacity-90 pl-1 border-l border-current/20">
                {formatDuration(durationSeconds)}
              </span>
            )}
          </div>

          {/* Agora Settings Button */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Cài đặt Agora RTC & Voice Engine"
            className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#EAEAEA] dark:bg-[#1E1E1E] dark:hover:bg-[#282828] text-neutral-600 dark:text-neutral-300 flex items-center justify-center transition-colors cursor-pointer"
            title="Cài đặt Agora App ID & Voice"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* Switch to text chat if provided */}
          {onSwitchToChat && (
            <button
              type="button"
              onClick={onSwitchToChat}
              className="px-3 py-1 text-xs rounded-full bg-white dark:bg-[#1E1E1E] border border-black/10 dark:border-white/10 hover:bg-[#F5F5F5] dark:hover:bg-[#252525] text-neutral-700 dark:text-neutral-200 transition-colors cursor-pointer"
            >
              Chuyển sang Chat chữ
            </button>
          )}
        </div>
      </div>

      {/* Error Alert Banner */}
      {errorMsg && (
        <div className="rounded-2xl bg-[#FEF9C3] dark:bg-[#2A2410] border border-[#FACC15]/60 p-3.5 flex items-start gap-2.5 text-xs text-[#111111] dark:text-[#FDE68A] shrink-0">
          <AlertCircle className="w-4 h-4 shrink-0 text-[#CA8A04] dark:text-[#FACC15] mt-0.5" />
          <div className="flex-1 leading-relaxed">{errorMsg}</div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 2. MAIN CALL AI HERO STAGE: Animated Voice Orb & Controls */}
      <div className="rounded-3xl bg-[#FAFAFA] dark:bg-[#141414] border border-black/[0.06] dark:border-white/[0.08] p-6 sm:p-10 flex flex-col items-center justify-center text-center relative overflow-hidden shadow-xs">
        {/* Acoustic Pulse Rings */}
        <div className="relative my-6 sm:my-8 flex items-center justify-center w-48 h-48 sm:w-56 sm:h-56">
          {/* Outermost pulsating aura */}
          <div
            className="absolute rounded-full transition-transform duration-100 ease-out pointer-events-none"
            style={{
              width: '100%',
              height: '100%',
              backgroundColor: isCallActive ? '#FACC15' : '#E5E5E5',
              opacity: isCallActive ? outerRingOpacity * 0.35 : 0.05,
              transform: `scale(${isCallActive ? pulseScale * 1.25 : 1})`,
            }}
          />

          {/* Secondary acoustic wave ring */}
          <div
            className="absolute rounded-full transition-transform duration-75 ease-out pointer-events-none"
            style={{
              width: '80%',
              height: '80%',
              border: `2px solid ${isCallActive ? '#FACC15' : '#D4D4D4'}`,
              opacity: isCallActive ? 0.6 : 0.2,
              transform: `scale(${isCallActive ? pulseScale * 1.1 : 1})`,
            }}
          />

          {/* Main Visualizer Core Orb */}
          <div
            className={`w-32 h-32 sm:w-36 sm:h-36 rounded-full flex flex-col items-center justify-center transition-all duration-200 shadow-xl ${
              isCallActive
                ? 'bg-[#111111] text-white dark:bg-[#FACC15] dark:text-[#111111]'
                : 'bg-white dark:bg-[#1F1F1F] text-[#111111] dark:text-[#F5F5F5] border border-black/10 dark:border-white/10'
            }`}
            style={{
              transform: `scale(${isCallActive ? Math.max(1, pulseScale) : 1})`,
            }}
          >
            {isAiSpeaking ? (
              <Sparkles className="w-10 h-10 animate-spin text-[#FACC15] dark:text-[#111111]" />
            ) : isCallActive && !isMuted ? (
              <Mic className="w-10 h-10 animate-pulse text-[#FACC15] dark:text-[#111111]" />
            ) : isCallActive && isMuted ? (
              <MicOff className="w-9 h-9 text-neutral-400 dark:text-neutral-700" />
            ) : (
              <PhoneCall className="w-10 h-10 text-neutral-500 dark:text-neutral-400" />
            )}
            <span className="text-[11px] font-medium tracking-wider uppercase mt-1 opacity-80">
              {isAiSpeaking ? 'AI nói' : isCallActive ? (isMuted ? 'Muted' : 'Đang nghe') : 'Call AI'}
            </span>
          </div>
        </div>

        {/* Hero Headline & Instructions */}
        <div className="space-y-1.5 max-w-md">
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
            {isCallActive
              ? isAiSpeaking
                ? 'AI đang trò chuyện cùng bạn...'
                : 'Hãy nói tự nhiên, AI đang lắng nghe'
              : 'Trò chuyện bằng giọng nói với AI'}
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
            {isCallActive
              ? 'Mọi chia sẻ sẽ được AI nhận diện để kết nối cùng người có cùng ý định và gợi ý nhu cầu phù hợp.'
              : 'Bấm nút gọi bên dưới để mở mic và trò chuyện tự nhiên cùng Andrenna Conversational AI.'}
          </p>
        </div>

        {/* Primary Call Controls Island */}
        <div className="mt-6 flex items-center justify-center gap-3 sm:gap-4 flex-wrap">
          {!isCallActive ? (
            <button
              type="button"
              onClick={handleStartCall}
              className="min-h-[48px] px-7 py-3 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] text-sm font-semibold inline-flex items-center gap-2.5 shadow-md hover:shadow-lg transition-all cursor-pointer scale-100 active:scale-95"
            >
              <PhoneCall className="w-5 h-5" />
              <span>Bắt đầu gọi AI</span>
            </button>
          ) : (
            <>
              {/* Mute Toggle Button */}
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={isMuted ? 'Bật micro' : 'Tắt micro'}
                className={`w-12 h-12 rounded-full flex items-center justify-center text-sm font-medium transition-colors cursor-pointer ${
                  isMuted
                    ? 'bg-red-500 text-white hover:bg-red-600'
                    : 'bg-white dark:bg-[#222222] text-[#111111] dark:text-[#F5F5F5] hover:bg-neutral-200 dark:hover:bg-neutral-700 shadow-sm'
                }`}
                title={isMuted ? 'Bật lại micro' : 'Tắt tiếng micro'}
              >
                {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              {/* End Call Button */}
              <button
                type="button"
                onClick={handleEndCall}
                className="min-h-[48px] px-6 py-3 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-sm font-semibold inline-flex items-center gap-2 shadow-md transition-all cursor-pointer"
              >
                <PhoneOff className="w-5 h-5 text-red-400 dark:text-red-600" />
                <span>Kết thúc cuộc gọi</span>
              </button>

              {/* Speaker Toggle Button */}
              <button
                type="button"
                onClick={handleToggleSpeaker}
                aria-label={isSpeakerOn ? 'Tắt loa' : 'Bật loa'}
                className={`w-12 h-12 rounded-full flex items-center justify-center text-sm font-medium transition-colors cursor-pointer ${
                  !isSpeakerOn
                    ? 'bg-neutral-300 dark:bg-neutral-800 text-neutral-500'
                    : 'bg-white dark:bg-[#222222] text-[#111111] dark:text-[#F5F5F5] hover:bg-neutral-200 dark:hover:bg-neutral-700 shadow-sm'
                }`}
                title={isSpeakerOn ? 'Tắt âm thanh AI' : 'Bật âm thanh AI'}
              >
                {isSpeakerOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              </button>
            </>
          )}
        </div>
      </div>

      {/* 3. BACKUP QUICK TEXT INPUT: For quiet spaces or shy moments */}
      <div className="rounded-2xl bg-[#F6F6F6] dark:bg-[#161616] border border-black/[0.06] dark:border-white/[0.08] p-3 sm:p-4 space-y-2.5">
        <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 px-1">
          <span className="font-medium">Chế độ dự phòng gõ chữ nhanh</span>
          <span className="text-[11px]">Dành cho lúc ở nơi yên tĩnh hoặc ngại mở mic</span>
        </div>

        <form onSubmit={handleSendText} className="flex items-center gap-2">
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Gõ ý định hoặc điều bạn muốn chia sẻ lúc này..."
            disabled={isSubmittingText}
            className="flex-1 min-h-[42px] rounded-full bg-white dark:bg-[#202020] px-4 py-2 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 border border-black/5 dark:border-white/5 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!textInput.trim() || isSubmittingText}
            className="w-11 h-11 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] flex items-center justify-center transition-colors disabled:opacity-30 shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        {/* Quick starter chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
          <span className="text-[11px] text-neutral-400 shrink-0">Gợi ý:</span>
          {[
            'Tìm bạn cùng đọc sách yên tĩnh cuối tuần',
            'Tâm sự về một ngày nhiều áp lực',
            'Tìm người làm việc online không bật mic',
            'Tối ưu hồ sơ ISEO cho người thích nhiếp ảnh tối giản',
          ].map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => handleSelectQuickPrompt(prompt)}
              className="text-left whitespace-nowrap rounded-full bg-white dark:bg-[#202020] hover:bg-[#FEF9C3] dark:hover:bg-[#2A2410] px-3 py-1 text-xs text-neutral-600 dark:text-neutral-300 transition-colors cursor-pointer border border-black/5 dark:border-white/5"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* 4. LIVE TRANSCRIPT & INTENT SUMMARY */}
      {transcripts.length > 0 && (
        <div className="rounded-3xl bg-white dark:bg-[#111111] border border-black/[0.06] dark:border-white/[0.08] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-black/5 dark:border-white/5 pb-2.5">
            <div className="flex items-center gap-2">
              <Brain className="w-4 h-4 text-[#FACC15]" />
              <h3 className="font-display text-sm font-semibold text-[#111111] dark:text-[#F5F5F5]">
                Bản ghi lời nói & Ý định thời gian thực
              </h3>
            </div>
            {currentIntent?.inferred_topic && (
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#FEF9C3] dark:bg-[#2A2410] text-[#111111] dark:text-[#FACC15] font-medium">
                Ý định: {currentIntent.inferred_topic}
              </span>
            )}
          </div>

          {/* Transcript Scroll Area */}
          <div className="space-y-3 max-h-80 overflow-y-auto calm-scroll pr-1">
            {transcripts.map((item) => (
              <div
                key={item.id}
                className={`flex flex-col ${item.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-1.5 text-[11px] text-neutral-400 mb-1 px-1">
                  <span>{item.sender === 'user' ? currentUser.display_name : 'Andrenna AI'}</span>
                  <span>·</span>
                  <span>{item.timestamp}</span>
                </div>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    item.sender === 'user'
                      ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                      : 'bg-[#F6F6F6] text-[#111111] dark:bg-[#1E1E1E] dark:text-[#F5F5F5]'
                  }`}
                >
                  {item.text}
                </div>
              </div>
            ))}
            <div ref={transcriptEndRef} />
          </div>
        </div>
      )}

      {/* 5. DYNAMIC CARD SECTIONS: Kindred Peers, Life Needs, Intent Search, ISEO */}
      {cardSections.length > 0 && (
        <div className="space-y-5 pt-2">
          {cardSections.map((sec) => (
            <div
              key={sec.id}
              className="rounded-3xl bg-[#FAFAFA] dark:bg-[#141414] border border-black/[0.06] dark:border-white/[0.08] p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Compass className="w-4 h-4 text-[#CA8A04] dark:text-[#FACC15]" />
                  <h3 className="font-display text-base font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    {sec.section_title}
                  </h3>
                </div>
                <span className="text-xs text-neutral-400">
                  {sec.cards.length} gợi ý phù hợp
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {sec.cards.map((card) => (
                  <div
                    key={card.id}
                    className="rounded-2xl bg-white dark:bg-[#1C1C1C] border border-black/5 dark:border-white/5 p-4 flex flex-col justify-between gap-3 hover:shadow-xs transition-shadow"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-semibold text-[#111111] dark:text-[#F5F5F5]">
                            {card.title}
                          </h4>
                          {card.subtitle && (
                            <p className="text-xs text-neutral-400">{card.subtitle}</p>
                          )}
                        </div>
                        {typeof card.score === 'number' && (
                          <span className="text-xs font-mono font-medium px-2 py-0.5 rounded-full bg-[#FEF9C3] dark:bg-[#2A2410] text-[#111111] dark:text-[#FACC15]">
                            {card.score}% hợp
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                        {card.description}
                      </p>

                      {card.reason && (
                        <p className="text-[11px] text-[#CA8A04] dark:text-[#FACC15]/90 italic">
                          Lý do: {card.reason}
                        </p>
                      )}

                      {card.tags && card.tags.length > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap pt-1 text-[11px] text-neutral-400">
                          {card.tags.map((t, i) => (
                            <React.Fragment key={t}>
                              <span>{t}</span>
                              {i < card.tags!.length - 1 && <span>·</span>}
                            </React.Fragment>
                          ))}
                        </div>
                      )}
                    </div>

                    {card.connectable && (
                      <button
                        type="button"
                        onClick={() =>
                          openConnectFlow({
                            source: 'peer',
                            partnerId: card.partner_id,
                            displayName: card.partner_name || card.title,
                            handle: card.partner_handle,
                            category: 'general',
                            topic: card.title,
                            matchScore: card.score,
                            summaryReason: card.reason || card.description,
                            comfortTags: card.tags || [],
                          })
                        }
                        className="w-full min-h-[36px] rounded-xl bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer mt-1"
                      >
                        <span>{card.action_label || 'Kết nối 1-1'}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 6. CONNECT FLOW MODAL (Step A -> Step B) */}
      {connectTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/45 dark:bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-xl bg-white dark:bg-[#111111] sm:rounded-3xl rounded-t-3xl border border-black/10 dark:border-white/10 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-black/5 dark:border-white/5 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-neutral-400">
                  {connectStep === 'A' ? 'Bước 1/2: Ranh giới & Điều kiện' : 'Bước 2/2: Lời chào gợi ý'}
                </div>
                <h3 className="font-display text-base font-semibold text-[#111111] dark:text-[#F5F5F5]">
                  Kết nối với {connectTarget.displayName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConnectTarget(null)}
                className="w-8 h-8 rounded-full bg-[#F4F4F4] dark:bg-[#1E1E1E] flex items-center justify-center text-neutral-500 hover:text-black dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto calm-scroll space-y-4 text-left">
              {connectStep === 'A' ? (
                <>
                  <div className="rounded-2xl bg-[#FEF9C3] dark:bg-[#2A2410] p-3.5 text-xs text-[#111111] dark:text-[#FDE68A] space-y-1">
                    <div className="font-semibold">Chủ đề kết nối: {connectTarget.topic}</div>
                    <div className="opacity-90">{connectTarget.summaryReason}</div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                      Chọn các điều kiện giao tiếp bạn mong muốn:
                    </label>
                    <div className="space-y-1.5">
                      {(isCollabCategory(connectTarget.category)
                        ? COLLAB_QUICK_CONDITIONS
                        : PERSONAL_QUICK_CONDITIONS
                      ).map((cond) => {
                        const checked = selectedConditions.includes(cond);
                        return (
                          <button
                            key={cond}
                            type="button"
                            onClick={() => toggleCondition(cond)}
                            className={`w-full text-left rounded-xl px-3 py-2 text-xs transition-colors flex items-center justify-between cursor-pointer ${
                              checked
                                ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                                : 'bg-[#F5F5F5] text-neutral-700 dark:bg-[#1C1C1C] dark:text-neutral-300 hover:bg-[#EAEAEA]'
                            }`}
                          >
                            <span>{cond}</span>
                            {checked && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                      Yêu cầu riêng (tùy chọn):
                    </label>
                    <input
                      type="text"
                      value={customCondition}
                      onChange={(e) => setCustomCondition(e.target.value)}
                      placeholder="Ví dụ: Chỉ nhắn tin vào buổi tối, phản hồi chậm..."
                      className="w-full h-10 rounded-xl bg-[#F5F5F5] dark:bg-[#1C1C1C] px-3 text-xs text-[#111111] dark:text-[#F5F5F5] focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-black/5 dark:border-white/5">
                    <button
                      type="button"
                      onClick={() => proceedToStepB(true)}
                      className="px-4 py-2 rounded-xl text-xs text-neutral-500 hover:text-black dark:hover:text-white cursor-pointer"
                    >
                      Bỏ qua điều kiện
                    </button>
                    <button
                      type="button"
                      onClick={() => proceedToStepB(false)}
                      className="px-5 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] text-xs font-semibold cursor-pointer"
                    >
                      Tiếp tục tạo lời chào
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1">
                    <h4 className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                      Chọn lời chào mở đầu gợi ý từ Groq AI:
                    </h4>
                    <p className="text-[11px] text-neutral-400">
                      Tự nhiên, không sượng, đã lồng ghép ranh giới giao tiếp bạn vừa chọn.
                    </p>
                  </div>

                  {loadingDrafts ? (
                    <div className="py-8 flex flex-col items-center justify-center gap-2 text-xs text-neutral-400">
                      <RefreshCw className="w-5 h-5 animate-spin text-[#FACC15]" />
                      <span>Groq AI đang viết 3 bản thảo lời chào tinh tế...</span>
                    </div>
                  ) : draftError ? (
                    <div className="rounded-xl bg-[#FEF9C3] dark:bg-[#2A2410] p-3 text-xs text-[#111111] dark:text-[#FDE68A]">
                      {draftError}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {greetingDrafts.map((draft) => (
                        <div
                          key={draft.id}
                          className="rounded-2xl bg-[#F5F5F5] dark:bg-[#1C1C1C] p-3.5 space-y-2 text-left"
                        >
                          <div className="flex items-center justify-between text-[11px] text-neutral-400">
                            <span className="font-semibold text-[#CA8A04] dark:text-[#FACC15]">
                              {draft.tone_label}
                            </span>
                          </div>
                          <p className="text-xs text-[#111111] dark:text-[#F5F5F5] leading-relaxed">
                            “{draft.text}”
                          </p>
                          <div className="flex justify-end pt-1">
                            <button
                              type="button"
                              disabled={submittingConnect}
                              onClick={() => handleConfirmSendGreeting(draft.text)}
                              className="px-3.5 py-1.5 rounded-xl bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium cursor-pointer"
                            >
                              Gửi lời chào này
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Option to write custom greeting */}
                  <div className="pt-2 border-t border-black/5 dark:border-white/5 space-y-2">
                    {!editingCustomGreeting ? (
                      <button
                        type="button"
                        onClick={() => setEditingCustomGreeting(true)}
                        className="text-xs text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white underline cursor-pointer"
                      >
                        Hoặc tự soạn lời chào riêng của bạn
                      </button>
                    ) : (
                      <div className="space-y-2">
                        <textarea
                          rows={3}
                          value={customGreetingText}
                          onChange={(e) => setCustomGreetingText(e.target.value)}
                          placeholder="Viết lời chào chân thành của bạn..."
                          className="w-full rounded-xl bg-[#F5F5F5] dark:bg-[#1C1C1C] p-3 text-xs text-[#111111] dark:text-[#F5F5F5] focus:outline-none resize-none"
                        />
                        <button
                          type="button"
                          disabled={!customGreetingText.trim() || submittingConnect}
                          onClick={() => handleConfirmSendGreeting(customGreetingText)}
                          className="px-4 py-2 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] text-xs font-semibold cursor-pointer disabled:opacity-40"
                        >
                          Gửi lời chào tự soạn
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 7. AGORA RTC SETTINGS MODAL */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white dark:bg-[#141414] rounded-3xl border border-black/10 dark:border-white/10 shadow-2xl p-6 space-y-4 text-left">
            <div className="flex items-center justify-between border-b border-black/5 dark:border-white/5 pb-3">
              <div className="flex items-center gap-2 font-display text-base font-semibold text-[#111111] dark:text-[#F5F5F5]">
                <Settings className="w-4 h-4 text-[#FACC15]" />
                <span>Cấu hình Agora Conversational AI</span>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="w-7 h-7 rounded-full bg-[#F4F4F4] dark:bg-[#1E1E1E] flex items-center justify-center text-neutral-500 hover:text-black dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-3.5">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                  Agora App ID
                </span>
                <input
                  type="text"
                  value={agoraSettings.appId}
                  onChange={(e) =>
                    setAgoraSettings((prev) => ({ ...prev, appId: e.target.value }))
                  }
                  placeholder={DEFAULT_AGORA_APP_ID}
                  className="w-full h-9 rounded-xl bg-[#F5F5F5] dark:bg-[#202020] px-3 font-mono text-xs text-[#111111] dark:text-[#F5F5F5] focus:outline-none border border-black/5 dark:border-white/5"
                />
                <span className="text-[11px] text-neutral-400">
                  Mặc định: <code className="font-mono">{DEFAULT_AGORA_APP_ID}</code>
                </span>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                  Agora Token / App Certificate (Tùy chọn)
                </span>
                <input
                  type="password"
                  value={agoraSettings.token}
                  onChange={(e) =>
                    setAgoraSettings((prev) => ({ ...prev, token: e.target.value }))
                  }
                  placeholder="Để trống nếu App ID chưa bật Token security"
                  className="w-full h-9 rounded-xl bg-[#F5F5F5] dark:bg-[#202020] px-3 text-xs text-[#111111] dark:text-[#F5F5F5] focus:outline-none border border-black/5 dark:border-white/5"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                  Agora Voice Channel
                </span>
                <input
                  type="text"
                  value={agoraSettings.channel}
                  onChange={(e) =>
                    setAgoraSettings((prev) => ({ ...prev, channel: e.target.value }))
                  }
                  placeholder={DEFAULT_AGORA_CHANNEL}
                  className="w-full h-9 rounded-xl bg-[#F5F5F5] dark:bg-[#202020] px-3 font-mono text-xs text-[#111111] dark:text-[#F5F5F5] focus:outline-none border border-black/5 dark:border-white/5"
                />
              </label>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    Giọng AI phát biểu
                  </span>
                  <select
                    value={agoraSettings.voiceGender}
                    onChange={(e) =>
                      setAgoraSettings((prev) => ({
                        ...prev,
                        voiceGender: e.target.value as 'female' | 'male',
                      }))
                    }
                    className="w-full h-9 rounded-xl bg-[#F5F5F5] dark:bg-[#202020] px-2 text-xs text-[#111111] dark:text-[#F5F5F5] focus:outline-none"
                  >
                    <option value="female">Nữ (Nhẹ nhàng)</option>
                    <option value="male">Nam (Trầm ấm)</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    Tự động đọc phản hồi
                  </span>
                  <div className="pt-1.5 flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="autoSpeakCheck"
                      checked={agoraSettings.autoSpeak}
                      onChange={(e) =>
                        setAgoraSettings((prev) => ({
                          ...prev,
                          autoSpeak: e.target.checked,
                        }))
                      }
                      className="accent-[#FACC15] w-4 h-4 cursor-pointer"
                    />
                    <label htmlFor="autoSpeakCheck" className="text-xs text-neutral-600 dark:text-neutral-300 cursor-pointer">
                      Bật giọng nói AI
                    </label>
                  </div>
                </label>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-black/5 dark:border-white/5">
                <button
                  type="button"
                  onClick={handleResetSettings}
                  className="text-xs text-neutral-500 hover:text-black dark:hover:text-white underline"
                >
                  Khôi phục mặc định
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] text-xs font-semibold cursor-pointer"
                >
                  Lưu cấu hình Agora
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Settings Saved Toast */}
      {settingsSavedToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#111111] text-white px-4 py-2.5 rounded-full text-xs shadow-lg flex items-center gap-2">
          <Check className="w-3.5 h-3.5 text-[#FACC15]" />
          <span>Đã lưu cấu hình Agora thành công.</span>
        </div>
      )}
    </div>
  );
};
