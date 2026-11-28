/**
 * AI（開発サーバー経由の Gemini API）で文章を作る生成処理。
 * AIが使えないときは、渡された定型文の生成処理に自動で切り替える。
 */
import { feelingLabel, purposeLabel, relationLabel } from '../../data/options';
import type { AdjustAction, MessageInput, StyleId, Suggestion } from '../../types';
import type {
  AiAdjustRequest,
  AiAdjustResponse,
  AiErrorCode,
  AiErrorResponse,
  AiGenerateResponse,
  AiRequestBase,
} from '../ai/contract';
import type { MessageGenerator } from './index';
import { adjustTone, baseTone, RELATION_REGISTER } from './tone';

const STYLES: StyleId[] = ['gentle', 'polite', 'concise'];
const REGISTER_LABEL = ['くだけた口調', 'です・ます', 'ビジネス敬語'] as const;
const TIMEOUT_MS = 25_000;

class AiRequestError extends Error {
  readonly code: AiErrorCode;
  constructor(code: AiErrorCode) {
    super(code);
    this.code = code;
  }
}

/** 定型文に切り替えたときに画面に出すお知らせ */
function fallbackNotice(error: unknown, what: '作成' | '調整'): string {
  const code = error instanceof AiRequestError ? error.code : 'upstream_error';
  switch (code) {
    case 'no_api_key':
      return `AIのAPIキーが設定されていないため、定型文で${what}しました。`;
    case 'rate_limited':
      return `AIの無料枠の利用回数の上限に達したため、定型文で${what}しました。少し時間をおくとAIに戻ります。`;
    case 'timeout':
      return `AIの応答に時間がかかったため、定型文で${what}しました。`;
    default:
      return `AIに接続できなかったため、定型文で${what}しました。`;
  }
}

function toRequest(input: MessageInput): AiRequestBase {
  return {
    purpose: purposeLabel(input.purpose),
    relation: relationLabel(input.relation),
    register: REGISTER_LABEL[RELATION_REGISTER[input.relation]],
    feelings: input.feelings.filter((f) => f !== 'd_noreason').map(feelingLabel),
    noReason: input.feelings.includes('d_noreason'),
    freeText: input.freeText,
  };
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as AiErrorResponse | null;
      throw new AiRequestError(data?.error ?? 'upstream_error');
    }
    return (await res.json()) as T;
  } catch (e) {
    if (e instanceof AiRequestError) throw e;
    throw new AiRequestError(controller.signal.aborted ? 'timeout' : 'upstream_error');
  } finally {
    clearTimeout(timer);
  }
}

const hasPlaceholder = (text: string) => /（[^）]+）/.test(text);

export function createAiGenerator(fallback: MessageGenerator): MessageGenerator {
  return {
    async generate(input) {
      try {
        const data = await postJson<AiGenerateResponse>('/api/generate', toRequest(input));
        return {
          suggestions: STYLES.map(
            (style): Suggestion => ({
              style,
              text: data[style],
              // 定型文に切り替えて調整するときに使えるよう、トーンも持たせておく
              tone: baseTone(style, input.relation, input.feelings),
              hasPlaceholder: hasPlaceholder(data[style]),
              source: 'ai',
            }),
          ),
          detected: data.detected,
          source: 'ai',
        };
      } catch (e) {
        const result = await fallback.generate(input);
        return { ...result, notice: fallbackNotice(e, '作成') };
      }
    },

    async adjust(input, current, action: AdjustAction, text) {
      if (current.source !== 'ai') return fallback.adjust(input, current, action, text);
      try {
        const req: AiAdjustRequest = { ...toRequest(input), style: current.style, action, text };
        const data = await postJson<AiAdjustResponse>('/api/adjust', req);
        return {
          ...current,
          text: data.text,
          tone: adjustTone(current.tone, action) ?? current.tone,
          hasPlaceholder: hasPlaceholder(data.text),
          notice: undefined,
        };
      } catch (e) {
        // AIが使えなければ、定型文で同じ調整をする
        const next = await fallback.adjust(input, { ...current, source: 'template' }, action, text);
        return next ? { ...next, notice: fallbackNotice(e, '調整') } : null;
      }
    },

    canAdjust(current, action) {
      return current.source === 'ai' || fallback.canAdjust(current, action);
    },
  };
}
