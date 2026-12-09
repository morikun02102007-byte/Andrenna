import { listGroqSupportedModels } from '../../lib/communityAiServer.ts';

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
    const groqModels = await listGroqSupportedModels();
    res.status(200).json({ groqModels });
  } catch {
    res.status(200).json({ groqModels: [] });
  }
}
