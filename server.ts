import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

type HistoryMessage = {
  role: 'user' | 'assistant';
  content: string;
};

type AssistantRequestBody = {
  message?: string;
  history?: HistoryMessage[];
  profile?: {
    display_name?: string;
    comfort_tags?: string[];
  };
  forceMatch?: boolean;
};

type IntentDomainCategory =
  | 'confide'
  | 'cowork'
  | 'hangout'
  | 'aesthetic'
  | 'roleplay'
  | 'support'
  | 'collab'
  | 'general';

type InferredIntent = {
  inferred_topic: string;
  pace: 'gentle' | 'slow' | 'open';
  category: IntentDomainCategory;
  is_collab: boolean;
  seeking: string[];
  offering: string[];
  comfort_tags: string[];
  implicit_need: string;
  icebreaker: string;
};

type LifeNeedSuggestionPayload = {
  id: string;
  category: IntentDomainCategory;
  title: string;
  scenario: string;
  fit_reason: string;
  suggested_tags: string[];
};

type SpaceSuggestionPayload = {
  id: string;
  action: 'small-group' | 'slow-letter' | 'short-signal' | 'saved-space' | 'intents' | 'roleplay';
  title: string;
  subtitle: string;
  cta_label: string;
};

type AssistantResponsePayload = {
  reply: string;
  hasIntent: boolean;
  intent: InferredIntent | null;
  life_suggestions: LifeNeedSuggestionPayload[];
  space_suggestions: SpaceSuggestionPayload[];
};

type GreetingRequestBody = {
  target?: {
    displayName?: string;
    topic?: string;
    category?: IntentDomainCategory;
    summaryReason?: string;
  };
  selectedConditions?: string[];
  conditionsText?: string;
  userProfile?: {
    display_name?: string;
    comfort_tags?: string[];
  };
  userMessage?: string;
};

type GreetingDraftPayload = {
  id: string;
  tone_label: string;
  tone_key: 'gentle' | 'direct_collab' | 'everyday';
  text: string;
};

function detectLifeCategory(text: string): IntentDomainCategory {
  const lower = text.toLowerCase();
  if (/collab|hợp tác|dự án|project|cùng làm|cùng xây|thiết kế chung|viết chung|partner|sáng tác chung|startup|ý tưởng/i.test(lower)) {
    return 'collab';
  }
  if (/học bài|làm việc|deadline|im lặng|co-work|cowork|ngồi học|tập trung|ôn thi|đọc sách cùng/i.test(lower)) {
    return 'cowork';
  }
  if (/đi dạo|cà phê|cafe|trà sữa|ăn uống|đi ăn|dạo phố|cuối tuần|ra ngoài|xem phim|triển lãm/i.test(lower)) {
    return 'hangout';
  }
  if (/góp ý|phối đồ|gu thẩm mỹ|outfit|decor|phòng|ảnh|màu sắc|thẩm mỹ|phong cách|chọn đồ/i.test(lower)) {
    return 'aesthetic';
  }
  if (/role-play|roleplay|nhập vai|tập nói|luyện giao tiếp|từ chối|tập mở lời|kịch bản/i.test(lower)) {
    return 'roleplay';
  }
  if (/khó khăn|mệt mỏi|áp lực|buồn|chông chênh|khủng hoảng|vượt qua|tổn thương|lo âu|mất ngủ|stress/i.test(lower)) {
    return 'support';
  }
  if (/tâm sự|lắng nghe|chia sẻ|cô đơn|nói chuyện|kể|nhẹ lòng|nhắn tin/i.test(lower)) {
    return 'confide';
  }
  return 'general';
}

function buildLifeSuggestionsForCategory(
  category: IntentDomainCategory,
  userTags: string[]
): LifeNeedSuggestionPayload[] {
  const baseTag = userTags[0] || 'Ưu tiên nhắn tin';
  switch (category) {
    case 'collab':
      return [
        {
          id: 'life-collab-1',
          category: 'collab',
          title: 'Bạn đồng hành collab nhịp chậm & rõ ràng',
          scenario: 'Cùng ghép ý tưởng sáng tạo hoặc làm dự án nhỏ qua tin nhắn, không họp voice áp lực.',
          fit_reason: `Phù hợp khi bạn cần người trao đổi thẳng thắn, tôn trọng nhịp độ riêng và giữ được sự tối giản (${baseTag}).`,
          suggested_tags: ['Ưu tiên nhắn tin', 'Nhịp độ chậm', 'Không gian an toàn'],
        },
        {
          id: 'life-collab-2',
          category: 'collab',
          title: 'Đối tác góp sức theo vai trò bổ trợ',
          scenario: 'Tìm người có kỹ năng hoặc góc nhìn khác để bổ sung cho phần bạn đang thiếu trong dự án.',
          fit_reason: 'Giúp hai bạn chia việc nhẹ nhàng mà vẫn thống nhất phong cách và ranh giới ngay từ đầu.',
          suggested_tags: ['Ưu tiên nhắn tin', 'Hướng nội / Yên tĩnh'],
        },
      ];
    case 'cowork':
      return [
        {
          id: 'life-cowork-1',
          category: 'cowork',
          title: 'Bạn cùng học / làm việc im lặng',
          scenario: 'Nhắn vài dòng mục tiêu đầu giờ, rồi mỗi người tự tập trung làm việc riêng trong yên tĩnh.',
          fit_reason: 'Có cảm giác được đồng hành nhẹ nhàng để đỡ nản mà không phải trò chuyện liên tục.',
          suggested_tags: ['Hướng nội / Yên tĩnh', 'Nhịp độ chậm'],
        },
        {
          id: 'life-cowork-2',
          category: 'cowork',
          title: 'Check-in tiến độ cuối buổi nhẹ nhàng',
          scenario: 'Cuối ngày nhắn cho nhau 1–2 câu về điều đã làm xong hôm nay, không chấm điểm hay so sánh.',
          fit_reason: `Giữ nhịp tự giác một cách êm ái, hợp với người thích sự tĩnh lặng (${baseTag}).`,
          suggested_tags: ['Ưu tiên nhắn tin', 'Không gian an toàn'],
        },
      ];
    case 'hangout':
      return [
        {
          id: 'life-hangout-1',
          category: 'hangout',
          title: 'Đi dạo hoặc uống cà phê không áp lực nói nhiều',
          scenario: 'Nhắn tin làm quen chậm trước, khi thấy hợp tần số có thể hẹn một buổi cà phê yên tĩnh.',
          fit_reason: 'Không phải gồng mình khuấy động bầu không khí; cả hai đều tôn trọng những khoảng lặng tự nhiên.',
          suggested_tags: ['Nhịp độ chậm', 'Không gian an toàn'],
        },
        {
          id: 'life-hangout-2',
          category: 'hangout',
          title: 'Bạn cùng đi ăn quán nhỏ / ghé góc yên tĩnh',
          scenario: 'Tìm một người có chung nhịp sinh hoạt gần khu vực hoặc cùng gu không gian dịu nhẹ.',
          fit_reason: 'Bắt đầu từ cuộc trò chuyện bằng chữ để hiểu ranh giới thoải mái của nhau trước khi gặp.',
          suggested_tags: ['Ưu tiên nhắn tin', 'Hướng nội / Yên tĩnh'],
        },
      ];
    case 'aesthetic':
      return [
        {
          id: 'life-aesthetic-1',
          category: 'aesthetic',
          title: 'Bạn góp ý gu thẩm mỹ & lựa chọn đồ nhẹ nhàng',
          scenario: 'Trao đổi ảnh tham khảo, màu sắc, góc làm việc hoặc phối đồ một cách chân thành, không chê bai.',
          fit_reason: 'Nhận được góc nhìn tinh tế, tôn trọng cá tính riêng thay vì chạy theo xu hướng ồn ào.',
          suggested_tags: ['Ưu tiên nhắn tin', 'Không gian an toàn'],
        },
        {
          id: 'life-aesthetic-2',
          category: 'aesthetic',
          title: 'Cùng chia sẻ bảng cảm hứng & ý tưởng tối giản',
          scenario: 'Gửi nhau những bức ảnh hoặc chi tiết nhỏ bạn thấy đẹp trong ngày để lấy cảm hứng.',
          fit_reason: 'Kết nối tự nhiên qua gu thẩm mỹ chung mà không cần trò chuyện quá dài.',
          suggested_tags: ['Hướng nội / Yên tĩnh', 'Nhịp độ chậm'],
        },
      ];
    case 'roleplay':
      return [
        {
          id: 'life-roleplay-1',
          category: 'roleplay',
          title: 'Bạn diễn Role-play luyện giao tiếp an toàn',
          scenario: 'Tập mở lời, đặt ranh giới hoặc xử lý tình huống khó nói qua tin nhắn cùng người kiên nhẫn.',
          fit_reason: 'Giúp bạn thử diễn đạt suy nghĩ thật trong không gian tôn trọng và không phán xét.',
          suggested_tags: ['Không gian an toàn', 'Ưu tiên nhắn tin'],
        },
        {
          id: 'life-roleplay-2',
          category: 'roleplay',
          title: 'Đồng hành viết kịch bản & nhập vai nhẹ nhàng',
          scenario: 'Cùng xây dựng những đoạn đối thoại đời thường hoặc tưởng tượng chậm rãi theo nhịp chữ.',
          fit_reason: 'Thỏa sức sáng tạo câu chữ mà không bị áp lực phải phản hồi ngay lập tức.',
          suggested_tags: ['Nhịp độ chậm', 'Hướng nội / Yên tĩnh'],
        },
      ];
    case 'support':
      return [
        {
          id: 'life-support-1',
          category: 'support',
          title: 'Người lắng nghe cùng đi qua giai đoạn chông chênh',
          scenario: 'Trò chuyện chậm rãi để bạn được nói ra nỗi mệt mỏi mà không bị vội vã khuyên bảo.',
          fit_reason: 'Đôi khi chỉ cần một người hiểu rằng hôm nay bạn mệt là đã đủ nhẹ lòng hơn một chút.',
          suggested_tags: ['Không gian an toàn', 'Nhịp độ chậm'],
        },
        {
          id: 'life-support-2',
          category: 'support',
          title: 'Bạn đồng hành giữ nhịp thở bình yên mỗi tối',
          scenario: 'Nhắn vài dòng ngắn cuối ngày để nhắc nhau nghỉ ngơi dịu dàng, không tạo thêm kỳ vọng.',
          fit_reason: `Phù hợp với nhịp độ chậm và tôn trọng ranh giới cảm xúc (${baseTag}).`,
          suggested_tags: ['Ưu tiên nhắn tin', 'Cú đêm'],
        },
      ];
    case 'confide':
    default:
      return [
        {
          id: 'life-confide-1',
          category: category === 'general' ? 'confide' : category,
          title: 'Tâm sự nhẹ nhàng bằng chữ, không giục rep',
          scenario: 'Chia sẻ chuyện thường ngày hoặc điều còn vướng bận trong lòng với một người biết lắng nghe.',
          fit_reason: 'Hai người cùng trân trọng sự chân thành, riêng tư và nhịp trò chuyện không vội vã.',
          suggested_tags: ['Ưu tiên nhắn tin', 'Nhịp độ chậm', 'Không gian an toàn'],
        },
        {
          id: 'life-confide-2',
          category: category === 'general' ? 'cowork' : category,
          title: 'Bạn đồng hành yên tĩnh những lúc cần bớt cô đơn',
          scenario: 'Không cần chủ đề lớn lao—chỉ là vài tin nhắn hỏi thăm nhẹ nhàng giữa ngày bình thường.',
          fit_reason: `Giúp bạn có một điểm tựa dịu dàng đúng với nhịp giao tiếp của mình (${baseTag}).`,
          suggested_tags: ['Hướng nội / Yên tĩnh', 'Không gian an toàn'],
        },
      ];
  }
}

function buildSpaceSuggestions(category: IntentDomainCategory): SpaceSuggestionPayload[] {
  const suggestions: SpaceSuggestionPayload[] = [
    {
      id: 'space-small-group',
      action: 'small-group',
      title: 'Góc nhỏ cùng nhịp sống',
      subtitle:
        category === 'collab'
          ? 'Ghé phòng nhóm nhỏ sáng tạo & collab tối giản nếu bạn muốn trao đổi mở trước khi nhắn riêng.'
          : category === 'cowork'
            ? 'Ngồi học và làm việc im lặng cùng vài người bạn trong phòng nhóm nhỏ không tiếng ồn.'
            : 'Tham gia phòng nhóm nhỏ dịu nhẹ để đọc và góp vài dòng ngắn khi chưa muốn nhắn 1-1 ngay.',
      cta_label: 'Mở phòng nhóm nhỏ',
    },
    {
      id: 'space-slow-letter',
      action: 'slow-letter',
      title: 'Gửi thư chậm',
      subtitle:
        'Viết một bức thư dài hơn một chút về suy nghĩ hôm nay, gửi đi theo nhịp chậm không cần trả lời gấp.',
      cta_label: 'Viết thư chậm',
    },
  ];

  if (category === 'aesthetic' || category === 'collab') {
    suggestions.push({
      id: 'space-saved',
      action: 'saved-space',
      title: 'Lưu không gian / ảnh cảm hứng',
      subtitle: 'Ghim lại ý tưởng, ghi chú hoặc hình ảnh gu thẩm mỹ của riêng bạn để dùng khi trao đổi.',
      cta_label: 'Mở không gian đã lưu',
    });
  } else if (category === 'roleplay') {
    suggestions.push({
      id: 'space-roleplay',
      action: 'roleplay',
      title: 'Không gian luyện tập Role-play',
      subtitle: 'Thử các kịch bản mở lời hoặc đặt ranh giới trước khi bước vào cuộc trò chuyện thật.',
      cta_label: 'Vào mục Role-play',
    });
  } else {
    suggestions.push({
      id: 'space-signal',
      action: 'short-signal',
      title: 'Đăng Signal 12 giờ',
      subtitle: 'Chia sẻ một Signal 12 giờ kèm ảnh, chữ, nhạc và nhãn dán để người cùng tần số ghé qua.',
      cta_label: 'Đăng Signal 12h',
    });
  }

  return suggestions;
}

function buildSmartFallback(
  message: string,
  comfortTags: string[],
  forceMatch: boolean
): AssistantResponsePayload {
  const lower = message.toLowerCase();
  const category = detectLifeCategory(message);

  const connectionKeywords =
    /connect|talk|chat|friend|listen|share|quiet|lonely|alone|match|someone|understand|introvert|lgbt|deaf|mute|text|study|work|night|tea|music|book|collab|kết nối|trò chuyện|nói chuyện|lắng nghe|tâm sự|cô đơn|một mình|tìm bạn|bình yên|nhẹ nhàng|đọc sách|viết|chia sẻ|học|làm việc|đi dạo|cà phê|góp ý|thẩm mỹ|hợp tác|role-play|roleplay|khó khăn|mệt|buồn/i;

  const shouldInferIntent = forceMatch || connectionKeywords.test(lower) || message.trim().length > 14;
  const isCollab = category === 'collab' || category === 'cowork';

  let topic = 'Trò chuyện nhẹ nhàng bằng văn bản';
  let seeking = ['lắng nghe không phán xét', 'nhịp điệu chậm rãi'];
  let offering = ['sự đồng cảm', 'không gian an toàn'];
  let implicitNeed = 'Muốn có một cuộc trò chuyện riêng tư 1-1 không áp lực thể hiện.';
  let icebreaker = 'Hôm nay của bạn trôi qua thế nào? Bạn cứ nhắn chậm rãi nhé, không cần trả lời vội đâu.';

  if (category === 'collab') {
    topic = 'Tìm bạn đồng hành collab & sáng tạo';
    seeking = ['người hợp vibe', 'nhịp làm việc rõ ràng'];
    offering = ['ý tưởng chân thành', 'tôn trọng ranh giới'];
    implicitNeed = 'Muốn tìm người cùng hợp tác hoặc trao đổi ý tưởng nhẹ nhàng, rõ yêu cầu từ đầu.';
    icebreaker = 'Chào bạn, mình đang tìm người cùng trao đổi ý tưởng theo nhịp thoải mái. Bạn thường rảnh vào khung giờ nào?';
  } else if (category === 'cowork') {
    topic = 'Đồng hành học tập & làm việc yên tĩnh';
    seeking = ['sự hiện diện im lặng', 'cùng giữ nhịp tập trung'];
    offering = ['tôn trọng không gian riêng', 'check-in nhẹ nhàng'];
    implicitNeed = 'Cần một người bạn cùng ngồi học hoặc làm việc im lặng để bớt cảm giác một mình.';
    icebreaker = 'Chào bạn, hôm nay mình cũng cần tập trung làm chút việc. Tụi mình nhắn mục tiêu ngắn rồi cùng làm nhé?';
  } else if (category === 'hangout') {
    topic = 'Tìm bạn đi dạo, cà phê hoặc ăn uống nhẹ';
    seeking = ['nhịp gặp gỡ tự nhiên', 'không áp lực nói nhiều'];
    offering = ['sự lắng nghe thoải mái', 'tôn trọng lịch trình'];
    implicitNeed = 'Muốn làm quen chậm qua chữ trước rồi mới tính đến một buổi đi dạo hoặc cà phê nhẹ.';
    icebreaker = 'Chào bạn, cuối tuần này mình cũng thích ghé một quán yên tĩnh. Bạn hay thích kiểu không gian nào?';
  } else if (category === 'aesthetic') {
    topic = 'Chia sẻ gu thẩm mỹ & góp ý nhẹ nhàng';
    seeking = ['góc nhìn tinh tế', 'góp ý chân thành'];
    offering = ['cảm nhận thẩm mỹ riêng', 'lắng nghe cởi mở'];
    implicitNeed = 'Muốn tìm người có gu hoặc thích cái đẹp tối giản để trao đổi, góp ý đồ đạc hay ý tưởng.';
    icebreaker = 'Chào bạn, mình thấy gu của tụi mình có nét giống nhau. Khi nào rảnh mình gửi bạn xem thử chút nhé?';
  } else if (category === 'roleplay') {
    topic = 'Luyện tập giao tiếp & bạn diễn Role-play';
    seeking = ['bạn tập kiên nhẫn', 'không gian an toàn'];
    offering = ['sự tôn trọng', 'nhịp chữ chậm rãi'];
    implicitNeed = 'Muốn thực hành cách mở lời hoặc xử lý tình huống giao tiếp trong môi trường an toàn.';
    icebreaker = 'Chào bạn, mình đang muốn tập dượt vài tình huống giao tiếp nhẹ bằng chữ. Nếu bạn thấy ổn tụi mình thử nhé?';
  } else if (category === 'support') {
    topic = 'Tìm sự thấu hiểu & đồng hành qua lúc mệt mỏi';
    seeking = ['người biết lắng nghe', 'không phán xét'];
    offering = ['sự chân thành', 'tôn trọng ranh giới'];
    implicitNeed = 'Cần một người lắng nghe chậm rãi để bớt nặng lòng mà không bị vội đưa lời khuyên.';
    icebreaker = 'Chào bạn, cảm ơn vì đã ghé ngang. Hôm nay mình hơi chững lại một chút, nếu tiện tụi mình nhắn vài dòng nhẹ nhé.';
  } else if (category === 'confide') {
    topic = 'Tâm sự nhẹ nhàng & chia sẻ thường ngày';
    seeking = ['lắng nghe dịu dàng', 'nhịp rep thoải mái'];
    offering = ['sự đồng cảm', 'tôn trọng sự riêng tư'];
    implicitNeed = 'Muốn có một người bạn cùng tần số để trò chuyện nhẹ nhàng về đời sống hằng ngày.';
  }

  const reply = shouldInferIntent
    ? `Mình đã lắng nghe điều bạn vừa chia sẻ. Ở ANDRENNA bạn không cần phải vội hay cố gồng mình — mình đã ghi nhận ý định quanh chủ đề "${topic}" và chuẩn bị sẵn các gợi ý kết nối cùng những không gian phù hợp bên dưới để bạn chọn theo nhịp riêng của mình.`
    : `Mình luôn ở đây lắng nghe bạn bằng tất cả sự dịu dàng. Bạn cứ kể thêm về tâm trạng, công việc, sở thích hay kiểu kết nối đời sống bạn đang mong muốn—mình sẽ gợi ý những người và không gian phù hợp ngay bên dưới nhé.`;

  return {
    reply,
    hasIntent: shouldInferIntent,
    intent: shouldInferIntent
      ? {
          inferred_topic: topic,
          pace: 'gentle',
          category,
          is_collab: isCollab,
          seeking,
          offering,
          comfort_tags: comfortTags.length > 0 ? comfortTags : ['Ưu tiên nhắn tin', 'Không gian an toàn'],
          implicit_need: implicitNeed,
          icebreaker,
        }
      : null,
    life_suggestions: shouldInferIntent ? buildLifeSuggestionsForCategory(category, comfortTags) : [],
    space_suggestions: shouldInferIntent ? buildSpaceSuggestions(category) : [],
  };
}

async function generateAssistantReply(body: AssistantRequestBody): Promise<AssistantResponsePayload> {
  const message = (body.message || '').trim();
  const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
  const profileTags = Array.isArray(body.profile?.comfort_tags) ? body.profile!.comfort_tags : [];
  const displayName = body.profile?.display_name || 'bạn';
  const forceMatch = Boolean(body.forceMatch);

  const effectiveMessage =
    message ||
    (forceMatch
      ? 'Giúp mình tìm một kết nối 1-1 nhẹ nhàng, cùng tần số dựa trên nhãn thoải mái của mình.'
      : 'Xin chào');

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return buildSmartFallback(effectiveMessage, profileTags, forceMatch);
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const systemInstruction = `Bạn là AI Assistant của ANDRENNA — một mạng xã hội tối giản, ưu tiên giao tiếp bằng chữ dành cho người hướng nội, người nhạy cảm, cộng đồng LGBTQ+, người khiếm thính/câm và những ai cần không gian bình yên.

Nguyên tắc bắt buộc:
1. Luôn trả lời bằng tiếng Việt tự nhiên, dịu nhẹ, tôn trọng, hoàn toàn không phán xét, không sáo rỗng, dài 2–4 câu. Chỉ giữ lại thuật ngữ cần thiết như Role-play, Intent, Signals, AI Assistant, LGBTQ+.
2. Không bao giờ thúc ép gọi thoại/video nếu người dùng chưa chủ động nhắc tới.
3. Đặt hasIntent = true bất cứ khi nào người dùng nhắc đến đời sống cá nhân, tâm trạng, nhu cầu thường ngày (tâm sự, học/làm việc im lặng, đi dạo/cà phê/ăn uống, góp ý đồ/gu thẩm mỹ, role-play, collab/dự án, vượt qua giai đoạn khó khăn) hoặc khi forceMatch = true.
4. Phân loại category vào 1 trong 8 giá trị: "confide" | "cowork" | "hangout" | "aesthetic" | "roleplay" | "support" | "collab" | "general". Đặt is_collab = true nếu liên quan hợp tác, dự án, sáng tạo chung, hoặc làm việc cùng nhau.
5. Khi hasIntent = true, điền đầy đủ:
   - intent: inferred_topic (tiếng Việt ngắn gọn), pace ("gentle" | "slow" | "open"), category, is_collab, seeking (2–3 cụm tiếng Việt), offering (2–3 cụm tiếng Việt), comfort_tags (chọn 2–4 từ ["Ưu tiên nhắn tin", "Thân thiện Khiếm thính", "LGBTQ+", "Hướng nội / Yên tĩnh", "Nhịp độ chậm", "Cú đêm", "Không gian an toàn"]), implicit_need (1 câu tiếng Việt ấm áp), icebreaker (1 câu mở lời nhẹ nhàng bằng tiếng Việt).
   - life_suggestions: 2–3 thẻ gợi ý kết nối theo hoàn cảnh đời sống thực tế của người dùng, mỗi thẻ có id, category, title, scenario (mô tả bối cảnh kết nối), fit_reason (lý do vì sao hai người hợp nhau), suggested_tags.
   - space_suggestions: 2–3 thẻ không gian/hành động mở rộng phù hợp (chọn action trong ["small-group", "slow-letter", "short-signal", "saved-space", "intents", "roleplay"]), mỗi thẻ có id, action, title (ví dụ "Góc nhỏ cùng nhịp sống", "Gửi thư chậm"...), subtitle, cta_label.
Ngữ cảnh thành viên: Tên "${displayName}", nhãn thoải mái: [${profileTags.join(', ')}]. Chế độ gợi ý chủ động: ${forceMatch}.`;

  const conversationTranscript = [
    ...history.map((h) => `${h.role === 'user' ? 'Thành viên' : 'AI Assistant'}: ${h.content}`),
    `Thành viên: ${effectiveMessage}`,
  ].join('\n');

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      reply: {
        type: Type.STRING,
        description: 'Phản hồi tiếng Việt nhẹ nhàng, tự nhiên, không phán xét (2-4 câu).',
      },
      hasIntent: {
        type: Type.BOOLEAN,
        description: 'True nếu có ý định kết nối, nhu cầu đời sống hoặc forceMatch.',
      },
      intent: {
        type: Type.OBJECT,
        nullable: true,
        properties: {
          inferred_topic: { type: Type.STRING },
          pace: { type: Type.STRING },
          category: { type: Type.STRING },
          is_collab: { type: Type.BOOLEAN },
          seeking: { type: Type.ARRAY, items: { type: Type.STRING } },
          offering: { type: Type.ARRAY, items: { type: Type.STRING } },
          comfort_tags: { type: Type.ARRAY, items: { type: Type.STRING } },
          implicit_need: { type: Type.STRING },
          icebreaker: { type: Type.STRING },
        },
      },
      life_suggestions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            category: { type: Type.STRING },
            title: { type: Type.STRING },
            scenario: { type: Type.STRING },
            fit_reason: { type: Type.STRING },
            suggested_tags: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
        },
      },
      space_suggestions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            action: { type: Type.STRING },
            title: { type: Type.STRING },
            subtitle: { type: Type.STRING },
            cta_label: { type: Type.STRING },
          },
        },
      },
    },
    required: ['reply', 'hasIntent'],
  };

  const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
  const validCategories: IntentDomainCategory[] = [
    'confide',
    'cowork',
    'hangout',
    'aesthetic',
    'roleplay',
    'support',
    'collab',
    'general',
  ];
  const validActions = new Set([
    'small-group',
    'slow-letter',
    'short-signal',
    'saved-space',
    'intents',
    'roleplay',
  ]);

  for (const modelName of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: conversationTranscript,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema,
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) continue;

      const parsed = JSON.parse(rawText) as {
        reply?: string;
        hasIntent?: boolean;
        intent?: Partial<InferredIntent> | null;
        life_suggestions?: Array<Partial<LifeNeedSuggestionPayload>>;
        space_suggestions?: Array<Partial<SpaceSuggestionPayload>>;
      };

      const hasIntent = Boolean(parsed.hasIntent || forceMatch);
      const paceValue: 'gentle' | 'slow' | 'open' =
        parsed.intent?.pace === 'slow' || parsed.intent?.pace === 'open' ? parsed.intent.pace : 'gentle';
      const detectedCat = detectLifeCategory(effectiveMessage);
      const resolvedCategory: IntentDomainCategory =
        parsed.intent?.category && validCategories.includes(parsed.intent.category as IntentDomainCategory)
          ? (parsed.intent.category as IntentDomainCategory)
          : detectedCat;

      const fallbackSuggestions = buildLifeSuggestionsForCategory(resolvedCategory, profileTags);
      const lifeSuggestions: LifeNeedSuggestionPayload[] =
        hasIntent && Array.isArray(parsed.life_suggestions) && parsed.life_suggestions.length > 0
          ? parsed.life_suggestions.slice(0, 3).map((s, idx) => ({
              id: s.id || `life-${idx + 1}`,
              category:
                s.category && validCategories.includes(s.category as IntentDomainCategory)
                  ? (s.category as IntentDomainCategory)
                  : resolvedCategory,
              title: s.title || fallbackSuggestions[idx % fallbackSuggestions.length].title,
              scenario: s.scenario || fallbackSuggestions[idx % fallbackSuggestions.length].scenario,
              fit_reason: s.fit_reason || fallbackSuggestions[idx % fallbackSuggestions.length].fit_reason,
              suggested_tags:
                Array.isArray(s.suggested_tags) && s.suggested_tags.length > 0
                  ? s.suggested_tags.slice(0, 3)
                  : profileTags.length > 0
                    ? profileTags.slice(0, 3)
                    : ['Ưu tiên nhắn tin', 'Không gian an toàn'],
            }))
          : hasIntent
            ? fallbackSuggestions
            : [];

      const fallbackSpaces = buildSpaceSuggestions(resolvedCategory);
      const spaceSuggestions: SpaceSuggestionPayload[] =
        hasIntent && Array.isArray(parsed.space_suggestions) && parsed.space_suggestions.length > 0
          ? parsed.space_suggestions.slice(0, 3).map((sp, idx) => ({
              id: sp.id || `space-${idx + 1}`,
              action:
                sp.action && validActions.has(sp.action)
                  ? (sp.action as SpaceSuggestionPayload['action'])
                  : fallbackSpaces[idx % fallbackSpaces.length].action,
              title: sp.title || fallbackSpaces[idx % fallbackSpaces.length].title,
              subtitle: sp.subtitle || fallbackSpaces[idx % fallbackSpaces.length].subtitle,
              cta_label: sp.cta_label || fallbackSpaces[idx % fallbackSpaces.length].cta_label,
            }))
          : hasIntent
            ? fallbackSpaces
            : [];

      return {
        reply: parsed.reply || buildSmartFallback(effectiveMessage, profileTags, forceMatch).reply,
        hasIntent,
        intent: hasIntent
          ? {
              inferred_topic: parsed.intent?.inferred_topic || 'Kết nối 1-1 nhẹ nhàng',
              pace: paceValue,
              category: resolvedCategory,
              is_collab: Boolean(
                parsed.intent?.is_collab ??
                  (resolvedCategory === 'collab' || resolvedCategory === 'cowork')
              ),
              seeking: Array.isArray(parsed.intent?.seeking)
                ? parsed.intent!.seeking.slice(0, 4)
                : ['lắng nghe dịu dàng'],
              offering: Array.isArray(parsed.intent?.offering)
                ? parsed.intent!.offering.slice(0, 4)
                : ['sự hiện diện bình tĩnh'],
              comfort_tags:
                Array.isArray(parsed.intent?.comfort_tags) && parsed.intent!.comfort_tags.length > 0
                  ? parsed.intent!.comfort_tags.slice(0, 4)
                  : profileTags.length > 0
                    ? profileTags
                    : ['Ưu tiên nhắn tin', 'Không gian an toàn'],
              implicit_need:
                parsed.intent?.implicit_need ||
                'Tìm kiếm một cuộc trò chuyện qua chữ nhẹ nhàng, không phán xét.',
              icebreaker:
                parsed.intent?.icebreaker ||
                'Chào bạn, cảm ơn vì đã mở lòng kết nối. Hôm nay của bạn thế nào?',
            }
          : null,
        life_suggestions: lifeSuggestions,
        space_suggestions: spaceSuggestions,
      };
    } catch {
      // Try secondary model or smart fallback
    }
  }

  return buildSmartFallback(effectiveMessage, profileTags, forceMatch);
}

function buildFallbackGreetings(body: GreetingRequestBody): GreetingDraftPayload[] {
  const targetName = body.target?.displayName || 'bạn';
  const topic = body.target?.topic || 'trò chuyện nhẹ nhàng';
  const category = body.target?.category || 'general';
  const allConditions = [
    ...(body.selectedConditions || []),
    ...(body.conditionsText?.trim() ? [body.conditionsText.trim()] : []),
  ];
  const conditionSuffix =
    allConditions.length > 0
      ? ` Mình cũng ưu tiên ${allConditions.slice(0, 2).join(' và ').toLowerCase()} cho thoải mái cả hai.`
      : '';

  const isCollab = category === 'collab' || category === 'cowork';

  return [
    {
      id: 'greet-gentle',
      tone_key: 'gentle',
      tone_label: 'Nhẹ nhàng / ít nói',
      text: `Chào ${targetName}, mình thấy nhịp độ của tụi mình khá hợp nhau quanh "${topic}". Bạn không cần trả lời vội đâu, khi nào tiện nhắn một câu ngắn với mình nhé.${conditionSuffix}`,
    },
    {
      id: 'greet-direct',
      tone_key: 'direct_collab',
      tone_label: isCollab ? 'Thẳng vào ý định / collab' : 'Thẳng vào ý định',
      text: isCollab
        ? `Chào ${targetName}, mình rất hứng thú kết nối về "${topic}".${conditionSuffix ? conditionSuffix : ' Mình mong muốn tụi mình trao đổi rõ ràng bằng chữ về nhịp làm việc và vai trò ngay từ đầu.'} Bạn thấy phù hợp để cùng thử không?`
        : `Chào ${targetName}, mình đang tìm một kết nối đúng với "${topic}".${conditionSuffix} Nếu bạn cũng đang muốn chia sẻ điều tương tự, tụi mình bắt đầu trò chuyện nhé?`,
    },
    {
      id: 'greet-everyday',
      tone_key: 'everyday',
      tone_label: 'Thân thiện đời thường',
      text: `Chào ${targetName} nhé! Hôm nay của bạn ổn chứ? Mình thấy tụi mình cùng quan tâm đến "${topic}" nên ghé chào một tiếng.${conditionSuffix} Rất vui nếu được trò chuyện cùng bạn.`,
    },
  ];
}

async function generateGreetingDrafts(body: GreetingRequestBody): Promise<GreetingDraftPayload[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return buildFallbackGreetings(body);
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const targetName = body.target?.displayName || 'bạn';
  const topic = body.target?.topic || 'trò chuyện nhẹ nhàng';
  const category = body.target?.category || 'general';
  const conditions = [
    ...(body.selectedConditions || []),
    ...(body.conditionsText?.trim() ? [body.conditionsText.trim()] : []),
  ];

  const prompt = `Hãy viết 3 lời chào mở đầu bằng tiếng Việt tự nhiên, tôn trọng, hoàn toàn không sượng để người dùng "${body.userProfile?.display_name || 'Mình'}" gửi cho "${targetName}" trên mạng xã hội ANDRENNA.
Chủ đề/ý định kết nối: "${topic}" (nhóm: ${category}).
Lý do hợp nhau: "${body.target?.summaryReason || ''}".
Yêu cầu/điều kiện người dùng vừa chọn ở Bước A: ${conditions.length > 0 ? conditions.join('; ') : 'Không có điều kiện thêm'}.

Trả về JSON mảng gồm đúng 3 phần tử theo 3 sắc thái:
1. tone_key: "gentle", tone_label: "Nhẹ nhàng / ít nói"
2. tone_key: "direct_collab", tone_label: "${category === 'collab' || category === 'cowork' ? 'Thẳng vào ý định / collab' : 'Thẳng vào ý định'}"
3. tone_key: "everyday", tone_label: "Thân thiện đời thường"
Mỗi câu chào dài 2-3 câu ngắn, tự nhiên như người Việt nhắn tin thật, lồng ghép khéo léo yêu cầu từ Bước A nếu có.`;

  const schema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        tone_key: { type: Type.STRING },
        tone_label: { type: Type.STRING },
        text: { type: Type.STRING },
      },
      required: ['tone_key', 'tone_label', 'text'],
    },
  };

  for (const modelName of ['gemini-4-hydrogen', 'gemini-3.1-flash-lite']) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: schema,
        },
      });
      const raw = (response.text ?? '').trim();
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Array<{
        tone_key?: string;
        tone_label?: string;
        text?: string;
      }>;
      if (Array.isArray(parsed) && parsed.length >= 2) {
        const fallback = buildFallbackGreetings(body);
        return parsed.slice(0, 3).map((item, idx) => ({
          id: `greet-ai-${idx + 1}`,
          tone_key:
            item.tone_key === 'gentle' || item.tone_key === 'direct_collab' || item.tone_key === 'everyday'
              ? item.tone_key
              : fallback[idx]?.tone_key || 'gentle',
          tone_label: item.tone_label || fallback[idx]?.tone_label || 'Nhẹ nhàng',
          text: item.text || fallback[idx]?.text || '',
        }));
      }
    } catch {
      // fallback
    }
  }

  return buildFallbackGreetings(body);
}

function buildFallbackHomeTitle(displayName?: string, hour?: number): string {
  const name = displayName?.trim() || 'bạn';
  const h = typeof hour === 'number' ? hour : new Date().getHours();
  if (h >= 22 || h < 5) {
    return `Đêm đã lắng xuống rồi, ${name} đang mang theo suy nghĩ hay ý định nào?`;
  }
  if (h >= 5 && h < 11) {
    return `Buổi sáng dịu nhẹ nhé ${name}, hôm nay bạn muốn kết nối điều gì?`;
  }
  if (h >= 11 && h < 17) {
    return `Giữa ngày bình yên nhé ${name}, bạn đang cần một nhịp đồng hành thế nào?`;
  }
  return `Tối nay trôi qua thế nào, ${name} đang tìm kiếm một kết nối ra sao?`;
}

async function generateHomeTitle(params: {
  displayName?: string;
  comfortTags?: string[];
  hour?: number;
}): Promise<string> {
  const fallback = buildFallbackHomeTitle(params.displayName, params.hour);
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return fallback;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    const hour = typeof params.hour === 'number' ? params.hour : new Date().getHours();
    const prompt = `Viết đúng 1 câu tiêu đề mở đầu thật ngắn (8 đến 14 từ) bằng tiếng Việt tự nhiên, nhẹ nhàng, không phán xét để chào "${params.displayName || 'bạn'}" khi mở trang chủ ANDRENNA AI lúc ${hour} giờ. Nhãn thoải mái của bạn ấy: ${(params.comfortTags || []).join(', ') || 'nhắn chữ nhẹ nhàng'}. Mục đích: khơi gợi bạn ấy gõ ý định, tâm trạng hoặc nhu cầu kết nối hiện tại. Chỉ trả về đúng 1 câu văn bản thuần, không ngoặc kép, không emoji.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: prompt,
    });
    const text = (response.text ?? '').trim().replace(/^["'“”]+|["'“”]+$/g, '');
    if (text && text.length >= 12 && text.length <= 120) {
      return text;
    }
  } catch {
    // Use calm fallback title
  }
  return fallback;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/public-config', (_req, res) => {
    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
    const supabasePublishableKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      '';
    const clerkPublishableKey =
      process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ||
      process.env.VITE_CLERK_PUBLISHABLE_KEY ||
      process.env.CLERK_PUBLISHABLE_KEY ||
      '';
    res.json({
      supabaseUrl: supabaseUrl !== 'MY_SUPABASE_URL' ? supabaseUrl : '',
      supabasePublishableKey:
        supabasePublishableKey !== 'MY_SUPABASE_PUBLISHABLE_KEY' &&
        supabasePublishableKey !== 'MY_SUPABASE_ANON_KEY'
          ? supabasePublishableKey
          : '',
      clerkPublishableKey:
        clerkPublishableKey !== 'MY_CLERK_PUBLISHABLE_KEY' ? clerkPublishableKey : '',
    });
  });

  app.post('/api/assistant', async (req, res) => {
    try {
      const body = (req.body || {}) as AssistantRequestBody;
      const result = await generateAssistantReply(body);
      res.json(result);
    } catch (error) {
      console.error('Assistant endpoint error:', error);
      const body = (req.body || {}) as AssistantRequestBody;
      const fallback = buildSmartFallback(
        body.message || '',
        body.profile?.comfort_tags || [],
        Boolean(body.forceMatch)
      );
      res.json(fallback);
    }
  });

  app.post('/api/assistant/home-title', async (req, res) => {
    try {
      const body = (req.body || {}) as {
        displayName?: string;
        comfortTags?: string[];
        hour?: number;
      };
      const title = await generateHomeTitle(body);
      res.json({ title });
    } catch {
      const body = (req.body || {}) as { displayName?: string; hour?: number };
      res.json({ title: buildFallbackHomeTitle(body.displayName, body.hour) });
    }
  });

  app.post('/api/assistant/greetings', async (req, res) => {
    try {
      const body = (req.body || {}) as GreetingRequestBody;
      const drafts = await generateGreetingDrafts(body);
      res.json({ drafts });
    } catch (error) {
      console.error('Greeting drafts endpoint error:', error);
      const body = (req.body || {}) as GreetingRequestBody;
      res.json({ drafts: buildFallbackGreetings(body) });
    }
  });

  if (isProd) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    if (!process.env.DISABLE_HMR) {
      process.env.DISABLE_HMR = 'true';
    }
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Andrenna server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
