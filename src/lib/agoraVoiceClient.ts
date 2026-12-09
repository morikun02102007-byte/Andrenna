import AgoraRTC, {
  IAgoraRTCClient,
  ILocalAudioTrack,
  IRemoteAudioTrack,
} from 'agora-rtc-sdk-ng';
import {
  getAgoraVoiceSettings,
  type AgoraVoiceSettings,
} from './agoraVoiceSettings';
import type {
  AssistantResponsePayload,
  IntentCardSection,
  LifeNeedSuggestion,
  InferredIntentPayload,
  SpaceSuggestion,
} from '../types/andrenna';

export type AgoraCallState =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'speaking'
  | 'disconnected';

export interface VoiceTranscriptItem {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  intentSummary?: string;
  cardSections?: IntentCardSection[];
  lifeSuggestions?: LifeNeedSuggestion[];
  spaceSuggestions?: SpaceSuggestion[];
}

export interface AgoraVoiceEventCallbacks {
  onStateChange: (state: AgoraCallState) => void;
  onVolumeChange: (volume: number) => void; // 0 to 100
  onAiSpeakingChange: (isSpeaking: boolean) => void;
  onTranscript: (item: VoiceTranscriptItem) => void;
  onIntentInferred: (intent: InferredIntentPayload | null) => void;
  onCardSections: (sections: IntentCardSection[]) => void;
  onError: (errorMsg: string) => void;
  onDurationTick: (seconds: number) => void;
}

export class AgoraVoiceCallService {
  private client: IAgoraRTCClient | null = null;
  private localAudioTrack: ILocalAudioTrack | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private animFrameId: number | null = null;
  private callTimerId: ReturnType<typeof setInterval> | null = null;

  // Speech Recognition & Synthesis
  private recognition: any = null;
  private isRecognitionRunning = false;
  private currentUtterance: SpeechSynthesisUtterance | null = null;

  // Call stats
  private state: AgoraCallState = 'idle';
  private durationSeconds = 0;
  private isMuted = false;
  private isSpeakerOn = true;
  private callbacks: AgoraVoiceEventCallbacks;
  private settings: AgoraVoiceSettings;
  private userProfile: { displayName: string; comfortTags: string[] };

  constructor(
    callbacks: AgoraVoiceEventCallbacks,
    userProfile: { displayName: string; comfortTags: string[] }
  ) {
    this.callbacks = callbacks;
    this.userProfile = userProfile;
    this.settings = getAgoraVoiceSettings();
  }

  public getState(): AgoraCallState {
    return this.state;
  }

  public getIsMuted(): boolean {
    return this.isMuted;
  }

  public getIsSpeakerOn(): boolean {
    return this.isSpeakerOn;
  }

  public getDurationSeconds(): number {
    return this.durationSeconds;
  }

  public updateSettings(next: Partial<AgoraVoiceSettings>) {
    this.settings = { ...this.settings, ...next };
  }

  private setState(next: AgoraCallState) {
    this.state = next;
    this.callbacks.onStateChange(next);
  }

  /**
   * Start the Agora Conversational AI Voice Call
   */
  public async startCall(): Promise<void> {
    if (this.state === 'connecting' || this.state === 'listening' || this.state === 'speaking') {
      return;
    }

    this.settings = getAgoraVoiceSettings();
    const appId = this.settings.appId.trim();
    if (!appId) {
      this.callbacks.onError('Thiếu Agora App ID. Vui lòng kiểm tra lại cấu hình Agora.');
      return;
    }

    this.setState('connecting');
    this.durationSeconds = 0;
    this.isMuted = false;

    try {
      // 1. Initialize Agora RTC Client
      this.client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });

      // Handle remote audio from Agora Conversational AI Agent or channel participants
      this.client.on('user-published', async (user, mediaType) => {
        if (mediaType === 'audio' && this.client) {
          try {
            await this.client.subscribe(user, 'audio');
            const remoteAudio = user.audioTrack as IRemoteAudioTrack;
            if (remoteAudio && this.isSpeakerOn) {
              remoteAudio.play();
            }
          } catch (e) {
            console.warn('Agora remote audio subscribe error:', e);
          }
        }
      });

      this.client.on('exception', (event) => {
        console.warn('Agora client exception:', event);
      });

      // 2. Join Agora Voice Channel
      const uid = Math.floor(Math.random() * 900000) + 100000;
      const token = this.settings.token || null;
      await this.client.join(appId, this.settings.channel, token, uid);

      // 3. Create local microphone audio track
      try {
        this.localAudioTrack = await AgoraRTC.createMicrophoneAudioTrack({
          encoderConfig: 'speech_standard',
          AEC: true,
          ANS: true,
          AGC: true,
        });
        await this.client.publish(this.localAudioTrack);
        this.setupAudioVisualizer(this.localAudioTrack.getMediaStreamTrack());
      } catch (micErr) {
        console.warn('Microphone track error:', micErr);
        // Continue even if physical mic has permission barrier (allow text backup)
        this.callbacks.onError(
          'Không thể kích hoạt Micro trình duyệt. Bạn vẫn có thể dùng chế độ gõ chữ nhanh dự phòng.'
        );
      }

      // 4. Start call timer
      this.startDurationTimer();

      // 5. Initialize Web Speech Recognition for real-time Conversational AI
      this.setupSpeechRecognition();

      this.setState('listening');

      // AI initial greeting prompt
      this.triggerInitialAiGreeting();
    } catch (err: any) {
      console.error('Start Agora call error:', err);
      const msg = err?.message || 'Không thể kết nối Agora RTC. Vui lòng kiểm tra App ID và Token.';
      this.callbacks.onError(msg);
      this.endCall();
    }
  }

  /**
   * AI initial greeting on call join
   */
  private async triggerInitialAiGreeting() {
    const greetingText = `Chào ${this.userProfile.displayName || 'bạn'}, mình là Andrenna Conversational AI. Hôm nay bạn đang muốn chia sẻ hay tìm kiếm kết nối nào?`;
    const item: VoiceTranscriptItem = {
      id: `ai-greet-${Date.now()}`,
      sender: 'ai',
      text: greetingText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    this.callbacks.onTranscript(item);

    if (this.settings.autoSpeak && this.isSpeakerOn) {
      this.speakText(greetingText);
    }
  }

  /**
   * Set up Web Audio Analyser for the animated voice pulse orb
   */
  private setupAudioVisualizer(mediaStreamTrack: MediaStreamTrack) {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      this.audioContext = new AudioCtx();
      const stream = new MediaStream([mediaStreamTrack]);
      const source = this.audioContext.createMediaStreamSource(stream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 64;
      source.connect(this.analyser);

      const dataArray = new Uint8Array(this.analyser.frequencyBinCount);

      const updateVolume = () => {
        if (!this.analyser) return;
        this.analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length;
        const normalized = Math.min(100, Math.round((avg / 128) * 100));
        this.callbacks.onVolumeChange(normalized);
        this.animFrameId = requestAnimationFrame(updateVolume);
      };
      updateVolume();
    } catch (e) {
      console.warn('Audio visualizer setup error:', e);
    }
  }

  /**
   * Set up speech recognition
   */
  private setupSpeechRecognition() {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.info('SpeechRecognition API not available in this browser. Backup text input ready.');
      return;
    }

    try {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = true;
      this.recognition.interimResults = false;
      this.recognition.lang = 'vi-VN';

      this.recognition.onstart = () => {
        this.isRecognitionRunning = true;
      };

      this.recognition.onresult = async (event: any) => {
        const lastIndex = event.results.length - 1;
        const transcript = event.results[lastIndex]?.[0]?.transcript?.trim();
        if (transcript) {
          await this.handleUserUtterance(transcript);
        }
      };

      this.recognition.onerror = (e: any) => {
        if (e.error !== 'no-speech') {
          console.warn('SpeechRecognition error:', e.error);
        }
      };

      this.recognition.onend = () => {
        this.isRecognitionRunning = false;
        // Keep listening while call is live
        if (this.state !== 'idle' && this.state !== 'disconnected' && !this.isMuted) {
          try {
            this.recognition.start();
          } catch {
            // Ignore restart collisions
          }
        }
      };

      if (!this.isMuted) {
        this.recognition.start();
      }
    } catch (e) {
      console.warn('SpeechRecognition init error:', e);
    }
  }

  /**
   * Process a user utterance (from voice STT or quick backup text)
   */
  public async handleUserUtterance(text: string): Promise<void> {
    const trimmed = text.trim();
    if (!trimmed) return;

    // 1. Add user transcript item
    const userItem: VoiceTranscriptItem = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    this.callbacks.onTranscript(userItem);

    // 2. Transition state to 'speaking' (AI processing & speaking)
    this.setState('speaking');
    this.callbacks.onAiSpeakingChange(true);

    try {
      // Call Groq-powered Conversational AI assistant endpoint
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          message: trimmed,
          mode: 'companion',
          forceMatch: true,
          profile: {
            display_name: this.userProfile.displayName,
            comfort_tags: this.userProfile.comfortTags,
          },
        }),
      });

      const data = (await res.json()) as Partial<AssistantResponsePayload>;
      const reply = data.reply || 'Mình đã lắng nghe và thấu cảm ý định của bạn.';

      // Extract card sections & suggestions
      const cardSections: IntentCardSection[] = data.card_sections || [];
      const lifeSuggestions = data.life_suggestions || [];
      const spaceSuggestions = data.space_suggestions || [];
      const intentSummary = data.intent?.inferred_topic || undefined;

      if (data.intent) {
        this.callbacks.onIntentInferred(data.intent as InferredIntentPayload);
      }
      if (cardSections.length > 0) {
        this.callbacks.onCardSections(cardSections);
      }

      // 3. Add AI transcript item with cards attached
      const aiItem: VoiceTranscriptItem = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        intentSummary,
        cardSections: cardSections.length > 0 ? cardSections : undefined,
        lifeSuggestions: lifeSuggestions.length > 0 ? lifeSuggestions : undefined,
        spaceSuggestions: spaceSuggestions.length > 0 ? spaceSuggestions : undefined,
      };
      this.callbacks.onTranscript(aiItem);

      // 4. Synthesize voice speech
      if (this.settings.autoSpeak && this.isSpeakerOn) {
        await this.speakText(reply);
      }
    } catch (err: any) {
      console.warn('Conversational AI utterance handling error:', err);
      const fallbackReply =
        'Mình đã ghi nhận chia sẻ của bạn và đang gợi ý các kết nối phù hợp bên dưới nhé.';
      this.callbacks.onTranscript({
        id: `ai-err-${Date.now()}`,
        sender: 'ai',
        text: fallbackReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
      if (this.settings.autoSpeak && this.isSpeakerOn) {
        await this.speakText(fallbackReply);
      }
    } finally {
      if (this.state !== 'disconnected') {
        this.setState('listening');
      }
      this.callbacks.onAiSpeakingChange(false);
    }
  }

  /**
   * Text-to-Speech synthesis with voice animation
   */
  private speakText(text: string): Promise<void> {
    return new Promise((resolve) => {
      if (typeof window === 'undefined' || !window.speechSynthesis) {
        resolve();
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'vi-VN';
      utterance.rate = this.settings.speechRate || 0.95;
      utterance.pitch = this.settings.voiceGender === 'male' ? 0.9 : 1.05;

      // Simulated voice visualizer wave during speech
      let pulseTimer: any = null;
      let angle = 0;
      const startPulse = () => {
        pulseTimer = setInterval(() => {
          angle += 0.3;
          const wave = Math.abs(Math.sin(angle)) * 60 + 20;
          this.callbacks.onVolumeChange(Math.round(wave));
        }, 80);
      };

      utterance.onstart = () => {
        this.callbacks.onAiSpeakingChange(true);
        startPulse();
      };

      const finish = () => {
        if (pulseTimer) clearInterval(pulseTimer);
        this.callbacks.onVolumeChange(0);
        this.callbacks.onAiSpeakingChange(false);
        this.currentUtterance = null;
        resolve();
      };

      utterance.onend = finish;
      utterance.onerror = finish;

      this.currentUtterance = utterance;
      window.speechSynthesis.speak(utterance);
    });
  }

  /**
   * Toggle Mute / Unmute microphone
   */
  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.localAudioTrack) {
      this.localAudioTrack.setEnabled(!this.isMuted);
    }
    if (this.recognition) {
      if (this.isMuted && this.isRecognitionRunning) {
        try {
          this.recognition.stop();
        } catch {}
      } else if (!this.isMuted && !this.isRecognitionRunning) {
        try {
          this.recognition.start();
        } catch {}
      }
    }
    return this.isMuted;
  }

  /**
   * Toggle Speaker Audio output
   */
  public toggleSpeaker(): boolean {
    this.isSpeakerOn = !this.isSpeakerOn;
    if (!this.isSpeakerOn) {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    }
    return this.isSpeakerOn;
  }

  /**
   * Duration counter
   */
  private startDurationTimer() {
    if (this.callTimerId) clearInterval(this.callTimerId);
    this.callTimerId = setInterval(() => {
      this.durationSeconds += 1;
      this.callbacks.onDurationTick(this.durationSeconds);
    }, 1000);
  }

  /**
   * Hang up and tear down Agora Call
   */
  public async endCall(): Promise<void> {
    if (this.callTimerId) {
      clearInterval(this.callTimerId);
      this.callTimerId = null;
    }

    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }

    if (this.audioContext) {
      try {
        await this.audioContext.close();
      } catch {}
      this.audioContext = null;
      this.analyser = null;
    }

    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {}
      this.recognition = null;
      this.isRecognitionRunning = false;
    }

    if (this.localAudioTrack) {
      try {
        this.localAudioTrack.stop();
        this.localAudioTrack.close();
      } catch {}
      this.localAudioTrack = null;
    }

    if (this.client) {
      try {
        await this.client.leave();
      } catch {}
      this.client = null;
    }

    this.callbacks.onVolumeChange(0);
    this.callbacks.onAiSpeakingChange(false);
    this.setState('disconnected');

    // Return to idle ready state after 1.5s
    setTimeout(() => {
      if (this.state === 'disconnected') {
        this.setState('idle');
      }
    }, 1500);
  }
}
