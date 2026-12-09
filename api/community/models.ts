import {
  getGroqConnectionStatus,
  listGroqSupportedModels,
} from '../../lib/groqClient.ts';

interface ApiRequest {
  method?: string;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method && req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const [groqModels, status] = await Promise.all([
      listGroqSupportedModels(),
      getGroqConnectionStatus(),
    ]);
    res.status(200).json({ groqModels, status });
  } catch {
    res.status(200).json({
      groqModels: [],
      status: {
        configured: false,
        connected: false,
        defaultModel: 'llama-3.3-70b-versatile',
        modelCount: 0,
        message: 'Không thể kiểm tra danh sách model trên Groq.com lúc này.',
      },
    });
  }
}
