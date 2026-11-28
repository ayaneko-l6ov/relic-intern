import type { AdjustAction, FeelingId, Level, Register, RelationId, StyleId, ToneParams } from '../../types';

/** 相手との関係性から基本の敬語レベルを決める */
export const RELATION_REGISTER: Record<RelationId, Register> = {
  friend: 0,
  family: 0,
  colleague: 1,
  senior: 1,
  other: 1,
  boss: 2,
  client: 2,
};

const clamp = (n: number): Level => Math.max(0, Math.min(2, n)) as Level;

/** 3つの表現それぞれの初期トーン */
export function baseTone(style: StyleId, relation: RelationId, feelings: FeelingId[]): ToneParams {
  const base = RELATION_REGISTER[relation];
  const wantsCare = feelings.some((f) => f === 'd_soft' || f === 'r_polite' || f === 'a_polite');
  switch (style) {
    case 'gentle':
      return { register: base, warmth: 2, detail: 1 };
    case 'polite':
      // 友達・家族には敬語にせず、言葉を尽くした丁寧さで表現する
      return { register: base === 0 ? 0 : 2, warmth: 1, detail: 2 };
    case 'concise':
      return { register: base, warmth: clamp(wantsCare ? 1 : 0), detail: 0 };
  }
}

/** 調整ボタンを押したときの次のトーン。これ以上調整できない場合は null */
export function adjustTone(tone: ToneParams, action: AdjustAction): ToneParams | null {
  switch (action) {
    case 'softer':
      if (tone.warmth < 2) return { ...tone, warmth: clamp(tone.warmth + 1) };
      if (tone.detail === 0) return { ...tone, detail: 1 };
      return null;
    case 'politer':
      if (tone.register < 2) return { ...tone, register: clamp(tone.register + 1) as Register };
      if (tone.detail < 2) return { ...tone, detail: clamp(tone.detail + 1) };
      return null;
    case 'shorter':
      if (tone.detail > 0) return { ...tone, detail: clamp(tone.detail - 1) };
      if (tone.warmth > 0) return { ...tone, warmth: clamp(tone.warmth - 1) };
      return null;
  }
}
