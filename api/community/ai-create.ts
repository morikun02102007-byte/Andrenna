import {
  generateCommunityBuilderResponse,
  type CommunityAiCreateRequest,
} from '../../lib/communityAiServer.ts';

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method && req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const body = (
      typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}
    ) as CommunityAiCreateRequest;
    const result = await generateCommunityBuilderResponse(body);
    res.status(200).json(result);
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Không thể khởi tạo phản hồi từ AI lúc này.';
    res.status(503).json({ error: message });
  }
}
