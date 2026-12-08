export const COMFORT_TAGS = [
  'Ưu tiên nhắn tin',
  'Thân thiện Khiếm thính',
  'LGBTQ+',
  'Hướng nội / Yên tĩnh',
  'Nhịp độ chậm',
  'Cú đêm',
  'Không gian an toàn',
] as const;

export type ComfortTag = (typeof COMFORT_TAGS)[number];

export const GENDER_OPTIONS = [
  { value: 'female', label: 'Nữ' },
  { value: 'male', label: 'Nam' },
  { value: 'non_binary', label: 'Phi nhị nguyên / Khác' },
  { value: 'prefer_not_to_say', label: 'Không muốn tiết lộ' },
] as const;

export const SIGNAL_SYMBOLS = ['✦', '◌', '☾', '✧', '⌘', '☕'] as const;

export const PRESET_AVATARS = [
  { id: 'mono-1', label: 'Trăng khuyết', symbol: '☾', bg: '#111111', fg: '#FFFFFF' },
  { id: 'mono-2', label: 'Tĩnh lặng', symbol: '◌', bg: '#EFEFEF', fg: '#111111' },
  { id: 'mono-3', label: 'Ánh sao', symbol: '✦', bg: '#262626', fg: '#FFFFFF' },
  { id: 'mono-4', label: 'Nhịp dịu', symbol: '✧', bg: '#E5E5E5', fg: '#111111' },
] as const;

export const PRESET_COVERS = [
  { id: 'cover-1', label: 'Sương sớm', css: 'linear-gradient(135deg, #F5F5F5 0%, #E0E0E0 100%)' },
  { id: 'cover-2', label: 'Đêm tĩnh', css: 'linear-gradient(135deg, #171717 0%, #3F3F46 100%)' },
  { id: 'cover-3', label: 'Giấy mộc', css: 'linear-gradient(135deg, #FAFAFA 0%, #D4D4D4 100%)' },
] as const;

export interface LegalConsentRecord {
  terms_version: string;
  privacy_version: string;
  accepted_at: string;
  source: 'signup' | 'reconsent';
}

export interface ExtendedProfileMeta {
  first_name?: string;
  last_name?: string;
  birth_date?: string;
  gender?: string;
  avatar_url?: string;
  cover_url?: string;
  cover_position?: string;
  onboarding_completed?: boolean;
  legal_consent?: LegalConsentRecord;
  legal_consent_history?: LegalConsentRecord[];
  updated_at?: string;
}

export interface Profile extends ExtendedProfileMeta {
  id: string;
  display_name: string;
  handle: string;
  bio: string;
  comfort_tags: string[];
  completed_connections: number;
  created_at: string;
}

export type StoryEffectKey =
  | 'none'
  | 'mono-film'
  | 'warm-dusk'
  | 'soft-mist'
  | 'night-calm'
  | 'high-contrast';

export type StoryParticleKey = 'none' | 'film-grain' | 'soft-rain' | 'warm-dust';

export interface StoryTextLayer {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
  style: 'clean' | 'serif' | 'mono' | 'highlight';
  size: 'sm' | 'md' | 'lg';
}

export interface StoryStickerItem {
  id: string;
  content: string;
  kind: 'emoji' | 'stamp';
  x: number;
  y: number;
  scale: number;
  rotation: number;
}

export interface StoryMusicTrack {
  id: string;
  title: string;
  artist: string;
  mood: string;
  duration_label: string;
  notes: number[];
  waveform: 'sine' | 'triangle';
}

export interface StoryPayload {
  background_image?: string;
  background_gradient?: string;
  effect?: StoryEffectKey;
  particle?: StoryParticleKey;
  text_layers?: StoryTextLayer[];
  stickers?: StoryStickerItem[];
  music_track_id?: string | null;
  music_title?: string;
  music_artist?: string;
  custom_audio_url?: string;
}

export interface Signal {
  id: string;
  user_id: string;
  symbol: string;
  caption: string;
  accent_tone: string;
  expires_at: string;
  created_at: string;
  profile?: Profile;
  story_data?: StoryPayload;
}

export interface Intent {
  id: string;
  user_id: string;
  raw_input: string;
  inferred_topic: string | null;
  pace: string;
  seeking: string[];
  offering: string[];
  comfort_tags: string[];
  implicit_need: string | null;
  icebreaker: string | null;
  status: string;
  expires_at: string;
  created_at: string;
  profile?: Profile;
}

export interface IntentMatch {
  id: string;
  intent_a_id: string | null;
  intent_b_id: string | null;
  user_a_id: string;
  user_b_id: string;
  match_score: number;
  match_reason: string;
  status: string;
  created_at: string;
  partner?: Profile;
  partner_intent?: Intent | null;
}

export interface SessionMessage {
  id: string;
  match_id: string;
  sender_id: string;
  content: string;
  created_at: string;
}

export interface MatchCandidate {
  profile: Profile;
  intent: Intent;
  match_score: number;
  match_reason: string;
  icebreaker: string;
}

export type IntentDomainCategory =
  | 'confide'
  | 'cowork'
  | 'hangout'
  | 'aesthetic'
  | 'roleplay'
  | 'support'
  | 'collab'
  | 'general';

export interface LifeNeedSuggestion {
  id: string;
  category: IntentDomainCategory;
  title: string;
  scenario: string;
  fit_reason: string;
  suggested_tags: string[];
  partner_id?: string;
  partner_name?: string;
  partner_handle?: string;
}

export interface SpaceSuggestion {
  id: string;
  action: 'small-group' | 'slow-letter' | 'short-signal' | 'saved-space' | 'intents' | 'roleplay';
  title: string;
  subtitle: string;
  cta_label: string;
  room_id?: string;
}

export interface GreetingDraft {
  id: string;
  tone_label: string;
  tone_key: 'gentle' | 'direct_collab' | 'everyday';
  text: string;
}

export interface ConnectTarget {
  source: 'peer' | 'life_need';
  partnerId?: string;
  displayName: string;
  handle?: string;
  intentId?: string | null;
  category: IntentDomainCategory;
  topic: string;
  matchScore?: number;
  summaryReason: string;
  comfortTags: string[];
}

export type GroqModelId = string;

export interface GroqModelOption {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  isReasoningNative?: boolean;
  isCustom?: boolean;
}

export const GROQ_MODEL_OPTIONS: GroqModelOption[] = [
  {
    id: 'llama-3.3-70b-versatile',
    label: 'Llama 3.3 70B',
    shortLabel: 'Llama 3.3 70B',
    description: 'Mặc định · Cân bằng, thấu cảm & hiểu ý định sâu',
  },
  {
    id: 'llama-3.1-8b-instant',
    label: 'Llama 3.1 8B',
    shortLabel: 'Llama 3.1 8B',
    description: 'Phản hồi siêu nhanh cho trò chuyện nhẹ nhàng',
  },
  {
    id: 'deepseek-r1-distill-llama-70b',
    label: 'DeepSeek R1 Distill 70B',
    shortLabel: 'DeepSeek R1 70B',
    description: 'Chuyên suy luận sâu & phân tích đa chiều',
    isReasoningNative: true,
  },
  {
    id: 'qwen-2.5-32b',
    label: 'Qwen 2.5 32B',
    shortLabel: 'Qwen 2.5 32B',
    description: 'Ngôn ngữ tự nhiên, sáng tạo & tinh tế',
  },
  {
    id: 'qwen-qwq-32b',
    label: 'Qwen QwQ 32B',
    shortLabel: 'Qwen QwQ 32B',
    description: 'Chuyên suy luận logic & phân tích sâu',
    isReasoningNative: true,
  },
  {
    id: 'mistral-saba-24b',
    label: 'Mistral Saba 24B',
    shortLabel: 'Mistral Saba',
    description: 'Mượt mà, nhanh nhạy và tối ưu hội thoại',
  },
];

export interface CompanionMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
  thinking?: string | null;
  follow_ups?: string[];
  model_used?: string | null;
  matches?: MatchCandidate[];
  inferred_topic?: string | null;
  intent_category?: IntentDomainCategory;
  is_collab_intent?: boolean;
  life_suggestions?: LifeNeedSuggestion[];
  space_suggestions?: SpaceSuggestion[];
  connect_status_note?: string;
}

export interface PrivateConversationSession {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  model_id: GroqModelId;
  reasoning_enabled: boolean;
  messages: CompanionMessage[];
}

export interface SmallGroupRoom {
  id: string;
  title: string;
  subtitle: string;
  rhythm_label: string;
}

export interface SmallGroupMessage {
  id: string;
  room_id: string;
  sender_id: string;
  sender_name: string;
  sender_handle: string;
  content: string;
  created_at: string;
}

export interface SlowLetter {
  id: string;
  author_id: string;
  author_name: string;
  title: string;
  content: string;
  mood_label: string;
  pace_label: string;
  created_at: string;
}

export interface SavedSpaceItem {
  id: string;
  user_id: string;
  kind: 'note' | 'image';
  title: string;
  content: string;
  image_url?: string;
  created_at: string;
}
