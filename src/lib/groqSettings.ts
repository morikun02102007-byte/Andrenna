import { GROQ_MODEL_OPTIONS, type GroqModelOption } from '../types/andrenna';

const GROQ_USER_KEY_STORAGE = 'andrenna_user_groq_key_v1';
const GROQ_CUSTOM_MODELS_STORAGE = 'andrenna_custom_groq_models_v2';

export function loadUserGroqKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    return (localStorage.getItem(GROQ_USER_KEY_STORAGE) || '').trim();
  } catch {
    return '';
  }
}

export function saveUserGroqKey(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    const trimmed = key.trim();
    if (!trimmed) {
      localStorage.removeItem(GROQ_USER_KEY_STORAGE);
    } else {
      localStorage.setItem(GROQ_USER_KEY_STORAGE, trimmed);
    }
  } catch {
    // Ignore storage quota error
  }
}

export function clearUserGroqKey(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(GROQ_USER_KEY_STORAGE);
  } catch {
    // Ignore
  }
}

export function loadCustomGroqModels(): GroqModelOption[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(GROQ_CUSTOM_MODELS_STORAGE);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) => item && typeof item.id === 'string' && item.id.trim()
    );
  } catch {
    return [];
  }
}

export function saveCustomGroqModels(models: GroqModelOption[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(GROQ_CUSTOM_MODELS_STORAGE, JSON.stringify(models));
  } catch {
    // Ignore
  }
}

export function addCustomGroqModel(
  modelId: string,
  isReasoningNative = false
): GroqModelOption | null {
  const trimmed = modelId.trim();
  if (!trimmed) return null;

  const existingCustom = loadCustomGroqModels();
  if (
    GROQ_MODEL_OPTIONS.some((m) => m.id === trimmed) ||
    existingCustom.some((m) => m.id === trimmed)
  ) {
    const existing =
      GROQ_MODEL_OPTIONS.find((m) => m.id === trimmed) ||
      existingCustom.find((m) => m.id === trimmed);
    return existing ?? null;
  }

  const shortName = trimmed.split('/').pop() || trimmed;
  const newOption: GroqModelOption = {
    id: trimmed,
    label: shortName,
    shortLabel: shortName.length > 18 ? `${shortName.slice(0, 16)}…` : shortName,
    description: `Tùy chỉnh · Model ID: ${trimmed}`,
    isReasoningNative:
      isReasoningNative ||
      /r1|qwq|reasoning|deepseek/i.test(trimmed),
    isCustom: true,
  };

  const updated = [...existingCustom, newOption];
  saveCustomGroqModels(updated);
  return newOption;
}

export function removeCustomGroqModel(modelId: string): void {
  const existing = loadCustomGroqModels();
  const updated = existing.filter((m) => m.id !== modelId);
  saveCustomGroqModels(updated);
}

export function getAllGroqModelOptions(
  customModels: GroqModelOption[]
): GroqModelOption[] {
  return [...GROQ_MODEL_OPTIONS, ...customModels];
}
