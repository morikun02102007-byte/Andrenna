import dotenv from 'dotenv';
dotenv.config({ override: true });
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  generateAssistantReply,
  generateGreetingDrafts,
  generateHomeTitle,
  readPublicAppConfig,
  streamAssistantReply,
  type AssistantRequestBody,
} from './lib/assistantServer.ts';
import {
  generateCommunityBuilderResponse,
  type CommunityAiCreateRequest,
} from './lib/communityAiServer.ts';
import {
  getGroqConnectionStatus,
  listGroqSupportedModels,
} from './lib/groqClient.ts';
import type { GreetingRequestBody } from './src/types/andrenna.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/public-config', (_req, res) => {
    res.json(readPublicAppConfig());
  });

  app.get('/api/groq/models', async (_req, res) => {
    try {
      const [groqModels, status] = await Promise.all([
        listGroqSupportedModels(),
        getGroqConnectionStatus(),
      ]);
      res.json({ groqModels, status });
    } catch {
      res.json({
        groqModels: [],
        status: {
          configured: false,
          connected: false,
          defaultModel: 'llama-3.3-70b-versatile',
          modelCount: 0,
          message: 'Không thể kiểm tra kết nối tới Groq.com lúc này.',
        },
      });
    }
  });

  app.post('/api/assistant', async (req, res) => {
    const body = (req.body || {}) as AssistantRequestBody;

    const wantsStream =
      Boolean(body.stream) ||
      Boolean(req.headers.accept?.includes('application/x-ndjson'));

    if (wantsStream) {
      res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      try {
        for await (const event of streamAssistantReply(body)) {
          res.write(`${JSON.stringify(event)}\n`);
        }
      } catch (error) {
        console.error('Assistant stream error:', error);
        const message =
          error instanceof Error
            ? error.message
            : 'Không thể kết nối tới Groq.com lúc này. Vui lòng kiểm tra GROQ_API_KEY.';
        res.write(`${JSON.stringify({ type: 'error', error: message })}\n`);
      }
      res.end();
      return;
    }

    try {
      const result = await generateAssistantReply(body);
      res.json(result);
    } catch (error) {
      console.error('Assistant endpoint error:', error);
      const message =
        error instanceof Error
          ? error.message
          : 'Không thể kết nối tới Groq.com lúc này. Vui lòng kiểm tra GROQ_API_KEY.';
      res.status(503).json({ error: message });
    }
  });

  app.post('/api/assistant/home-title', async (req, res) => {
    try {
      const body = (req.body || {}) as {
        displayName?: string;
        comfortTags?: string[];
        hour?: number;
        groqModel?: string;
      };
      const title = await generateHomeTitle(body);
      res.json({ title });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Không thể kết nối tới Groq.com lúc này.';
      res.status(503).json({ error: message });
    }
  });

  app.post('/api/assistant/greetings', async (req, res) => {
    try {
      const body = (req.body || {}) as GreetingRequestBody;
      const drafts = await generateGreetingDrafts(body);
      res.json({ drafts });
    } catch (error) {
      console.error('Greeting drafts endpoint error:', error);
      const message =
        error instanceof Error
          ? error.message
          : 'Không thể kết nối tới Groq.com để tạo lời chào gợi ý. Vui lòng kiểm tra GROQ_API_KEY.';
      res.status(503).json({ error: message });
    }
  });

  app.get('/api/community/models', async (_req, res) => {
    try {
      const [groqModels, status] = await Promise.all([
        listGroqSupportedModels(),
        getGroqConnectionStatus(),
      ]);
      res.json({ groqModels, status });
    } catch {
      res.json({ groqModels: [] });
    }
  });

  app.post('/api/community/ai-create', async (req, res) => {
    try {
      const body = (req.body || {}) as CommunityAiCreateRequest;
      const result = await generateCommunityBuilderResponse(body);
      res.json(result);
    } catch (error) {
      console.error('Community AI create endpoint error:', error);
      const message =
        error instanceof Error
          ? error.message
          : 'Không thể kết nối tới Groq.com để tạo cộng đồng.';
      res.status(503).json({ error: message });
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
