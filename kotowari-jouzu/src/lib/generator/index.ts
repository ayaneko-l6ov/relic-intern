/**
 * 文章生成の窓口。
 *
 * 画面側はこのファイルの `messageGenerator` だけを使います。
 * 将来AI APIに置き換えるときは、`MessageGenerator` を実装した
 * 新しいオブジェクト（例：aiGenerator）を作り、最下部の1行を差し替えてください。
 * メソッドはすべて Promise を返すため、API呼び出しにそのまま置き換えられます。
 */
import type { AdjustAction, GenerationResult, MessageInput, StyleId, Suggestion, ToneParams } from '../../types';
import { describeContext, extractContext } from './context';
import { buildApology, buildDecline, buildRequest } from './templates';
import { adjustTone, baseTone } from './tone';
import { createAiGenerator } from './ai';

export interface MessageGenerator {
  /** 3種類（やさしい・丁寧・簡潔）の文章を提案する */
  generate(input: MessageInput): Promise<GenerationResult>;
  /**
   * 文章を1段階調整する。これ以上調整できない場合は null。
   * text は画面に表示している文章（手で書き換えた内容を含む）。定型文版では使わない
   */
  adjust(input: MessageInput, current: Suggestion, action: AdjustAction, text: string): Promise<Suggestion | null>;
  /** 調整ボタンを押せるかどうか（AI実装では常に true を返せばよい） */
  canAdjust(current: Suggestion, action: AdjustAction): boolean;
}

const STYLES: StyleId[] = ['gentle', 'polite', 'concise'];

function render(input: MessageInput, style: StyleId, tone: ToneParams): Suggestion {
  const ctx = extractContext(input.freeText, input.purpose);
  const text =
    input.purpose === 'decline'
      ? buildDecline(input, ctx, tone)
      : input.purpose === 'request'
        ? buildRequest(input, ctx, tone)
        : buildApology(input, ctx, tone);
  return { style, text, tone, hasPlaceholder: /（[^）]+）/.test(text), source: 'template' };
}

/**
 * トーンを1段階ずつ動かし、文面が実際に変わる最初の段階を返す。
 * 「ボタンを押したのに何も変わらない」状態を防ぐため。
 */
function nextVisibleChange(input: MessageInput, current: Suggestion, action: AdjustAction): Suggestion | null {
  let tone: ToneParams | null = current.tone;
  while ((tone = adjustTone(tone, action))) {
    const candidate = render(input, current.style, tone);
    if (candidate.text !== current.text) return candidate;
  }
  return null;
}

/** 入力も考慮して、調整ボタンで文面が変わるかどうか */
export function canAdjustWith(input: MessageInput, current: Suggestion, action: AdjustAction): boolean {
  // AIで作った文章は、AIがその都度書き換えるので常に押せる
  if (current.source === 'ai') return true;
  return nextVisibleChange(input, current, action) !== null;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const templateGenerator: MessageGenerator = {
  async generate(input) {
    // 「考えています」の演出用。AI API化した際は不要
    await wait(700);
    const ctx = extractContext(input.freeText, input.purpose);
    const reasonUsed = !input.feelings.includes('d_noreason');
    return {
      suggestions: STYLES.map((style) => render(input, style, baseTone(style, input.relation, input.feelings))),
      detected: describeContext(ctx, input.purpose, reasonUsed),
      source: 'template',
    };
  },

  async adjust(input, current, action) {
    const next = nextVisibleChange(input, current, action);
    if (!next) return null;
    await wait(250);
    return next;
  },

  canAdjust(current, action) {
    // 入力を持たないため、ここではトーンを動かせるかだけを見る。
    // 文面が変わるかどうかは canAdjustWith で判定する
    return adjustTone(current.tone, action) !== null;
  },
};

/**
 * ここを差し替えるとアプリ全体の生成方法が切り替わる。
 * AIで作成し、使えないとき（APIキー未設定・通信エラー・回数制限）は定型文に切り替える
 */
export const messageGenerator: MessageGenerator = createAiGenerator(templateGenerator);
