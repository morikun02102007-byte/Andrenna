import { readPublicAppConfig } from '../lib/assistantServer.ts';

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
}

export default async function handler(_req: unknown, res: ApiResponse) {
  res.status(200).json(readPublicAppConfig());
}
