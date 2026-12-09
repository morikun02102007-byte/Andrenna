export interface AgoraVoiceSettings {
  appId: string;
  appCertificate: string;
  token: string;
  channel: string;
  agentName: string;
  autoSpeak: boolean;
  voiceGender: 'female' | 'male';
  speechRate: number;
}

export const DEFAULT_AGORA_APP_ID = '25d31eddee0c4cdab12590f280b0c54f';
export const DEFAULT_AGORA_CHANNEL = 'andrenna-voice';

const STORAGE_KEY = 'andrenna_agora_voice_settings_v1';

export const DEFAULT_AGORA_SETTINGS: AgoraVoiceSettings = {
  appId: DEFAULT_AGORA_APP_ID,
  appCertificate: '',
  token: '',
  channel: DEFAULT_AGORA_CHANNEL,
  agentName: 'Andrenna Conversational AI',
  autoSpeak: true,
  voiceGender: 'female',
  speechRate: 0.95,
};

export function getAgoraVoiceSettings(): AgoraVoiceSettings {
  if (typeof window === 'undefined') return DEFAULT_AGORA_SETTINGS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_AGORA_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AgoraVoiceSettings>;
    return {
      appId: (parsed.appId || DEFAULT_AGORA_APP_ID).trim(),
      appCertificate: (parsed.appCertificate || '').trim(),
      token: (parsed.token || '').trim(),
      channel: (parsed.channel || DEFAULT_AGORA_CHANNEL).trim(),
      agentName: parsed.agentName || 'Andrenna Conversational AI',
      autoSpeak: parsed.autoSpeak ?? true,
      voiceGender: parsed.voiceGender === 'male' ? 'male' : 'female',
      speechRate: typeof parsed.speechRate === 'number' ? parsed.speechRate : 0.95,
    };
  } catch {
    return DEFAULT_AGORA_SETTINGS;
  }
}

export function saveAgoraVoiceSettings(
  settings: Partial<AgoraVoiceSettings>
): AgoraVoiceSettings {
  const current = getAgoraVoiceSettings();
  const next: AgoraVoiceSettings = {
    ...current,
    ...settings,
    appId: (settings.appId !== undefined ? settings.appId : current.appId).trim() || DEFAULT_AGORA_APP_ID,
    channel: (settings.channel !== undefined ? settings.channel : current.channel).trim() || DEFAULT_AGORA_CHANNEL,
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Local storage unavailable
  }
  return next;
}

export function resetAgoraVoiceSettings(): AgoraVoiceSettings {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return DEFAULT_AGORA_SETTINGS;
}
