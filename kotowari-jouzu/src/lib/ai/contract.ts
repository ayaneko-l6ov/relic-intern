/**
 * ブラウザと開発サーバー（server/）の間でやり取りするデータの形。
 * サーバー側からも読み込むため、このファイルでは他のファイルを import しない。
 */

/** 調整ボタンの種類 */
export type AiAdjustAction = 'softer' | 'politer' | 'shorter';

/** 3種類の表現 */
export type AiStyle = 'gentle' | 'polite' | 'concise';

/** AIに渡す入力。選択肢はIDではなく画面に表示している日本語で渡す */
export interface AiRequestBase {
  /** 例：「断りたい」 */
  purpose: string;
  /** 例：「上司」 */
  relation: string;
  /** 口調の目安。例：「ビジネス敬語」 */
  register: string;
  /** 選んだ気持ち（「理由を詳しく説明せずに断りたい」は noReason で渡す） */
  feelings: string[];
  /** 理由を文章に含めない */
  noReason: boolean;
  /** 自由入力（空でもよい） */
  freeText: string;
}

export type AiGenerateRequest = AiRequestBase;

export interface AiGenerateResponse {
  gentle: string;
  polite: string;
  concise: string;
  /** 自由入力から文章に反映した内容 */
  detected: { label: string; value: string }[];
}

export interface AiAdjustRequest extends AiRequestBase {
  style: AiStyle;
  action: AiAdjustAction;
  /** いま画面に表示している文章（手で書き換えた内容を含む） */
  text: string;
}

export interface AiAdjustResponse {
  text: string;
}

/** サーバーが返すエラーの種類 */
export type AiErrorCode = 'no_api_key' | 'rate_limited' | 'bad_request' | 'upstream_error' | 'timeout';

export interface AiErrorResponse {
  error: AiErrorCode;
}

/** 入力の長さの上限（サーバーでも同じ値で切り詰める） */
export const AI_LIMITS = {
  freeText: 300,
  text: 800,
  label: 60,
  feelings: 6,
} as const;
