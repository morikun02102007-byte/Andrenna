import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  generateAssistantReply,
  generateGreetingDrafts,
  generateHomeTitle,
  readPublicAppConfig,
  type AssistantRequestBody,
} from './lib/assistantServer.ts';
import {
  buildFallbackGreetings,
  buildFallbackHomeTitle,
  buildSmartFallback,
  type GreetingRequestBody,
} from './src/lib/assistantFallback.ts';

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

  app.post('/api/assistant', async (req, res) => {
    try {
      const body = (req.body || {}) as AssistantRequestBody;
      const result = await generateAssistantReply(body);
      res.json(result);
    } catch (error) {
      console.error('Assistant endpoint error:', error);
      const body = (req.body || {}) as AssistantRequestBody;
      res.json(
        buildSmartFallback(
          body.message || '',
          body.profile?.comfort_tags || [],
          Boolean(body.forceMatch)
        )
      );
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
