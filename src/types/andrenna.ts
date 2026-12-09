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

export type AndrennaModeId = 'companion' | 'deep_reasoning' | 'intent_iseo';

export interface AndrennaModeOption {
  id: AndrennaModeId;
  label: string;
  shortLabel: string;
  description: string;
  isReasoningNative?: boolean;
}

export const ANDRENNA_MODE_OPTIONS: AndrennaModeOption[] = [
  {
    id: 'companion',
    label: 'Andrenna Đồng Hành',
    shortLabel: 'Đồng Hành',
    description: 'Mặc định · Lắng nghe nhẹ nhàng, thấu cảm & kết nối đời sống',
  },
  {
    id: 'deep_reasoning',
    label: 'Andrenna Suy Luận Sâu',
    shortLabel: 'Suy Luận Sâu',
    description: 'Phân tích đa chiều tâm lý, hoàn cảnh & ý định phức tạp',
    isReasoningNative: true,
  },
  {
    id: 'intent_iseo',
    label: 'Andrenna Intent & ISEO',
    shortLabel: 'Intent & ISEO',
    description: 'Tìm kiếm theo ý định & tối ưu hồ sơ ISEO cho cá nhân, nhà sáng tạo, thương hiệu',
  },
];

export interface DifyCardItem {
  id: string;
  title: string;
  subtitle?: string;
  description: string;
  reason?: string;
  tags?: string[];
  score?: number;
  partner_id?: string;
  partner_name?: string;
  partner_handle?: string;
  connectable?: boolean;
  action_label?: string;
}

export interface DifyIntentSection {
  id: string;
  section_title: string;
  section_type: string;
  cards: DifyCardItem[];
}

export interface CompanionMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
  thinking?: string | null;
  follow_ups?: string[];
  model_used?: string | null;
  conversation_id?: string | null;
  error_notice?: string | null;
  matches?: MatchCandidate[];
  inferred_topic?: string | null;
  intent_category?: IntentDomainCategory;
  is_collab_intent?: boolean;
  life_suggestions?: LifeNeedSuggestion[];
  space_suggestions?: SpaceSuggestion[];
  dify_sections?: DifyIntentSection[];
  connect_status_note?: string;
}

export interface PrivateConversationSession {
  id: string;
  dify_conversation_id?: string | null;
  title: string;
  created_at: string;
  updated_at: string;
  model_id: AndrennaModeId;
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

export type CommunityCategoryId =
  | 'quiet'
  | 'creative'
  | 'study_work'
  | 'life_support'
  | 'identity'
  | 'night_chill';

export interface CommunityCategoryOption {
  id: CommunityCategoryId;
  label: string;
  description: string;
  defaultTag: ComfortTag;
  artVariant: 0 | 1 | 2 | 3;
}

export const COMMUNITY_CATEGORIES: CommunityCategoryOption[] = [
  {
    id: 'quiet',
    label: 'Hướng nội & Tĩnh lặng',
    description: 'Ưu tiên chữ, nhịp chậm, không áp lực trả lời ngay.',
    defaultTag: 'Hướng nội / Yên tĩnh',
    artVariant: 0,
  },
  {
    id: 'creative',
    label: 'Sở thích & Sáng tạo',
    description: 'Viết lách, nhiếp ảnh, âm nhạc, thiết kế tối giản.',
    defaultTag: 'Ưu tiên nhắn tin',
    artVariant: 3,
  },
  {
    id: 'study_work',
    label: 'Học tập & Làm việc',
    description: 'Co-working im lặng, đọc tài liệu, giữ nhịp tập trung.',
    defaultTag: 'Nhịp độ chậm',
    artVariant: 2,
  },
  {
    id: 'life_support',
    label: 'Đời sống & Tâm sự',
    description: 'Chia sẻ chuyện thường ngày nhẹ nhàng, lắng nghe tôn trọng.',
    defaultTag: 'Không gian an toàn',
    artVariant: 1,
  },
  {
    id: 'identity',
    label: 'Cộng đồng bản sắc',
    description: 'LGBTQ+, Thân thiện Khiếm thính và các góc an toàn đặc thù.',
    defaultTag: 'LGBTQ+',
    artVariant: 2,
  },
  {
    id: 'night_chill',
    label: 'Đêm khuya & Thư giãn',
    description: 'Check-in cuối ngày, đọc sách khuya, nghe mưa.',
    defaultTag: 'Cú đêm',
    artVariant: 1,
  },
];

export type CommunityAiModelId = 'auto' | 'gemini' | 'gpt' | 'claude' | 'deepseek' | 'grok';

export interface CommunityAiModelOption {
  id: CommunityAiModelId;
  label: string;
  shortLabel: string;
  description: string;
}

export const COMMUNITY_AI_MODELS: CommunityAiModelOption[] = [
  {
    id: 'auto',
    label: 'Tự động (Multi-AI)',
    shortLabel: 'Tự động',
    description: 'Tự chọn engine phản hồi mượt và ổn định nhất',
  },
  {
    id: 'gemini',
    label: 'Gemini',
    shortLabel: 'Gemini',
    description: 'Nhanh, rõ cấu trúc và giàu ngữ cảnh tiếng Việt',
  },
  {
    id: 'gpt',
    label: 'GPT',
    shortLabel: 'GPT',
    description: 'Linh hoạt, gợi ý tên và mô tả cộng đồng sắc nét',
  },
  {
    id: 'claude',
    label: 'Claude',
    shortLabel: 'Claude',
    description: 'Tinh tế, giàu thấu cảm cho không gian an toàn',
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    shortLabel: 'DeepSeek',
    description: 'Phân tích mạch lạc tiêu chí & quy tắc cộng đồng',
  },
  {
    id: 'grok',
    label: 'Grok',
    shortLabel: 'Grok',
    description: 'Trực diện, tự nhiên và giàu ý tưởng mới mẻ',
  },
];

export interface CommunityDraft {
  title: string;
  category: CommunityCategoryId;
  category_label: string;
  tag: string;
  note: string;
  rules: string[];
  starter_prompt: string;
  art_variant: 0 | 1 | 2 | 3;
}

export interface CustomCommunity extends CommunityDraft {
  id: string;
  created_by: string;
  creator_name: string;
  creator_handle: string;
  ai_model_used: string;
  created_at: string;
}

export interface CommunityCircleMessage {
  id: string;
  community_id: string;
  sender_id: string;
  sender_name: string;
  sender_handle: string;
  content: string;
  created_at: string;
}
