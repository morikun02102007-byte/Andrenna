import type {
  IntentMatch,
  MatchCandidate,
  Profile,
  Signal,
} from '../types/andrenna';
import {
  INTENT_TAGS,
  INTENT_TAG_MAP,
  type IntentTagId,
  type VideoPost,
} from './videoFeedStore';

export type IntentSearchScope = 'all' | 'journals' | 'people' | 'conversations';

export interface QuickIntentSuggestion {
  id: string;
  label: string;
  query: string;
  tagId?: IntentTagId;
}

export const QUICK_INTENT_SUGGESTIONS: QuickIntentSuggestion[] = [
  {
    id: 'q-companion',
    label: 'Tìm người đồng hành',
    query: 'Tìm người đồng hành',
    tagId: 'companion',
  },
  {
    id: 'q-calm',
    label: 'Cần sự yên tĩnh / chữa lành',
    query: 'Cần sự yên tĩnh / chữa lành',
    tagId: 'calm',
  },
  {
    id: 'q-creative',
    label: 'Tìm cảm hứng sáng tạo',
    query: 'Tìm cảm hứng sáng tạo',
    tagId: 'creative',
  },
  {
    id: 'q-daily',
    label: 'Nhu cầu đời sống hằng ngày',
    query: 'Nhu cầu đời sống',
    tagId: 'daily',
  },
  {
    id: 'q-community',
    label: 'Kết nối cộng đồng / collab',
    query: 'collab',
    tagId: 'community',
  },
  {
    id: 'q-music',
    label: 'Âm nhạc & thẩm mỹ',
    query: 'Âm nhạc',
    tagId: 'music',
  },
  {
    id: 'q-study',
    label: 'Học im lặng cùng nhau',
    query: 'học im lặng',
  },
  {
    id: 'q-heal',
    label: 'Hồi phục năng lượng',
    query: 'hồi phục năng lượng',
  },
];

export function normalizeVietnamese(input: string): string {
  return (input || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const INTENT_SYNONYM_MAP: Record<IntentTagId, string[]> = {
  companion: [
    'dong hanh',
    'hoc im lang',
    'lam viec chung',
    'di dao',
    'tro chuyen',
    'tam su',
    'ban cung',
    'khong co don',
    'ngoi canh',
  ],
  calm: [
    'yen tinh',
    'chua lanh',
    'tho sau',
    'binh yen',
    'hoi phuc',
    'nghi ngoi',
    'goc lang',
    'cham lai',
    'ap luc',
    'het pin',
    'thu gian',
  ],
  creative: [
    'sang tao',
    'thiet ke',
    'phac thao',
    'y tuong',
    'viet lach',
    'thi giac',
    'toi gian',
    'anh sang',
    'cam hung',
    'nghe thuat',
  ],
  daily: [
    'doi song',
    'hang ngay',
    'thuong ngay',
    'ca phe',
    'tra am',
    'ban lam viec',
    'buoi sang',
    'buoi chieu',
    'nau an',
    'thoi quen',
    'don dep',
  ],
  community: [
    'cong dong',
    'collab',
    'du an',
    'workshop',
    'vong tron',
    'nhom nho',
    'chia se',
    'hop tac',
  ],
  music: [
    'am nhac',
    'giai dieu',
    'am thanh',
    'tham my',
    'doc sach',
    'diu nhe',
    'lo-fi',
    'nhac',
  ],
};

function inferIntentTagsFromQuery(normalizedQuery: string): IntentTagId[] {
  if (!normalizedQuery) return [];
  const matched: IntentTagId[] = [];
  for (const tag of INTENT_TAGS) {
    const labelNorm = normalizeVietnamese(tag.label);
    const shortNorm = normalizeVietnamese(tag.shortLabel);
    const descNorm = normalizeVietnamese(tag.description);
    const synonyms = INTENT_SYNONYM_MAP[tag.id] || [];

    const hasDirect =
      normalizedQuery.includes(shortNorm) ||
      labelNorm.includes(normalizedQuery) ||
      normalizedQuery.includes(labelNorm) ||
      descNorm.includes(normalizedQuery);

    const hasSynonym = synonyms.some(
      (syn) => normalizedQuery.includes(syn) || syn.includes(normalizedQuery)
    );

    if (hasDirect || hasSynonym) {
      matched.push(tag.id);
    }
  }
  return matched;
}

function scoreNormalizedText(
  normalizedQuery: string,
  tokens: string[],
  fields: Array<{ text: string; weight: number }>
): number {
  if (!normalizedQuery) return 0;
  let score = 0;

  for (const field of fields) {
    const normField = normalizeVietnamese(field.text);
    if (!normField) continue;

    if (normField.includes(normalizedQuery)) {
      score += field.weight * 2.2;
    } else if (tokens.length > 0) {
      let matchedTokens = 0;
      for (const tk of tokens) {
        if (tk.length >= 2 && normField.includes(tk)) {
          matchedTokens += 1;
        }
      }
      if (matchedTokens > 0) {
        score += (matchedTokens / tokens.length) * field.weight;
      }
    }
  }

  return score;
}

export type IntentSearchResult =
  | {
      type: 'journal';
      id: string;
      relevance: number;
      intentLabels: string[];
      matchBasis: string;
      post: VideoPost;
    }
  | {
      type: 'person';
      id: string;
      relevance: number;
      intentLabels: string[];
      matchBasis: string;
      profile: Profile;
      intentTopic: string;
      intentSummary: string;
      candidate?: MatchCandidate;
      signal?: Signal;
    }
  | {
      type: 'conversation';
      id: string;
      relevance: number;
      intentLabels: string[];
      matchBasis: string;
      session: IntentMatch;
    };

export interface IntentSearchParams {
  query: string;
  selectedIntentTags: IntentTagId[];
  scope: IntentSearchScope;
  posts: VideoPost[];
  candidates: MatchCandidate[];
  communityProfiles: Profile[];
  signals: Signal[];
  sessions: IntentMatch[];
  currentUserId: string;
}

export function runIntentSearch(params: IntentSearchParams): IntentSearchResult[] {
  const rawQuery = params.query.trim();
  const normalizedQuery = normalizeVietnamese(rawQuery);
  const tokens = normalizedQuery
    .split(' ')
    .filter((t) => t.length >= 2);
  const inferredTags = inferIntentTagsFromQuery(normalizedQuery);
  const activeTagSet = new Set<IntentTagId>(params.selectedIntentTags);

  const hasFilter = Boolean(normalizedQuery) || activeTagSet.size > 0;
  const results: IntentSearchResult[] = [];

  // 1. Search JOURNALS (including newly created user Journals via +)
  if (params.scope === 'all' || params.scope === 'journals') {
    const journalPosts = params.posts.filter((p) => p.kind === 'journal');
    for (const post of journalPosts) {
      const intentLabels = post.intents.map(
        (id) => INTENT_TAG_MAP[id]?.label || id
      );

      // If user explicitly toggled specific Intent chips, filter strictly to matching tags
      if (activeTagSet.size > 0) {
        const matchesSelectedTag = post.intents.some((id) => activeTagSet.has(id));
        if (!matchesSelectedTag) continue;
      }

      let relevance = activeTagSet.size > 0 ? 45 : 10;
      let matchBasis = 'Ý định Journal';

      if (normalizedQuery) {
        const tagScore = post.intents.some((id) => inferredTags.includes(id)) ? 40 : 0;
        const intentNoteScore = scoreNormalizedText(normalizedQuery, tokens, [
          { text: post.customIntentNote || '', weight: 38 },
          { text: intentLabels.join(' '), weight: 34 },
        ]);
        const contentScore = scoreNormalizedText(normalizedQuery, tokens, [
          { text: post.title, weight: 28 },
          { text: post.description, weight: 20 },
          { text: `${post.authorName} ${post.authorHandle}`, weight: 12 },
        ]);

        const totalQueryScore = tagScore + intentNoteScore + contentScore;
        if (totalQueryScore <= 0) continue;

        relevance += totalQueryScore;
        if (intentNoteScore > 0 || tagScore > 0) {
          matchBasis = 'Khớp thẻ & ghi chú ý định';
        } else {
          matchBasis = 'Khớp nội dung Journal';
        }
      } else if (activeTagSet.size > 0) {
        matchBasis = 'Khớp thẻ ý định đã chọn';
      }

      results.push({
        type: 'journal',
        id: `journal-${post.id}`,
        relevance,
        intentLabels,
        matchBasis,
        post,
      });
    }
  }

  // 2. Search PEOPLE / INTENT CONNECTIONS & SIGNALS
  if (params.scope === 'all' || params.scope === 'people') {
    const seenPersonIds = new Set<string>();
    const signalByUser = new Map<string, Signal>();
    for (const sig of params.signals) {
      if (sig.user_id !== params.currentUserId && !signalByUser.has(sig.user_id)) {
        signalByUser.set(sig.user_id, sig);
      }
    }

    // 2a. Match candidates from Intent radar
    for (const cand of params.candidates) {
      if (cand.profile.id === params.currentUserId) continue;
      seenPersonIds.add(cand.profile.id);

      const sig = signalByUser.get(cand.profile.id);
      const intentTopic =
        cand.intent.inferred_topic ||
        cand.intent.raw_input ||
        'Kết nối nhịp chậm qua văn bản';
      const intentSummary = [
        cand.match_reason,
        cand.intent.seeking?.length
          ? `Đang tìm: ${cand.intent.seeking.join(', ')}`
          : '',
        sig?.caption ? `Signal: ${sig.caption}` : '',
      ]
        .filter(Boolean)
        .join(' · ');

      const combinedText = [
        intentTopic,
        cand.intent.raw_input,
        cand.intent.implicit_need,
        cand.intent.seeking.join(' '),
        cand.intent.offering.join(' '),
        cand.match_reason,
        cand.profile.bio || '',
        cand.profile.comfort_tags.join(' '),
        sig?.caption || '',
      ].join(' ');

      const detectedTags = inferIntentTagsFromQuery(normalizeVietnamese(combinedText));

      if (activeTagSet.size > 0) {
        const matchesSelected = detectedTags.some((id) => activeTagSet.has(id));
        if (!matchesSelected) continue;
      }

      let relevance = activeTagSet.size > 0 ? 40 : 12;
      let matchBasis = 'Ý định kết nối';

      if (normalizedQuery) {
        const tagBonus = detectedTags.some((id) => inferredTags.includes(id)) ? 32 : 0;
        const textScore = scoreNormalizedText(normalizedQuery, tokens, [
          { text: intentTopic, weight: 36 },
          { text: cand.intent.seeking.join(' '), weight: 30 },
          { text: cand.match_reason, weight: 26 },
          { text: sig?.caption || '', weight: 24 },
          { text: cand.profile.bio || '', weight: 18 },
          { text: `${cand.profile.display_name} ${cand.profile.handle}`, weight: 12 },
        ]);
        const total = tagBonus + textScore;
        if (total <= 0) continue;
        relevance += total;
        matchBasis = 'Khớp ý định kết nối';
      } else if (activeTagSet.size > 0) {
        matchBasis = 'Cùng thẻ ý định';
      }

      const labels =
        detectedTags.length > 0
          ? detectedTags.slice(0, 2).map((id) => INTENT_TAG_MAP[id]?.label || id)
          : ['Kết nối đồng điệu'];

      results.push({
        type: 'person',
        id: `person-${cand.profile.id}`,
        relevance,
        intentLabels: labels,
        matchBasis,
        profile: cand.profile,
        intentTopic,
        intentSummary,
        candidate: cand,
        signal: sig,
      });
    }

    // 2b. Community profiles & Signal posters not yet in candidates
    for (const member of params.communityProfiles) {
      if (member.id === params.currentUserId || seenPersonIds.has(member.id)) continue;
      seenPersonIds.add(member.id);

      const sig = signalByUser.get(member.id);
      const intentTopic = sig?.caption
        ? `Signal: ${sig.caption}`
        : member.bio || 'Thành viên ưu tiên giao tiếp chậm rãi';
      const intentSummary = member.bio || 'Thích chia sẻ qua tin nhắn văn bản nhẹ nhàng.';

      const combinedText = [
        intentTopic,
        member.bio || '',
        member.comfort_tags.join(' '),
        sig?.caption || '',
        member.display_name,
        member.handle,
      ].join(' ');

      const detectedTags = inferIntentTagsFromQuery(normalizeVietnamese(combinedText));

      if (activeTagSet.size > 0) {
        const matchesSelected = detectedTags.some((id) => activeTagSet.has(id));
        if (!matchesSelected) continue;
      }

      let relevance = activeTagSet.size > 0 ? 35 : 8;
      let matchBasis = sig ? 'Signal 12 giờ' : 'Thành viên cộng đồng';

      if (normalizedQuery) {
        const tagBonus = detectedTags.some((id) => inferredTags.includes(id)) ? 28 : 0;
        const textScore = scoreNormalizedText(normalizedQuery, tokens, [
          { text: sig?.caption || '', weight: 32 },
          { text: member.bio || '', weight: 26 },
          { text: member.comfort_tags.join(' '), weight: 22 },
          { text: `${member.display_name} ${member.handle}`, weight: 14 },
        ]);
        const total = tagBonus + textScore;
        if (total <= 0) continue;
        relevance += total;
        matchBasis = sig ? 'Khớp Signal & ý định' : 'Khớp hồ sơ ý định';
      }

      const labels =
        detectedTags.length > 0
          ? detectedTags.slice(0, 2).map((id) => INTENT_TAG_MAP[id]?.label || id)
          : [sig ? 'Chia sẻ thường ngày' : 'Kết nối nhẹ nhàng'];

      results.push({
        type: 'person',
        id: `person-${member.id}`,
        relevance,
        intentLabels: labels,
        matchBasis,
        profile: member,
        intentTopic,
        intentSummary,
        signal: sig,
      });
    }
  }

  // 3. Search CONVERSATIONS (Signal-style active 1-1 chats)
  if (params.scope === 'all' || params.scope === 'conversations') {
    for (const session of params.sessions) {
      const partnerName = session.partner?.display_name || 'Thành viên';
      const partnerHandle = session.partner?.handle || 'thanhvien';
      const reason = session.match_reason || '';
      const partnerTopic = session.partner_intent?.inferred_topic || '';
      const partnerIntentDetail = [
        ...(session.partner_intent?.seeking || []),
        ...(session.partner_intent?.offering || []),
        session.partner_intent?.icebreaker || '',
      ].join(' ');
      const combinedText = [
        reason,
        partnerTopic,
        partnerName,
        partnerHandle,
        session.partner?.bio || '',
        partnerIntentDetail,
      ].join(' ');

      const detectedTags = inferIntentTagsFromQuery(normalizeVietnamese(combinedText));

      if (activeTagSet.size > 0) {
        const matchesSelected = detectedTags.some((id) => activeTagSet.has(id));
        if (!matchesSelected) continue;
      }

      let relevance = activeTagSet.size > 0 ? 36 : 9;
      let matchBasis = 'Cuộc trò chuyện riêng tư';

      if (normalizedQuery) {
        const tagBonus = detectedTags.some((id) => inferredTags.includes(id)) ? 26 : 0;
        const textScore = scoreNormalizedText(normalizedQuery, tokens, [
          { text: reason, weight: 34 },
          { text: partnerTopic, weight: 30 },
          { text: partnerIntentDetail, weight: 22 },
          { text: `${partnerName} ${partnerHandle}`, weight: 16 },
        ]);
        const total = tagBonus + textScore;
        if (total <= 0) continue;
        relevance += total;
        matchBasis = 'Khớp ý định cuộc trò chuyện';
      }

      const labels =
        detectedTags.length > 0
          ? detectedTags.slice(0, 2).map((id) => INTENT_TAG_MAP[id]?.label || id)
          : ['Trò chuyện 1-1'];

      results.push({
        type: 'conversation',
        id: `conv-${session.id}`,
        relevance,
        intentLabels: labels,
        matchBasis,
        session,
      });
    }
  }

  // Sort strictly by Intent relevance (never by likes/views/popularity)
  if (hasFilter) {
    results.sort((a, b) => b.relevance - a.relevance);
  } else {
    // When browsing all without query, keep calm natural ordering: Journals & Intent Connections
    results.sort((a, b) => b.relevance - a.relevance);
  }

  return results;
}
