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

type InferredIntent = {
  inferred_topic: string;
  pace: 'gentle' | 'slow' | 'open';
  seeking: string[];
  offering: string[];
  comfort_tags: string[];
  implicit_need: string;
  icebreaker: string;
};

type AssistantResponsePayload = {
  reply: string;
  hasIntent: boolean;
  intent: InferredIntent | null;
};

function isVietnameseText(text: string): boolean {
  const vnRegex = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
  const vnWords = /\b(minh|ban|toi|muon|buon|khong|duoc|nguoi|nghe|tam su|chia se|ket noi|lang le|nhe nhang)\b/i;
  return vnRegex.test(text) || vnWords.test(text);
}

function buildSmartFallback(
  message: string,
  comfortTags: string[],
  forceMatch: boolean
): AssistantResponsePayload {
  const lower = message.toLowerCase();
  const isVi = isVietnameseText(message);

  const connectionKeywords =
    /connect|talk|chat|friend|listen|share|quiet|lonely|alone|match|someone|understand|introvert|lgbt|deaf|mute|text|study|work|night|tea|music|book|kết nối|trò chuyện|nói chuyện|lắng nghe|tâm sự|cô đơn|một mình|tìm bạn|bình yên|nhẹ nhàng|đọc sách|viết|chia sẻ/i;

  const shouldInferIntent = forceMatch || connectionKeywords.test(lower) || message.trim().length > 18;

  let topic = isVi ? 'Trò chuyện nhẹ nhàng bằng văn bản' : 'Calm text-first companionship';
  let seeking = isVi ? ['lắng nghe không phán xét', 'nhịp điệu chậm rãi'] : ['gentle listening', 'unhurried conversation'];
  let offering = isVi ? ['sự đồng cảm', 'không gian an toàn'] : ['calm presence', 'thoughtful text replies'];
  let implicitNeed = isVi
    ? 'Muốn có một cuộc trò chuyện riêng tư 1-1 không áp lực thể hiện.'
    : 'Looking for a safe, low-pressure 1-on-1 space to be heard at your own pace.';
  let icebreaker = isVi
    ? 'Hôm nay của bạn trôi qua thế nào? Bạn cứ nhắn chậm rãi nhé, không cần trả lời vội đâu.'
    : 'How has your day been feeling so far? Take all the time you need to reply.';

  if (/music|book|art|draw|write|read|nhạc|sách|vẽ|viết|phim|trà|cà phê|coffee|tea/i.test(lower)) {
    topic = isVi ? 'Chia sẻ sở thích tĩnh lặng & nghệ thuật' : 'Quiet creative interests & everyday rituals';
    seeking = isVi ? ['người cùng gu tĩnh lặng', 'chia sẻ góc nhìn'] : ['shared quiet hobbies', 'thoughtful exchange'];
    offering = isVi ? ['gợi ý sách/nhạc nhẹ', 'lắng nghe chân thành'] : ['calm recommendations', 'patient conversation'];
    icebreaker = isVi
      ? 'Gần đây có cuốn sách, bản nhạc hay thói quen nhỏ nào giúp bạn thấy dễ chịu hơn không?'
      : 'Is there a song, book, or small daily ritual that has been bringing you comfort lately?';
  } else if (/anxious|tired|overwhelm|sad|lonely|excluded|misunderstood|mệt|buồn|cô đơn|áp lực|lo âu|lạc lõng/i.test(lower)) {
    topic = isVi ? 'Tìm sự thấu hiểu & đồng hành nhẹ nhàng' : 'Gentle emotional grounding & understanding';
    seeking = isVi ? ['người biết lắng nghe', 'sự thấu cảm'] : ['patient listener', 'judgment-free presence'];
    offering = isVi ? ['sự chân thành', 'tôn trọng ranh giới'] : ['honest presence', 'respect for boundaries'];
    implicitNeed = isVi
      ? 'Cần một người bạn lắng nghe chậm rãi mà không vội đưa ra lời khuyên sáo rỗng.'
      : 'Needs someone who listens with warmth and lets silence or slow pacing feel completely okay.';
    icebreaker = isVi
      ? 'Nếu hôm nay chỉ được chọn một điều nhỏ khiến bạn nhẹ lòng hơn, đó sẽ là gì?'
      : 'If you could set down one heavy thought today, what would help make space for calm?';
  } else if (/lgbt|queer|deaf|mute|introvert|hướng nội|khiếm thính|ngôn ngữ/i.test(lower)) {
    topic = isVi ? 'Không gian an toàn & kết nối đồng điệu' : 'Safe identity-affirming text connection';
    seeking = isVi ? ['sự tôn trọng', 'giao tiếp hoàn toàn bằng chữ'] : ['affirming respect', '100% text-first clarity'];
    offering = isVi ? ['sự cởi mở', 'đồng hành tử tế'] : ['inclusive kindness', 'unhurried text chat'];
    icebreaker = isVi
      ? 'Ở đây mọi nhịp độ nhắn tin đều được tôn trọng. Hôm nay bạn muốn trò chuyện về điều gì nhất?'
      : 'There is zero rush here and text is always enough. What feels most natural to talk about today?';
  }

  const reply = isVi
    ? shouldInferIntent
      ? `Mình nghe bạn đây. Cảm ơn bạn đã chia sẻ thật nhẹ nhàng như vậy — ở Andrenna bạn không cần phải vội vàng hay cố tỏ ra hướng ngoại. Mình đã ghi nhận mong muốn kết nối quanh chủ đề "${topic}" và gợi ý vài người bạn phù hợp bên dưới để bạn cân nhắc mở một phiên trò chuyện 1-1 bất cứ lúc nào.`
      : `Mình luôn ở đây lắng nghe bạn. Bạn cứ viết ra bất cứ điều gì đang nghĩ trong lòng — dù chỉ là vài dòng ngắn hay một cảm xúc chưa thành tên. Khi nào bạn muốn tìm một người bạn đồng điệu để nhắn tin 1-1, chỉ cần nói với mình nhé.`
    : shouldInferIntent
      ? `Thank you for sharing that honestly. There is never any rush or performance needed here. I've gently mapped your intent around "${topic}" and surfaced a few kindred members below if you feel ready for a quiet 1-on-1 text chat.`
      : `I'm right here with you. Take your time—you can share whatever is on your mind, whether it's a passing thought or how your day feels. Whenever you'd like to meet someone with a gentle pace, just let me know or tap Find Kindred Matches.`;

  return {
    reply,
    hasIntent: shouldInferIntent,
    intent: shouldInferIntent
      ? {
          inferred_topic: topic,
          pace: 'gentle',
          seeking,
          offering,
          comfort_tags: comfortTags.length > 0 ? comfortTags : ['Ưu tiên nhắn tin', 'Không gian an toàn'],
          implicit_need: implicitNeed,
          icebreaker,
        }
      : null,
  };
}

async function generateAssistantReply(body: AssistantRequestBody): Promise<AssistantResponsePayload> {
  const message = (body.message || '').trim();
  const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
  const profileTags = Array.isArray(body.profile?.comfort_tags) ? body.profile!.comfort_tags : [];
  const displayName = body.profile?.display_name || 'bạn';
  const forceMatch = Boolean(body.forceMatch);

  const effectiveMessage =
    message || (forceMatch ? 'Giúp mình tìm một kết nối 1-1 nhẹ nhàng, cùng tần số dựa trên nhãn thoải mái của mình.' : 'Xin chào');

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

  const systemInstruction = `You are Andrenna, a warm, patient, judgment-free AI Companion and Intent Graph Engine for a no-newsfeed social network.
Many members are introverts, socially anxious, quiet, LGBTQ+, deaf or mute (who communicate naturally through text), or people who feel misunderstood offline.
Rules:
1. Reply in the exact language of the user's message (Vietnamese if they write in Vietnamese, English if they write in English).
2. Keep your reply gentle, validating, calm, concise (2-4 sentences), and completely free of toxic positivity or pressure.
3. Never suggest voice/video calls; honor text-first, slow-paced connection.
4. Set hasIntent=true whenever the user expresses an interest, loneliness, desire to connect/talk/listen/co-exist quietly, or if forceMatch is true.
5. When hasIntent=true, populate the intent object with:
   - inferred_topic: short human phrase summarizing what they want to connect around
   - pace: "gentle", "slow", or "open"
   - seeking: 2-3 short phrases of what kind of presence they're seeking
   - offering: 2-3 short phrases of what they naturally bring to a 1-on-1 chat
   - comfort_tags: 2-4 tags chosen from ["Ưu tiên nhắn tin", "Thân thiện Khiếm thính", "LGBTQ+", "Hướng nội / Yên tĩnh", "Nhịp độ chậm", "Cú đêm", "Không gian an toàn"]
   - implicit_need: 1 warm sentence describing the underlying emotional/connection need
   - icebreaker: 1 gentle, low-pressure first message suggestion in the user's language.
Member context: Display name "${displayName}", comfort tags: [${profileTags.join(', ')}]. Force match mode: ${forceMatch}.`;

  const conversationTranscript = [
    ...history.map((h) => `${h.role === 'user' ? 'Member' : 'Andrenna'}: ${h.content}`),
    `Member: ${effectiveMessage}`,
  ].join('\n');

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      reply: {
        type: Type.STRING,
        description: 'Warm, empathetic response in Vietnamese or English matching the member language.',
      },
      hasIntent: {
        type: Type.BOOLEAN,
        description: 'True if an intent to connect or be matched with someone is present or requested.',
      },
      intent: {
        type: Type.OBJECT,
        nullable: true,
        properties: {
          inferred_topic: { type: Type.STRING },
          pace: { type: Type.STRING },
          seeking: { type: Type.ARRAY, items: { type: Type.STRING } },
          offering: { type: Type.ARRAY, items: { type: Type.STRING } },
          comfort_tags: { type: Type.ARRAY, items: { type: Type.STRING } },
          implicit_need: { type: Type.STRING },
          icebreaker: { type: Type.STRING },
        },
      },
    },
    required: ['reply', 'hasIntent'],
  };

  const modelsToTry = ['gemini-2.5-flash', 'gemini-4-hydrogen'];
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
      };

      const hasIntent = Boolean(parsed.hasIntent || forceMatch);
      const paceValue: 'gentle' | 'slow' | 'open' =
        parsed.intent?.pace === 'slow' || parsed.intent?.pace === 'open' ? parsed.intent.pace : 'gentle';

      const isVi = isVietnameseText(effectiveMessage);
      return {
        reply:
          parsed.reply ||
          buildSmartFallback(effectiveMessage, profileTags, forceMatch).reply,
        hasIntent,
        intent: hasIntent
          ? {
              inferred_topic:
                parsed.intent?.inferred_topic ||
                (isVi ? 'Kết nối 1-1 nhẹ nhàng' : 'Calm 1-on-1 connection'),
              pace: paceValue,
              seeking: Array.isArray(parsed.intent?.seeking)
                ? parsed.intent!.seeking.slice(0, 4)
                : isVi
                  ? ['lắng nghe dịu dàng']
                  : ['gentle listening'],
              offering: Array.isArray(parsed.intent?.offering)
                ? parsed.intent!.offering.slice(0, 4)
                : isVi
                  ? ['sự hiện diện bình tĩnh']
                  : ['calm presence'],
              comfort_tags:
                Array.isArray(parsed.intent?.comfort_tags) && parsed.intent!.comfort_tags.length > 0
                  ? parsed.intent!.comfort_tags.slice(0, 4)
                  : profileTags.length > 0
                    ? profileTags
                    : ['Ưu tiên nhắn tin', 'Không gian an toàn'],
              implicit_need:
                parsed.intent?.implicit_need ||
                (isVi
                  ? 'Tìm kiếm một cuộc trò chuyện qua chữ nhẹ nhàng, không phán xét.'
                  : 'Seeking an unhurried, judgment-free text conversation.'),
              icebreaker:
                parsed.intent?.icebreaker ||
                (isVi
                  ? 'Chào bạn, cảm ơn vì đã mở lòng kết nối. Hôm nay của bạn thế nào?'
                  : 'Hi there, thank you for connecting. How has your day been feeling?'),
            }
          : null,
      };
    } catch {
      // Try secondary model or fallback cleanly
    }
  }

  return buildSmartFallback(effectiveMessage, profileTags, forceMatch);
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
