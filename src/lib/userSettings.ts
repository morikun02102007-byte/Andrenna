export type FontScaleMode = 'default' | 'comfortable';
export type DefaultPaceMode = 'slow' | 'gentle' | 'open';

export interface UserSettings {
  reduceMotion: boolean;
  fontScale: FontScaleMode;
  soundEnabled: boolean;
  defaultPace: DefaultPaceMode;
  allowIntentMatching: boolean;
  allowSignalReplies: boolean;
  showBirthDateOnProfile: boolean;
}

const USER_SETTINGS_PREFIX = 'andrenna_user_settings_v1';

export const DEFAULT_USER_SETTINGS: UserSettings = {
  reduceMotion: false,
  fontScale: 'default',
  soundEnabled: true,
  defaultPace: 'gentle',
  allowIntentMatching: true,
  allowSignalReplies: true,
  showBirthDateOnProfile: false,
};

function getKey(userId?: string): string {
  return userId ? `${USER_SETTINGS_PREFIX}_${userId}` : USER_SETTINGS_PREFIX;
}

export function loadUserSettings(userId?: string): UserSettings {
  try {
    const raw =
      localStorage.getItem(getKey(userId)) ||
      localStorage.getItem(USER_SETTINGS_PREFIX);
    if (!raw) return DEFAULT_USER_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      ...DEFAULT_USER_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_USER_SETTINGS;
  }
}

export function saveUserSettings(
  userId: string | undefined,
  next: UserSettings
): UserSettings {
  try {
    const serialized = JSON.stringify(next);
    localStorage.setItem(getKey(userId), serialized);
    localStorage.setItem(USER_SETTINGS_PREFIX, serialized);
  } catch {
    // Ignore storage quota errors
  }
  applyUserSettingsToDocument(next);
  return next;
}

export function applyUserSettingsToDocument(settings: UserSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('reduce-motion', Boolean(settings.reduceMotion));
  root.classList.toggle('font-comfortable', settings.fontScale === 'comfortable');
}
