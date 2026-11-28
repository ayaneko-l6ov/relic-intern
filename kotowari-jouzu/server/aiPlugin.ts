/**
 * Vite の開発サーバー（npm run dev / npm run preview）に AI 用の API を追加するプラグイン。
 *
 *   POST /api/generate  3種類の文章を作る
 *   POST /api/adjust    文章を1段階調整する
 *
 * APIキーは .env.local の GEMINI_API_KEY から読み、ブラウザには渡さない。
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Connect, Plugin } from 'vite';
import {
  AI_LIMITS,
  type AiAdjustAction,
  type AiAdjustRequest,
  type AiErrorCode,
  type AiGenerateRequest,
  type AiStyle,
} from '../src/lib/ai/contract.ts';
import { AiError, adjustWithGemini, generateWithGemini, type GeminiConfig } from './gemini.ts';

export interface AiPluginOptions {
  apiKey?: string;
  model: string;
}

const MAX_BODY_BYTES = 16 * 1024;
const STYLES: AiStyle[] = ['gentle', 'polite', 'concise'];
const ACTIONS: AiAdjustAction[] = ['softer', 'politer', 'shorter'];

const STATUS: Record<AiErrorCode, number> = {
  no_api_key: 503,
  rate_limited: 429,
  bad_request: 400,
  upstream_error: 502,
  timeout: 504,
};

function readBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new AiError('bad_request', 'リクエストが大きすぎます'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new AiError('bad_request', 'JSON を読み取れませんでした'));
      }
    });
    req.on('error', reject);
  });
}

const str = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** ブラウザから届いた値をそのまま信用せず、形と長さを整える */
function parseBase(body: unknown): AiGenerateRequest {
  const b = (body ?? {}) as Record<string, unknown>;
  const req: AiGenerateRequest = {
    purpose: str(b.purpose, AI_LIMITS.label),
    relation: str(b.relation, AI_LIMITS.label),
    register: str(b.register, AI_LIMITS.label),
    feelings: Array.isArray(b.feelings)
      ? b.feelings.map((f) => str(f, AI_LIMITS.label)).filter(Boolean).slice(0, AI_LIMITS.feelings)
      : [],
    noReason: b.noReason === true,
    freeText: str(b.freeText, AI_LIMITS.freeText),
  };
  if (!req.purpose || !req.relation || !req.register) throw new AiError('bad_request', '目的・相手・口調が指定されていません');
  return req;
}

function parseAdjust(body: unknown): AiAdjustRequest {
  const b = (body ?? {}) as Record<string, unknown>;
  const style = STYLES.find((s) => s === b.style);
  const action = ACTIONS.find((a) => a === b.action);
  const text = str(b.text, AI_LIMITS.text);
  if (!style || !action || !text) throw new AiError('bad_request', '調整する文章や指示が正しくありません');
  return { ...parseBase(body), style, action, text };
}

function sendJson(res: ServerResponse, status: number, data: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

export function aiPlugin(options: AiPluginOptions): Plugin {
  const config: GeminiConfig | undefined = options.apiKey ? { apiKey: options.apiKey, model: options.model } : undefined;

  const handler: Connect.NextHandleFunction = (req, res, next) => {
    const path = (req.url ?? '').split('?')[0];
    if (path !== '/generate' && path !== '/adjust') return next();
    if (req.method !== 'POST') return sendJson(res, 405, { error: 'bad_request' });

    void (async () => {
      try {
        if (!config) throw new AiError('no_api_key', 'GEMINI_API_KEY が設定されていません');
        const body = await readBody(req);
        const data =
          path === '/generate' ? await generateWithGemini(config, parseBase(body)) : await adjustWithGemini(config, parseAdjust(body));
        sendJson(res, 200, data);
      } catch (e) {
        const err = e instanceof AiError ? e : new AiError('upstream_error', (e as Error).message);
        if (err.code !== 'no_api_key') console.warn(`[ことわり上手] AIで作成できませんでした：${err.message}`);
        // 詳細はターミナルにだけ出し、ブラウザには種類だけ返す
        sendJson(res, STATUS[err.code], { error: err.code });
      }
    })();
  };

  const announce = () =>
    console.info(
      config
        ? `[ことわり上手] AIモード：Gemini（${config.model}）で文章を作成します`
        : '[ことわり上手] 定型文モード：.env.local に GEMINI_API_KEY を設定すると AI で文章を作成します',
    );

  return {
    name: 'kotowari-ai-api',
    configureServer(server) {
      server.middlewares.use('/api', handler);
      announce();
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api', handler);
      announce();
    },
  };
}
