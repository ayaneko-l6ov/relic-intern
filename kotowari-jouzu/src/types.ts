/** 伝えたいことの目的 */
export type PurposeId = 'decline' | 'request' | 'apology';

/** 相手との関係性 */
export type RelationId =
  | 'friend'
  | 'family'
  | 'senior'
  | 'boss'
  | 'colleague'
  | 'client'
  | 'other';

/** 気持ち・状況の選択肢ID */
export type FeelingId =
  // 断りたい
  | 'd_now'
  | 'd_future'
  | 'd_relation'
  | 'd_noreason'
  | 'd_soft'
  // お願いしたい
  | 'r_consult'
  | 'r_help'
  | 'r_priority'
  | 'r_urgent'
  | 'r_polite'
  // 謝りたい
  | 'a_sincere'
  | 'a_reason'
  | 'a_future'
  | 'a_trouble'
  | 'a_polite';

/** 提案文の種類 */
export type StyleId = 'gentle' | 'polite' | 'concise';

/** 調整ボタンの操作 */
export type AdjustAction = 'softer' | 'politer' | 'shorter';

/** 文章生成に渡す入力（AI APIに置き換える際もこの形をそのまま渡せる） */
export interface MessageInput {
  purpose: PurposeId;
  relation: RelationId;
  feelings: FeelingId[];
  freeText: string;
}

/** 0: くだけた / 1: です・ます / 2: ビジネス敬語 */
export type Register = 0 | 1 | 2;
export type Level = 0 | 1 | 2;

/** 文章のトーンを決めるパラメータ */
export interface ToneParams {
  register: Register;
  /** やわらかさ（クッション言葉・気遣いの量） */
  warmth: Level;
  /** 詳しさ（0: 簡潔 / 1: 標準 / 2: 前置き・結びまで含む） */
  detail: Level;
}

/** 文章をどう作ったか */
export type GenerationSource = 'ai' | 'template';

/** 提案された1つの文章 */
export interface Suggestion {
  style: StyleId;
  text: string;
  tone: ToneParams;
  /** 「（理由）」など、ユーザーが書き換えるべき箇所を含むか */
  hasPlaceholder: boolean;
  /** AIで作ったか、定型文で作ったか */
  source: GenerationSource;
  /** 調整時に、AIが使えず定型文に切り替えた場合などのお知らせ */
  notice?: string;
}

/** 自由入力から読み取って文章に反映した内容（画面表示用） */
export interface DetectedItem {
  label: string;
  value: string;
}

export interface GenerationResult {
  suggestions: Suggestion[];
  detected: DetectedItem[];
  source: GenerationSource;
  /** AIが使えず定型文に切り替えた場合などのお知らせ */
  notice?: string;
}

export type StepIndex = 0 | 1 | 2 | 3 | 4;
