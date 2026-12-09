import type {
  DifyIntentSection,
  GreetingDraft,
  IntentDomainCategory,
  LifeNeedSuggestion,
  SpaceSuggestion,
} from '../types/andrenna.ts';

export interface InferredIntentPayload {
  inferred_topic: string;
  pace: 'gentle' | 'slow' | 'open';
  category: IntentDomainCategory;
  is_collab: boolean;
  seeking: string[];
  offering: string[];
  comfort_tags: string[];
  implicit_need: string;
  icebreaker: string;
}

export interface AssistantResponsePayload {
  reply: string;
  thinking?: string | null;
  follow_ups: string[];
  model_used?: string;
  conversation_id?: string | null;
  error_notice?: string | null;
  hasIntent: boolean;
  intent: InferredIntentPayload | null;
  life_suggestions: LifeNeedSuggestion[];
  space_suggestions: SpaceSuggestion[];
  dify_sections?: DifyIntentSection[];
}

export interface GreetingRequestBody {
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
  user?: string;
  language?: string;
}

export function detectLifeCategory(text: string): IntentDomainCategory {
  const lower = text.toLowerCase();
  if (
    /collab|hợp tác|dự án|project|cùng làm|cùng xây|thiết kế chung|viết chung|partner|sáng tác chung|startup|ý tưởng/i.test(
      lower
    )
  ) {
    return 'collab';
  }
  if (
    /cùng học|học cùng|tự học|học bài|làm việc|làm chung|deadline|im lặng|yên tĩnh|co-work|cowork|ngồi học|tập trung|ôn thi|đọc sách cùng/i.test(
      lower
    )
  ) {
    return 'cowork';
  }
  if (
    /đi dạo|cà phê|cafe|trà sữa|ăn uống|đi ăn|dạo phố|cuối tuần|ra ngoài|xem phim|triển lãm/i.test(
      lower
    )
  ) {
    return 'hangout';
  }
  if (
    /góp ý|phối đồ|gu thẩm mỹ|outfit|decor|phòng|ảnh|màu sắc|thẩm mỹ|phong cách|chọn đồ/i.test(
      lower
    )
  ) {
    return 'aesthetic';
  }
  if (
    /role-play|roleplay|nhập vai|tập nói|luyện giao tiếp|từ chối|tập mở lời|kịch bản/i.test(
      lower
    )
  ) {
    return 'roleplay';
  }
  if (
    /khó khăn|mệt mỏi|áp lực|buồn|chông chênh|khủng hoảng|vượt qua|tổn thương|lo âu|mất ngủ|stress/i.test(
      lower
    )
  ) {
    return 'support';
  }
  if (/tâm sự|lắng nghe|chia sẻ|cô đơn|nói chuyện|kể|nhẹ lòng|nhắn tin/i.test(lower)) {
    return 'confide';
  }
  return 'general';
}

export function buildLifeSuggestionsForCategory(
  category: IntentDomainCategory,
  userTags: string[]
): LifeNeedSuggestion[] {
  const baseTag = userTags[0] || 'Ưu tiên nhắn tin';
  switch (category) {
    case 'collab':
      return [
        {
          id: 'life-collab-1',
          category: 'collab',
          title: 'Bạn đồng hành collab nhịp chậm & rõ ràng',
          scenario:
            'Cùng ghép ý tưởng sáng tạo hoặc làm dự án nhỏ qua tin nhắn, không họp voice áp lực.',
          fit_reason: `Phù hợp khi bạn cần người trao đổi thẳng thắn, tôn trọng nhịp độ riêng và giữ được sự tối giản (${baseTag}).`,
          suggested_tags: ['Ưu tiên nhắn tin', 'Nhịp độ chậm', 'Không gian an toàn'],
        },
        {
          id: 'life-collab-2',
          category: 'collab',
          title: 'Đối tác góp sức theo vai trò bổ trợ',
          scenario:
            'Tìm người có kỹ năng hoặc góc nhìn khác để bổ sung cho phần bạn đang thiếu trong dự án.',
          fit_reason:
            'Giúp hai bạn chia việc nhẹ nhàng mà vẫn thống nhất phong cách và ranh giới ngay từ đầu.',
          suggested_tags: ['Ưu tiên nhắn tin', 'Hướng nội / Yên tĩnh'],
        },
      ];
    case 'cowork':
      return [
        {
          id: 'life-cowork-1',
          category: 'cowork',
          title: 'Bạn cùng học / làm việc im lặng',
          scenario:
            'Nhắn vài dòng mục tiêu đầu giờ, rồi mỗi người tự tập trung làm việc riêng trong yên tĩnh.',
          fit_reason:
            'Có cảm giác được đồng hành nhẹ nhàng để đỡ nản mà không phải trò chuyện liên tục.',
          suggested_tags: ['Hướng nội / Yên tĩnh', 'Nhịp độ chậm'],
        },
        {
          id: 'life-cowork-2',
          category: 'cowork',
          title: 'Check-in tiến độ cuối buổi nhẹ nhàng',
          scenario:
            'Cuối ngày nhắn cho nhau 1–2 câu về điều đã làm xong hôm nay, không chấm điểm hay so sánh.',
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
          scenario:
            'Nhắn tin làm quen chậm trước, khi thấy hợp tần số có thể hẹn một buổi cà phê yên tĩnh.',
          fit_reason:
            'Không phải gồng mình khuấy động bầu không khí; cả hai đều tôn trọng những khoảng lặng tự nhiên.',
          suggested_tags: ['Nhịp độ chậm', 'Không gian an toàn'],
        },
        {
          id: 'life-hangout-2',
          category: 'hangout',
          title: 'Bạn cùng đi ăn quán nhỏ / ghé góc yên tĩnh',
          scenario:
            'Tìm một người có chung nhịp sinh hoạt gần khu vực hoặc cùng gu không gian dịu nhẹ.',
          fit_reason:
            'Bắt đầu từ cuộc trò chuyện bằng chữ để hiểu ranh giới thoải mái của nhau trước khi gặp.',
          suggested_tags: ['Ưu tiên nhắn tin', 'Hướng nội / Yên tĩnh'],
        },
      ];
    case 'aesthetic':
      return [
        {
          id: 'life-aesthetic-1',
          category: 'aesthetic',
          title: 'Bạn góp ý gu thẩm mỹ & lựa chọn đồ nhẹ nhàng',
          scenario:
            'Trao đổi ảnh tham khảo, màu sắc, góc làm việc hoặc phối đồ một cách chân thành, không chê bai.',
          fit_reason:
            'Nhận được góc nhìn tinh tế, tôn trọng cá tính riêng thay vì chạy theo xu hướng ồn ào.',
          suggested_tags: ['Ưu tiên nhắn tin', 'Không gian an toàn'],
        },
        {
          id: 'life-aesthetic-2',
          category: 'aesthetic',
          title: 'Cùng chia sẻ bảng cảm hứng & ý tưởng tối giản',
          scenario:
            'Gửi nhau những bức ảnh hoặc chi tiết nhỏ bạn thấy đẹp trong ngày để lấy cảm hứng.',
          fit_reason:
            'Kết nối tự nhiên qua gu thẩm mỹ chung mà không cần trò chuyện quá dài.',
          suggested_tags: ['Hướng nội / Yên tĩnh', 'Nhịp độ chậm'],
        },
      ];
    case 'roleplay':
      return [
        {
          id: 'life-roleplay-1',
          category: 'roleplay',
          title: 'Bạn diễn Role-play luyện giao tiếp an toàn',
          scenario:
            'Tập mở lời, đặt ranh giới hoặc xử lý tình huống khó nói qua tin nhắn cùng người kiên nhẫn.',
          fit_reason:
            'Giúp bạn thử diễn đạt suy nghĩ thật trong không gian tôn trọng và không phán xét.',
          suggested_tags: ['Không gian an toàn', 'Ưu tiên nhắn tin'],
        },
        {
          id: 'life-roleplay-2',
          category: 'roleplay',
          title: 'Đồng hành viết kịch bản & nhập vai nhẹ nhàng',
          scenario:
            'Cùng xây dựng những đoạn đối thoại đời thường hoặc tưởng tượng chậm rãi theo nhịp chữ.',
          fit_reason:
            'Thỏa sức sáng tạo câu chữ mà không bị áp lực phải phản hồi ngay lập tức.',
          suggested_tags: ['Nhịp độ chậm', 'Hướng nội / Yên tĩnh'],
        },
      ];
    case 'support':
      return [
        {
          id: 'life-support-1',
          category: 'support',
          title: 'Người lắng nghe cùng đi qua giai đoạn chông chênh',
          scenario:
            'Trò chuyện chậm rãi để bạn được nói ra nỗi mệt mỏi mà không bị vội vã khuyên bảo.',
          fit_reason:
            'Đôi khi chỉ cần một người hiểu rằng hôm nay bạn mệt là đã đủ nhẹ lòng hơn một chút.',
          suggested_tags: ['Không gian an toàn', 'Nhịp độ chậm'],
        },
        {
          id: 'life-support-2',
          category: 'support',
          title: 'Bạn đồng hành giữ nhịp thở bình yên mỗi tối',
          scenario:
            'Nhắn vài dòng ngắn cuối ngày để nhắc nhau nghỉ ngơi dịu dàng, không tạo thêm kỳ vọng.',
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
          scenario:
            'Chia sẻ chuyện thường ngày hoặc điều còn vướng bận trong lòng với một người biết lắng nghe.',
          fit_reason:
            'Hai người cùng trân trọng sự chân thành, riêng tư và nhịp trò chuyện không vội vã.',
          suggested_tags: ['Ưu tiên nhắn tin', 'Nhịp độ chậm', 'Không gian an toàn'],
        },
        {
          id: 'life-confide-2',
          category: category === 'general' ? 'cowork' : category,
          title: 'Bạn đồng hành yên tĩnh những lúc cần bớt cô đơn',
          scenario:
            'Không cần chủ đề lớn lao—chỉ là vài tin nhắn hỏi thăm nhẹ nhàng giữa ngày bình thường.',
          fit_reason: `Giúp bạn có một điểm tựa dịu dàng đúng với nhịp giao tiếp của mình (${baseTag}).`,
          suggested_tags: ['Hướng nội / Yên tĩnh', 'Không gian an toàn'],
        },
      ];
  }
}

export function buildSpaceSuggestions(category: IntentDomainCategory): SpaceSuggestion[] {
  const suggestions: SpaceSuggestion[] = [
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
      subtitle:
        'Ghim lại ý tưởng, ghi chú hoặc hình ảnh gu thẩm mỹ của riêng bạn để dùng khi trao đổi.',
      cta_label: 'Mở không gian đã lưu',
    });
  } else if (category === 'roleplay') {
    suggestions.push({
      id: 'space-roleplay',
      action: 'roleplay',
      title: 'Không gian luyện tập Role-play',
      subtitle:
        'Thử các kịch bản mở lời hoặc đặt ranh giới trước khi bước vào cuộc trò chuyện thật.',
      cta_label: 'Vào mục Role-play',
    });
  } else {
    suggestions.push({
      id: 'space-signal',
      action: 'short-signal',
      title: 'Đăng Signal 12 giờ',
      subtitle:
        'Chia sẻ một Signal 12 giờ kèm ảnh, chữ, nhạc và nhãn dán để người cùng tần số ghé qua.',
      cta_label: 'Đăng Signal 12h',
    });
  }

  return suggestions;
}

export function buildSmartFollowUps(
  category: IntentDomainCategory,
  topic?: string | null,
  isCollab?: boolean
): string[] {
  switch (category) {
    case 'collab':
      return [
        'Mình muốn giữ nhịp làm việc chậm, ưu tiên nhắn chữ',
        'Giúp mình liệt kê tiêu chí tìm cộng sự phù hợp',
        'Gợi ý giúp mình lời chào mở đầu rõ ràng để collab',
      ];
    case 'cowork':
      return [
        'Mình thích cùng học im lặng, chỉ check-in ngắn cuối buổi',
        'Tìm giúp mình phòng nhóm nhỏ để ngồi tập trung',
        'Mình thường rảnh vào buổi tối muộn',
      ];
    case 'hangout':
      return [
        'Mình muốn nhắn tin làm quen chậm trước khi gặp',
        'Ưu tiên quán yên tĩnh, không ồn ào',
        'Gợi ý giúp mình câu mở lời đi cà phê nhẹ nhàng',
      ];
    case 'aesthetic':
      return [
        'Mình thích phong cách tối giản và góp ý chân thành',
        'Cho mình mở phòng nhóm nhỏ để trao đổi gu thẩm mỹ',
        'Tìm người có cùng gu nhìn tinh tế giúp mình nhé',
      ];
    case 'roleplay':
      return [
        'Cho mình thử tập một tình huống mở lời nhẹ nhàng',
        'Mình muốn luyện cách từ chối khéo mà không áy náy',
        'Tìm bạn diễn Role-play kiên nhẫn, nhịp chậm',
      ];
    case 'support':
      return [
        'Lúc này mình chỉ muốn có người lắng nghe, chưa cần lời khuyên',
        'Mình muốn viết một lá thư chậm để giải tỏa bớt',
        'Tìm giúp mình một không gian thật an toàn, không phán xét',
      ];
    case 'confide':
      return [
        'Mình muốn tâm sự chậm qua vài dòng tin nhắn',
        'Gợi ý giúp mình người cũng thích nhắn chữ nhẹ nhàng',
        'Hoặc cho mình ghé góc nhỏ cùng nhịp sống trước nhé',
      ];
    default:
      if (isCollab) {
        return [
          'Mình ưu tiên nhắn chữ và rõ ranh giới ngay từ đầu',
          'Tìm giúp mình cộng sự hợp nhịp độ chậm',
          'Gợi ý lời chào mở đầu giúp mình nhé',
        ];
      }
      return [
        topic
          ? `Tìm giúp mình người cùng ý định quanh "${topic}"`
          : 'Tìm giúp mình người có cùng nhịp sống lúc này',
        'Mình ưu tiên nhắn tin chậm, không gọi thoại',
        'Gợi ý cho mình một không gian nhỏ bình yên để ghé qua',
      ];
  }
}

export function buildSmartFallback(
  message: string,
  comfortTags: string[],
  forceMatch: boolean,
  options?: {
    reasoningEnabled?: boolean;
    modelId?: string;
  }
): AssistantResponsePayload {
  const lower = message.toLowerCase();
  const category = detectLifeCategory(message);

  const connectionKeywords =
    /connect|talk|chat|friend|listen|share|quiet|lonely|alone|match|someone|understand|introvert|lgbt|deaf|mute|text|study|work|night|tea|music|book|collab|kết nối|trò chuyện|nói chuyện|lắng nghe|tâm sự|cô đơn|một mình|tìm bạn|bình yên|nhẹ nhàng|đọc sách|viết|chia sẻ|học|làm việc|đi dạo|cà phê|góp ý|thẩm mỹ|hợp tác|role-play|roleplay|khó khăn|mệt|buồn|ý định/i;

  const shouldInferIntent =
    forceMatch || connectionKeywords.test(lower) || message.trim().length > 10;
  const isCollab = category === 'collab' || category === 'cowork';

  let topic = 'Trò chuyện nhẹ nhàng bằng văn bản';
  let seeking = ['lắng nghe không phán xét', 'nhịp điệu chậm rãi'];
  let offering = ['sự đồng cảm', 'không gian an toàn'];
  let implicitNeed = 'Muốn có một cuộc trò chuyện riêng tư 1-1 không áp lực thể hiện.';
  let icebreaker =
    'Hôm nay của bạn trôi qua thế nào? Bạn cứ nhắn chậm rãi nhé, không cần trả lời vội đâu.';

  if (category === 'collab') {
    topic = 'Tìm bạn đồng hành collab & sáng tạo';
    seeking = ['người hợp vibe', 'nhịp làm việc rõ ràng'];
    offering = ['ý tưởng chân thành', 'tôn trọng ranh giới'];
    implicitNeed =
      'Muốn tìm người cùng hợp tác hoặc trao đổi ý tưởng nhẹ nhàng, rõ yêu cầu từ đầu.';
    icebreaker =
      'Chào bạn, mình đang tìm người cùng trao đổi ý tưởng theo nhịp thoải mái. Bạn thường rảnh vào khung giờ nào?';
  } else if (category === 'cowork') {
    topic = 'Đồng hành học tập & làm việc yên tĩnh';
    seeking = ['sự hiện diện im lặng', 'cùng giữ nhịp tập trung'];
    offering = ['tôn trọng không gian riêng', 'check-in nhẹ nhàng'];
    implicitNeed =
      'Cần một người bạn cùng ngồi học hoặc làm việc im lặng để bớt cảm giác một mình.';
    icebreaker =
      'Chào bạn, hôm nay mình cũng cần tập trung làm chút việc. Tụi mình nhắn mục tiêu ngắn rồi cùng làm nhé?';
  } else if (category === 'hangout') {
    topic = 'Tìm bạn đi dạo, cà phê hoặc ăn uống nhẹ';
    seeking = ['nhịp gặp gỡ tự nhiên', 'không áp lực nói nhiều'];
    offering = ['sự lắng nghe thoải mái', 'tôn trọng lịch trình'];
    implicitNeed =
      'Muốn làm quen chậm qua chữ trước rồi mới tính đến một buổi đi dạo hoặc cà phê nhẹ.';
    icebreaker =
      'Chào bạn, cuối tuần này mình cũng thích ghé một quán yên tĩnh. Bạn hay thích kiểu không gian nào?';
  } else if (category === 'aesthetic') {
    topic = 'Chia sẻ gu thẩm mỹ & góp ý nhẹ nhàng';
    seeking = ['góc nhìn tinh tế', 'góp ý chân thành'];
    offering = ['cảm nhận thẩm mỹ riêng', 'lắng nghe cởi mở'];
    implicitNeed =
      'Muốn tìm người có gu hoặc thích cái đẹp tối giản để trao đổi, góp ý đồ đạc hay ý tưởng.';
    icebreaker =
      'Chào bạn, mình thấy gu của tụi mình có nét giống nhau. Khi nào rảnh mình gửi bạn xem thử chút nhé?';
  } else if (category === 'roleplay') {
    topic = 'Luyện tập giao tiếp & bạn diễn Role-play';
    seeking = ['bạn tập kiên nhẫn', 'không gian an toàn'];
    offering = ['sự tôn trọng', 'nhịp chữ chậm rãi'];
    implicitNeed =
      'Muốn thực hành cách mở lời hoặc xử lý tình huống giao tiếp trong môi trường an toàn.';
    icebreaker =
      'Chào bạn, mình đang muốn tập dượt vài tình huống giao tiếp nhẹ bằng chữ. Nếu bạn thấy ổn tụi mình thử nhé?';
  } else if (category === 'support') {
    topic = 'Tìm sự thấu hiểu & đồng hành qua lúc mệt mỏi';
    seeking = ['người biết lắng nghe', 'không phán xét'];
    offering = ['sự chân thành', 'tôn trọng ranh giới'];
    implicitNeed =
      'Cần một người lắng nghe chậm rãi để bớt nặng lòng mà không bị vội đưa lời khuyên.';
    icebreaker =
      'Chào bạn, cảm ơn vì đã ghé ngang. Hôm nay mình hơi chững lại một chút, nếu tiện tụi mình nhắn vài dòng nhẹ nhé.';
  } else if (category === 'confide') {
    topic = 'Tâm sự nhẹ nhàng & chia sẻ thường ngày';
    seeking = ['lắng nghe dịu dàng', 'nhịp rep thoải mái'];
    offering = ['sự đồng cảm', 'tôn trọng sự riêng tư'];
    implicitNeed =
      'Muốn có một người bạn cùng tần số để trò chuyện nhẹ nhàng về đời sống hằng ngày.';
  }

  let contextualReply = '';
  switch (category) {
    case 'collab':
      contextualReply =
        'Mình nhận thấy bạn đang muốn tìm người cùng cộng tác hoặc trao đổi ý tưởng rõ ràng, tôn trọng nhịp làm việc. Mình đã chuẩn bị sẵn các bạn đồng hành và không gian phù hợp bên dưới để bạn mở lời nhẹ nhàng nhé.';
      break;
    case 'cowork':
      contextualReply =
        'Cảm giác có một người bạn cùng ngồi học hoặc làm việc trong yên tĩnh luôn tiếp thêm nhiều động lực mà không gây áp lực. Mình đã gợi ý những người có chung nhịp tập trung và phòng nhóm nhỏ bên dưới cho bạn.';
      break;
    case 'hangout':
      contextualReply =
        'Những buổi dạo phố hay ngồi cà phê chậm sẽ thoải mái nhất khi cả hai đều tôn trọng sự tĩnh lặng tự nhiên. Mình đã tìm những người bạn có cùng nhịp sống nhẹ nhàng bên dưới nhé.';
      break;
    case 'aesthetic':
      contextualReply =
        'Tìm được người cùng gu thẩm mỹ và biết góp ý chân thành sẽ giúp bạn có thêm nhiều cảm hứng mới. Mình đã chuẩn bị các gợi ý kết nối tinh tế và không gian lưu trữ bên dưới cho bạn.';
      break;
    case 'roleplay':
      contextualReply =
        'Luyện tập mở lời hoặc đặt ranh giới qua chữ trong một không gian an toàn sẽ giúp bạn tự tin hơn rất nhiều. Mình đã gợi ý bạn diễn kiên nhẫn và không gian luyện tập bên dưới nhé.';
      break;
    case 'support':
      contextualReply =
        'Những lúc thấy mệt mỏi hay chông chênh, bạn chỉ cần được lắng nghe chậm rãi mà không bị phán xét. Mình luôn ở đây, và đã chuẩn bị các góc kết nối dịu dàng bên dưới để đồng hành cùng bạn.';
      break;
    case 'confide':
      contextualReply =
        'Mình lắng nghe bạn. Những câu chuyện đời thường hay suy nghĩ sâu kín khi được nhắn ra bằng chữ một cách chậm rãi sẽ giúp lòng nhẹ đi rất nhiều. Các gợi ý kết nối 1-1 đã sẵn sàng bên dưới để bạn chọn.';
      break;
    default:
      contextualReply = shouldInferIntent
        ? `Mình đã lắng nghe điều bạn vừa chia sẻ. Ở ANDRENNA bạn không cần phải vội hay cố gồng mình — mình đã ghi nhận ý định quanh "${topic}" và chuẩn bị sẵn các gợi ý kết nối cùng những không gian phù hợp bên dưới.`
        : 'Mình luôn ở đây lắng nghe bạn bằng tất cả sự dịu dàng. Bạn cứ chia sẻ thêm về tâm trạng, sở thích hay kiểu kết nối bạn mong muốn—mình sẽ gợi ý ngay nhé.';
      break;
  }

  const needsReasoning =
    Boolean(options?.reasoningEnabled) ||
    options?.modelId === 'deep_reasoning';

  const thinkingText = needsReasoning
    ? `Thành viên đang bày tỏ nhu cầu thuộc nhóm "${category}" (${topic}) với mong muốn giao tiếp bằng chữ an toàn, không áp lực. Định hướng phù hợp: phản hồi tự nhiên, giữ khoảng lặng tôn trọng, đồng thời chuẩn bị các Card Section phù hợp và 3 gợi ý tiếp nối để bạn ấy chạm nhanh nếu ngại gõ dài.`
    : null;

  return {
    reply: contextualReply,
    thinking: thinkingText,
    follow_ups: buildSmartFollowUps(category, topic, isCollab),
    model_used: options?.modelId || 'companion',
    hasIntent: shouldInferIntent,
    intent: shouldInferIntent
      ? {
          inferred_topic: topic,
          pace: 'gentle',
          category,
          is_collab: isCollab,
          seeking,
          offering,
          comfort_tags:
            comfortTags.length > 0
              ? comfortTags
              : ['Ưu tiên nhắn tin', 'Không gian an toàn'],
          implicit_need: implicitNeed,
          icebreaker,
        }
      : null,
    life_suggestions: shouldInferIntent
      ? buildLifeSuggestionsForCategory(category, comfortTags)
      : [],
    space_suggestions: shouldInferIntent ? buildSpaceSuggestions(category) : [],
  };
}

export function buildFallbackGreetings(body: GreetingRequestBody): GreetingDraft[] {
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

export function buildFallbackHomeTitle(
  displayName?: string,
  hour?: number,
  language?: string
): string {
  const name = displayName?.trim() || 'bạn';
  const h = typeof hour === 'number' ? hour : new Date().getHours();
  const lang = (language || 'vi').toLowerCase();

  if (lang === 'en') {
    const enName = displayName?.trim() || 'friend';
    if (h >= 22 || h < 5) return `The night is quiet now, ${enName} — what thought or intent is on your mind?`;
    if (h >= 5 && h < 11) return `Good gentle morning, ${enName} — what kind of connection feels right today?`;
    if (h >= 11 && h < 17) return `A calm afternoon, ${enName} — what pace of company are you looking for?`;
    return `How is your evening flowing, ${enName}? What connection are you hoping to find?`;
  }
  if (lang === 'es') {
    const esName = displayName?.trim() || 'amigo';
    return `¿Cómo fluye tu día, ${esName}? ¿Qué intención o conexión buscas hoy?`;
  }
  if (lang === 'cn') {
    const cnName = displayName?.trim() || '朋友';
    return `${cnName}，此刻心情如何？你今天想寻找怎样的交流与连接？`;
  }
  if (lang === 'jp') {
    const jpName = displayName?.trim() || 'あなた';
    return `${jpName}さん、今はどんな気持ちですか？今日はどんなつながりを探していますか？`;
  }
  if (lang === 'kr') {
    const krName = displayName?.trim() || '친구';
    return `${krName}님, 지금 어떤 마음이나 의도를 가지고 계신가요?`;
  }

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
