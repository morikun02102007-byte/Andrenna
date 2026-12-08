export const COMFORT_TAGS = [
  'Text-First',
  'Deaf / Mute Friendly',
  'LGBTQ+',
  'Quiet / Introvert',
  'Slow Pace',
  'Night Owl',
  'Safe Space',
] as const;

export type ComfortTag = (typeof COMFORT_TAGS)[number];

export const SIGNAL_SYMBOLS = ['✦', '◌', '☾', '✧', '⌘', '☕'] as const;

export const SIGNAL_ACCENTS = [
  { label: 'Warm Sun', value: '#FACC15' },
  { label: 'Soft Amber', value: '#EAB308' },
  { label: 'Ink Slate', value: '#111111' },
  { label: 'Stone Mist', value: '#737373' },
] as const;

export interface Profile {
  id: string;
  display_name: string;
  handle: string;
  bio: string;
  comfort_tags: string[];
  completed_connections: number;
  created_at: string;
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

export interface CompanionMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
  matches?: MatchCandidate[];
  inferred_topic?: string | null;
}
