import type { LucideIcon } from 'lucide-react';
import {
  Briefcase,
  Building2,
  Ellipsis,
  GraduationCap,
  Hand,
  HandHelping,
  HeartHandshake,
  House,
  Smile,
  Users,
} from 'lucide-react';
import type { FeelingId, PurposeId, RelationId, StyleId } from '../types';

export interface PurposeOption {
  id: PurposeId;
  label: string;
  description: string;
  icon: LucideIcon;
}

export const PURPOSES: PurposeOption[] = [
  { id: 'decline', label: '断りたい', description: '誘いや頼みごとを断りたいとき', icon: Hand },
  { id: 'request', label: 'お願いしたい', description: '誰かに何かを頼みたいとき', icon: HandHelping },
  { id: 'apology', label: '謝りたい', description: '相手に謝罪やお詫びを伝えたいとき', icon: HeartHandshake },
];

export interface RelationOption {
  id: RelationId;
  label: string;
  icon: LucideIcon;
}

export const RELATIONS: RelationOption[] = [
  { id: 'friend', label: '友達', icon: Smile },
  { id: 'family', label: '家族', icon: House },
  { id: 'senior', label: '先輩・先生', icon: GraduationCap },
  { id: 'boss', label: '上司', icon: Briefcase },
  { id: 'colleague', label: '同僚', icon: Users },
  { id: 'client', label: '取引先', icon: Building2 },
  { id: 'other', label: 'その他', icon: Ellipsis },
];

export interface FeelingOption {
  id: FeelingId;
  label: string;
}

export const FEELINGS: Record<PurposeId, FeelingOption[]> = {
  decline: [
    { id: 'd_now', label: '今回は断りたい' },
    { id: 'd_future', label: 'また別の日に誘ってほしい' },
    { id: 'd_relation', label: '今回は難しいけれど、関係は大切にしたい' },
    { id: 'd_noreason', label: '理由を詳しく説明せずに断りたい' },
    { id: 'd_soft', label: 'やんわりと断りたい' },
  ],
  request: [
    { id: 'r_consult', label: '少しだけ相談したい' },
    { id: 'r_help', label: '手伝ってほしい' },
    { id: 'r_priority', label: '相手の都合を優先してお願いしたい' },
    { id: 'r_urgent', label: '急ぎで対応してほしい' },
    { id: 'r_polite', label: '丁寧にお願いしたい' },
  ],
  apology: [
    { id: 'a_sincere', label: 'まずは素直に謝りたい' },
    { id: 'a_reason', label: '遅れた理由も伝えたい' },
    { id: 'a_future', label: '今後の対応も伝えたい' },
    { id: 'a_trouble', label: '相手に迷惑をかけたことを伝えたい' },
    { id: 'a_polite', label: '丁寧に謝罪したい' },
  ],
};

export const FREE_TEXT_PLACEHOLDER: Record<PurposeId, string> = {
  decline: '例：明日の遊びに誘われたけれど、疲れているので休みたい',
  request: '例：来週の発表資料を確認してほしい。金曜までにお願いしたい',
  apology: '例：昨日の待ち合わせに寝坊して遅刻してしまった',
};

export const STYLE_LABELS: Record<StyleId, { label: string; note: string }> = {
  gentle: { label: 'やさしい表現', note: '気持ちに寄り添う、あたたかい言い方' },
  polite: { label: '丁寧な表現', note: '前置きと結びまで整えた、きちんとした言い方' },
  concise: { label: '簡潔な表現', note: '要点だけをすっきり伝える言い方' },
};

export const STEP_LABELS = ['目的', '相手', '気持ち', '提案', '調整'] as const;

export function purposeLabel(id: PurposeId): string {
  return PURPOSES.find((p) => p.id === id)?.label ?? '';
}
export function relationLabel(id: RelationId): string {
  return RELATIONS.find((r) => r.id === id)?.label ?? '';
}
export function feelingLabel(id: FeelingId): string {
  for (const list of Object.values(FEELINGS)) {
    const hit = list.find((f) => f.id === id);
    if (hit) return hit.label;
  }
  return '';
}
