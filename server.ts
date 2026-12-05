import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { runOfflineBriefEngine, runOfflineReplyReconciliation } from './src/engine/offlineEngine';
import { AnalyzeRequestSchema, ReconcileReplyRequestSchema } from './src/engine/types';
import {
  reconcileClientReplyWithGemini,
  runHybridGeminiPipeline,
} from './src/server/geminiAgent';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;

// Stateless in-memory sliding-window per-IP rate limiter
const ipRequestTimestamps = new Map<string, number[]>();

function apiRateLimiter(req: Request, res: Response, next: NextFunction): void {
  const ip =
    (typeof req.headers['x-forwarded-for'] === 'string'
      ? req.headers['x-forwarded-for'].split(',')[0].trim()
      : req.ip) || 'unknown';

  const now = Date.now();
  const timestamps = (ipRequestTimestamps.get(ip) ?? []).filter(
    (t) => now - t < RATE_LIMIT_WINDOW_MS,
  );

  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSec = Math.ceil((RATE_LIMIT_WINDOW_MS - (now - timestamps[0])) / 1000);
    res.setHeader('Retry-After', String(Math.max(1, retryAfterSec)));
    res.status(429).json({
      error: 'Rate limit exceeded. Please wait a moment before analyzing another request.',
      code: 'RATE_LIMITED',
      retryAfterSec,
    });
    return;
  }

  timestamps.push(now);
  ipRequestTimestamps.set(ip, timestamps);
  next();
}

function extractReadableErrorMessage(rawMsg: string): string {
  try {
    const parsed = JSON.parse(rawMsg) as { error?: { message?: string }; message?: string };
    if (parsed?.error?.message) return parsed.error.message;
    if (parsed?.message) return parsed.message;
  } catch {
    // Not raw JSON
  }
  return rawMsg;
}

function classifyGeminiError(err: unknown): { status: number; message: string; code: string } {
  const e = err as { status?: number; statusCode?: number; code?: string; message?: string };
  const rawMsg = e?.message || 'An unexpected error occurred during analysis.';
  const cleanMsg = extractReadableErrorMessage(rawMsg);

  if (e?.code === 'API_KEY_MISSING') {
    return { status: 503, message: cleanMsg, code: 'API_KEY_MISSING' };
  }
  if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('PERMISSION_DENIED') || e?.status === 403) {
    return {
      status: 403,
      message:
        'AI key was rejected. Check your API key in Settings > Secrets, or use Quick check (Instant) instead.',
      code: 'API_KEY_INVALID',
    };
  }
  if (rawMsg.includes('RESOURCE_EXHAUSTED') || e?.status === 429) {
    return {
      status: 429,
      message:
        'AI usage limit reached. Check billing/quota in Settings > Secrets, or run Quick check (Instant).',
      code: 'QUOTA_EXCEEDED',
    };
  }
  if (rawMsg.includes('503') || rawMsg.includes('UNAVAILABLE') || rawMsg.includes('high demand')) {
    return {
      status: 503,
      message:
        'AI service is temporarily busy. Retry in a moment, or run Quick check (Instant) right away.',
      code: 'UPSTREAM_BUSY',
    };
  }
  return {
    status: 502,
    message: `Could not complete AI check: ${cleanMsg}`,
    code: 'UPSTREAM_AI_ERROR',
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      hasGeminiKey: Boolean(
        process.env.GEMINI_API_KEY &&
          process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY' &&
          process.env.GEMINI_API_KEY.trim().length >= 8,
      ),
    });
  });

  app.post('/api/analyze', apiRateLimiter, async (req, res) => {
    const parsed = AnalyzeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid request payload.',
        code: 'VALIDATION_ERROR',
      });
      return;
    }

    const { rawRequest, domainLens, mode, piiRedacted, piiRedactionCount } = parsed.data;

    if (mode === 'offline_ml') {
      const analysis = runOfflineBriefEngine({
        rawRequest,
        domainLens,
        piiRedacted,
        piiRedactionCount,
      });
      res.json(analysis);
      return;
    }

    try {
      const analysis = await runHybridGeminiPipeline({
        rawRequest,
        domainLens,
        piiRedacted,
        piiRedactionCount,
      });
      res.json(analysis);
    } catch (err) {
      const mapped = classifyGeminiError(err);
      res.status(mapped.status).json({
        error: mapped.message,
        code: mapped.code,
        canFallbackOffline: true,
      });
    }
  });

  app.post('/api/reconcile-reply', apiRateLimiter, async (req, res) => {
    const parsed = ReconcileReplyRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid client reply payload.',
        code: 'VALIDATION_ERROR',
      });
      return;
    }

    const { originalRequest, replyText, openDimensions, mode } = parsed.data;

    if (mode === 'offline_ml') {
      const result = runOfflineReplyReconciliation(replyText, openDimensions);
      res.json(result);
      return;
    }

    try {
      const result = await reconcileClientReplyWithGemini({
        originalRequest,
        replyText,
        openDimensions,
      });
      res.json(result);
    } catch (err) {
      const mapped = classifyGeminiError(err);
      res.status(mapped.status).json({
        error: mapped.message,
        code: mapped.code,
        canFallbackOffline: true,
      });
    }
  });

  // Mount Vite middleware in development or static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BriefReady server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start BriefReady server:', err);
  process.exit(1);
});
