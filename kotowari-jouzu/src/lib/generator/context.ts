/**
 * 自由入力から、文章に反映できる情報だけを読み取る。
 * 重要：入力に書かれていない理由や事実は絶対に補わない。
 * 見つからなければ undefined のままにし、文章側では一般的な言い回しを使う。
 */
import type { DetectedItem, PurposeId, Register } from '../../types';

/** [くだけた, です・ます, ビジネス敬語] */
export type Tri = readonly [string, string, string];

export const pick = (r: Register, t: Tri): string => t[r];

export interface EventInfo {
  /** 表示名 */
  name: string;
  forms: readonly [string, string];
}

export interface ReasonInfo {
  name: string;
  /** 文中で使う理由の節（読点の前まで） */
  clause: Tri;
  /** 謝罪で理由を説明する一文 */
  explain: Tri;
}

export type ApologyTopicKey = 'reply' | 'late' | 'deadline' | 'forgot' | 'mistake' | 'cancel' | 'words';

export interface ApologyTopic {
  key: ApologyTopicKey;
  name: string;
  /** 「〜してしまい」の形 */
  phrase: Tri;
}

export type TaskAction = 'help' | 'check' | 'teach' | 'lend' | 'swap' | 'consult';

export interface TaskInfo {
  object: string;
  action: TaskAction;
}

export interface MessageContext {
  raw: string;
  /** 未来のタイミング（明日・週末など） */
  when?: string;
  /** 過去のタイミング（昨日・さっきなど） */
  pastWhen?: string;
  event?: EventInfo;
  task?: TaskInfo;
  reason?: ReasonInfo;
  /** 「休みたい」とはっきり書かれている */
  restWish: boolean;
  apologyTopic?: ApologyTopic;
  deadline?: string;
}

const FUTURE_WHEN = [
  ['明後日', '明後日'],
  ['あさって', '明後日'],
  ['明日', '明日'],
  ['あした', '明日'],
  ['今夜', '今夜'],
  ['今晩', '今夜'],
  ['今週末', '今週末'],
  ['週末', '週末'],
  ['来週', '来週'],
  ['土曜', '土曜日'],
  ['日曜', '日曜日'],
  ['金曜', '金曜日'],
  ['今日', '今日'],
] as const;

const PAST_WHEN = [
  ['一昨日', '一昨日'],
  ['おととい', '一昨日'],
  ['昨日', '昨日'],
  ['きのう', '昨日'],
  ['先日', '先日'],
  ['先週', '先週'],
  ['今朝', '今朝'],
  ['さっき', '先ほど'],
  ['先ほど', '先ほど'],
] as const;

const EVENTS: { re: RegExp; event: EventInfo }[] = [
  { re: /飲み会|飲み/, event: { name: '飲み会', forms: ['飲み会', '飲み会'] } },
  { re: /二次会/, event: { name: '二次会', forms: ['二次会', '二次会'] } },
  { re: /打ち上げ/, event: { name: '打ち上げ', forms: ['打ち上げ', '打ち上げ'] } },
  { re: /合コン/, event: { name: '合コン', forms: ['合コン', '食事会'] } },
  { re: /ランチ/, event: { name: 'ランチ', forms: ['ランチ', 'ランチ'] } },
  { re: /ご飯|ごはん|食事|ディナー/, event: { name: '食事', forms: ['ごはん', 'お食事'] } },
  { re: /カラオケ/, event: { name: 'カラオケ', forms: ['カラオケ', 'カラオケ'] } },
  { re: /映画/, event: { name: '映画', forms: ['映画', '映画'] } },
  { re: /旅行/, event: { name: '旅行', forms: ['旅行', 'ご旅行'] } },
  { re: /ライブ|コンサート/, event: { name: 'ライブ', forms: ['ライブ', 'ライブ'] } },
  { re: /買い物/, event: { name: '買い物', forms: ['買い物', 'お買い物'] } },
  { re: /パーティ/, event: { name: 'パーティー', forms: ['パーティー', 'パーティー'] } },
  { re: /集まり|会合/, event: { name: '集まり', forms: ['集まり', 'お集まり'] } },
  { re: /遊び|遊ぶ|出かけ/, event: { name: '遊び', forms: ['遊び', 'お出かけ'] } },
];

const NAMED_TASKS: { re: RegExp; name: string }[] = [
  { re: /休日出勤/, name: '休日出勤' },
  { re: /残業/, name: '残業' },
  { re: /幹事/, name: '幹事' },
  { re: /役員/, name: '役員' },
];

/** 本人が書いた理由だけを拾う。気分的な理由（行きたくない等）は文章にしない */
const REASONS: { re: RegExp; reason: ReasonInfo }[] = [
  {
    re: /寝坊/,
    reason: {
      name: '寝坊',
      clause: ['寝坊しちゃって', '寝坊してしまい', '寝坊してしまい'],
      explain: ['寝坊しちゃったんだ。', '寝坊してしまいました。', '私の寝坊が原因です。'],
    },
  },
  {
    re: /電車|遅延|運転見合わせ/,
    reason: {
      name: '電車の遅れ',
      clause: ['電車が遅れてて', '電車が遅れていて', '電車の遅延があり'],
      explain: ['電車が遅れてたんだ。', '電車の遅延がありました。', '電車の遅延によるものです。'],
    },
  },
  {
    re: /渋滞|道が混/,
    reason: {
      name: '渋滞',
      clause: ['道が混んでて', '道路が混んでいて', '道路が渋滞しており'],
      explain: ['道が混んでたんだ。', '道路が渋滞していました。', '道路の渋滞によるものです。'],
    },
  },
  {
    re: /体調|風邪|熱|具合|頭痛|腹痛|しんどい/,
    reason: {
      name: '体調',
      clause: ['体調があまりよくなくて', '体調があまりすぐれなくて', '体調がすぐれず'],
      explain: ['体調があまりよくなかったんだ。', '体調がすぐれなかったためです。', '体調不良によるものです。'],
    },
  },
  {
    re: /疲れ|へとへと|クタクタ|くたくた/,
    reason: {
      name: '疲れ',
      clause: ['最近ちょっと疲れがたまってて', '最近少し疲れがたまっていて', 'このところ疲れがたまっており'],
      explain: ['疲れがたまってたんだ。', '疲れがたまっていたためです。', '疲労がたまっていたためです。'],
    },
  },
  {
    re: /忙し|立て込|バタバタ|手一杯|余裕がな/,
    reason: {
      name: '忙しさ',
      clause: ['今ちょっとバタバタしてて', '今少し立て込んでいて', '現在立て込んでおりまして'],
      explain: ['ちょっとバタバタしてたんだ。', '立て込んでいたためです。', '業務が立て込んでいたためです。'],
    },
  },
  {
    re: /先約|用事|予定/,
    reason: {
      name: '先約',
      clause: ['その日は先に予定があって', 'あいにく先約があり', 'あいにく先約がございまして'],
      explain: ['予定が重なっちゃったんだ。', '予定が重なってしまったためです。', '予定が重複してしまったためです。'],
    },
  },
  {
    re: /勉強|試験|テスト|課題|レポート/,
    reason: {
      name: '勉強',
      clause: ['今は勉強に集中したくて', '今は勉強に集中したく', '現在は学業に専念したく'],
      explain: ['勉強に集中してたんだ。', '勉強に集中していたためです。', '学業を優先していたためです。'],
    },
  },
  {
    re: /金欠|お金|節約|出費/,
    reason: {
      name: '出費',
      clause: ['今ちょっと金欠で', '今は出費を控えていて', '現在出費を控えておりまして'],
      explain: ['ちょっと金欠だったんだ。', '出費を控えていたためです。', '出費を控えていたためです。'],
    },
  },
  {
    re: /家族|子ども|子供|介護|家の用/,
    reason: {
      name: '家のこと',
      clause: ['家のことがあって', '家のことがあり', '家庭の事情がございまして'],
      explain: ['家のことでバタバタしてたんだ。', '家庭の事情がありました。', '家庭の事情によるものです。'],
    },
  },
];

const APOLOGY_TOPICS: { re: RegExp; topic: ApologyTopic }[] = [
  {
    re: /(返信|返事|連絡).{0,4}(遅|できな|忘れ)|既読無視|未読/,
    topic: {
      key: 'reply',
      name: '返信の遅れ',
      phrase: ['返事が遅くなっちゃって', 'お返事が遅くなってしまい', 'ご連絡が遅くなり'],
    },
  },
  {
    re: /(締め?切|期限|納期|提出).{0,8}(遅|間に合わ|過ぎ)/,
    topic: {
      key: 'deadline',
      name: '期限の遅れ',
      phrase: ['期限に間に合わなくて', '期限に間に合わず', '期日に間に合わず'],
    },
  },
  {
    re: /遅刻|遅れ|寝坊/,
    topic: { key: 'late', name: '遅刻', phrase: ['遅れちゃって', '遅れてしまい', '遅れてしまい'] },
  },
  {
    re: /忘れ/,
    topic: { key: 'forgot', name: '忘れていたこと', phrase: ['うっかり忘れちゃって', 'うっかり忘れてしまい', '失念しており'] },
  },
  {
    re: /ミス|間違|誤り|失敗/,
    topic: { key: 'mistake', name: 'ミス', phrase: ['ミスをしちゃって', 'ミスをしてしまい', '不手際があり'] },
  },
  {
    re: /ドタキャン|キャンセル|行けなく|約束を破/,
    topic: { key: 'cancel', name: 'キャンセル', phrase: ['急にキャンセルしちゃって', '急にキャンセルしてしまい', '急なキャンセルとなってしまい'] },
  },
  {
    re: /言い過ぎ|言いすぎ|ひどいこと|きつく|きつい言い方|傷つけ|怒って/,
    topic: { key: 'words', name: '言い方', phrase: ['きつい言い方をしちゃって', 'きつい言い方をしてしまい', '失礼な物言いをしてしまい'] },
  },
];

const TASK_VERBS: { re: RegExp; action: TaskAction }[] = [
  { re: /手伝/, action: 'help' },
  { re: /確認|チェック|見て|見てほし|目を通/, action: 'check' },
  { re: /教え/, action: 'teach' },
  { re: /貸し|貸して/, action: 'lend' },
  { re: /代わ|交代/, action: 'swap' },
  { re: /相談/, action: 'consult' },
];

function findWhen(text: string, list: readonly (readonly [string, string])[]): string | undefined {
  // 文中で最初に出てくるものを採用
  let best: { idx: number; value: string } | undefined;
  for (const [key, value] of list) {
    const idx = text.indexOf(key);
    if (idx >= 0 && (!best || idx < best.idx)) best = { idx, value };
  }
  return best?.value;
}

function findTask(text: string): TaskInfo | undefined {
  // 「〇〇を確認して」「〇〇の確認を」の形から対象を取り出す
  for (const { re, action } of TASK_VERBS) {
    const verbMatch = text.match(re);
    if (!verbMatch || verbMatch.index === undefined) continue;
    const before = text.slice(0, verbMatch.index);
    const m = before.match(/([^\s、。,.!！?？をがはにでともへ]{1,14})(?:を|の|について|に)$/);
    if (!m) continue;
    const object = m[1];
    if (!object || /ほし|たい|けど|けれど/.test(object)) continue;
    return { object, action };
  }
  return undefined;
}

function findDeadline(text: string): string | undefined {
  const m = text.match(/(今日中|明日中|今週中|来週中|週明け|今日|明日|明後日|月曜|火曜|水曜|木曜|金曜|土曜|日曜|\d{1,2}時|\d{1,2}日|\d{1,2}\/\d{1,2})(?:日)?(まで|中)/);
  if (m) return m[0].replace(/(曜)(まで)/, '$1日$2');
  const m2 = text.match(/(今日中|明日中|今週中)/);
  return m2?.[0];
}

/** 文になっていない短い名詞句か（例：「レポートの書き方」「来週の資料づくり」） */
function isNounPhrase(text: string): boolean {
  if (text.length > 20 || /[、。,.!！?？\s]/.test(text)) return false;
  // 動詞・形容詞・助動詞で終わっていそうなものは文として扱う
  return !/(い|る|た|て|だ|す|う|く|ぬ|む|ぶ|ぐ|つ|ない|たい|ほしい|けど|けれど|ので|から)$/.test(text);
}

export function extractContext(rawInput: string, purpose: PurposeId): MessageContext {
  const raw = rawInput.trim();
  const ctx: MessageContext = { raw, restWish: false };
  if (!raw) return ctx;

  ctx.when = findWhen(raw, FUTURE_WHEN);
  ctx.pastWhen = findWhen(raw, PAST_WHEN);
  ctx.restWish = /休みたい|休む|休もう|ゆっくりしたい|ゆっくり休/.test(raw);

  for (const { re, event } of EVENTS) {
    if (re.test(raw)) {
      ctx.event = event;
      break;
    }
  }
  if (!ctx.event) {
    const named = NAMED_TASKS.find((t) => t.re.test(raw));
    if (named) ctx.task = { object: named.name, action: 'help' };
  }
  if (!ctx.task) ctx.task = findTask(raw);

  // お願いで「レポートの書き方」のように名詞句だけが書かれた場合は、
  // それをお願いごとの中身として扱う（理由としては読み取らない）
  if (purpose === 'request' && !ctx.task && !ctx.event && isNounPhrase(raw)) {
    ctx.task = { object: raw, action: /方$|について$/.test(raw) ? 'consult' : 'help' };
    ctx.task.object = ctx.task.object.replace(/について$/, '');
    ctx.deadline = findDeadline(raw);
    return ctx;
  }

  for (const { re, reason } of REASONS) {
    // 謝罪の「遅れ」を予定の理由と取り違えないよう、目的ごとに対象を絞る
    if (purpose !== 'apology' && ['寝坊', '電車の遅れ', '渋滞'].includes(reason.name)) continue;
    if (re.test(raw)) {
      ctx.reason = reason;
      break;
    }
  }

  if (purpose === 'apology') {
    ctx.apologyTopic = APOLOGY_TOPICS.find((t) => t.re.test(raw))?.topic;
  }
  if (purpose === 'request') {
    ctx.deadline = findDeadline(raw);
  }
  return ctx;
}

/** 画面に「文章に反映した内容」として見せるための一覧 */
export function describeContext(ctx: MessageContext, purpose: PurposeId, reasonUsed: boolean): DetectedItem[] {
  const items: DetectedItem[] = [];
  if (purpose === 'apology' && ctx.pastWhen) items.push({ label: 'いつ', value: ctx.pastWhen });
  if (purpose === 'decline' && ctx.when) items.push({ label: 'いつ', value: ctx.when });
  if (purpose === 'decline' && ctx.event) items.push({ label: '内容', value: ctx.event.name });
  if (purpose === 'decline' && !ctx.event && ctx.task) items.push({ label: '内容', value: ctx.task.object });
  if (purpose === 'request' && ctx.task) items.push({ label: 'お願いごと', value: ctx.task.object });
  if (purpose === 'request' && ctx.deadline) items.push({ label: '期限', value: ctx.deadline });
  if (purpose === 'apology' && ctx.apologyTopic) items.push({ label: '謝りたいこと', value: ctx.apologyTopic.name });
  if (ctx.reason && reasonUsed) items.push({ label: '理由', value: ctx.reason.name });
  if (purpose === 'decline' && ctx.restWish && reasonUsed) items.push({ label: '気持ち', value: '休みたい' });
  return items;
}
