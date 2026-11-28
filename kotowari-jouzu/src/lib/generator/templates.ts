/**
 * 目的・相手・気持ち・自由入力の読み取り結果・トーンから文章を組み立てる。
 * 文章は「段落（前置き / 本文 / 結び）」の配列として作り、最後に結合する。
 */
import type { MessageInput, Register, RelationId, ToneParams } from '../../types';
import { pick, type MessageContext, type TaskAction, type Tri } from './context';

type Line = string | false | undefined | null;

function compose(paragraphs: Line[][]): string {
  return paragraphs
    .map((p) => p.filter(Boolean).join(''))
    .filter((p) => p.length > 0)
    .join('\n');
}

function opener(relation: RelationId, r: Register, d: number): string | undefined {
  if (relation === 'client') return d === 0 ? 'お世話になっております。' : 'いつもお世話になっております。';
  if (d === 0 || r === 0) return undefined;
  if (relation === 'boss' || relation === 'colleague') return 'お疲れさまです。';
  if (relation === 'senior') return r === 2 ? 'お忙しいところ失礼いたします。' : 'お忙しいところ失礼します。';
  if (r === 2 && d === 2) return 'お忙しいところ失礼いたします。';
  return undefined;
}

/* ------------------------------------------------------------------ */
/* 断りたい                                                            */
/* ------------------------------------------------------------------ */
export function buildDecline(input: MessageInput, ctx: MessageContext, tone: ToneParams): string {
  const { register: r, warmth: w, detail: d } = tone;
  const f = new Set(input.feelings);
  const noReason = f.has('d_noreason');
  const soft = w >= 1 || f.has('d_soft');
  const wantsRelation = f.has('d_relation');
  const isFamily = input.relation === 'family';

  const whenNo = ctx.when ? `${ctx.when}の` : '';
  const ev = ctx.event ? whenNo + ctx.event.forms[r === 0 ? 0 : 1] : undefined;
  const task = !ctx.event && ctx.task ? ctx.task.object : undefined;

  // 本人が書いた理由だけを使う。「理由を説明せずに」を選んだら使わない
  const reason = !noReason && d >= 1 && ctx.reason ? pick(r, ctx.reason.clause) : undefined;
  const rest = !noReason && d >= 1 && ctx.restWish;

  // お礼
  const thanks: Tri = [
    ev
      ? `${ev}、誘ってくれてありがとう${w >= 2 ? '！' : '。'}`
      : task
        ? `${task}の件、声をかけてくれてありがとう。`
        : `声をかけてくれてありがとう${w >= 2 ? '！' : '。'}`,
    ev
      ? `${ev}にお誘いいただき、ありがとうございます。`
      : task
        ? `${task}の件、お声がけいただきありがとうございます。`
        : 'お声がけいただき、ありがとうございます。',
    ev
      ? `${ev}にお誘いいただき、${w >= 2 ? '' : '誠に'}ありがとうございます。`
      : task
        ? `${task}の件でお声がけいただき、${w >= 2 ? '' : '誠に'}ありがとうございます。`
        : `このたびはお声がけいただき、${w >= 2 ? '' : '誠に'}ありがとうございます。`,
  ];
  const thanksExtra: Tri = [
    isFamily ? '気にかけてくれてうれしいよ。' : task ? '頼りにしてくれてうれしいよ。' : '誘ってもらえてうれしいよ。',
    ev ? '誘っていただけて、とてもうれしいです。' : '声をかけていただけて、ありがたいです。',
    'お心遣いに大変感謝しております。',
  ];

  // 断りの本文
  let core: string;
  if (r === 0) {
    const sorry = d === 2 ? '' : soft ? 'ごめんね。' : 'ごめん！';
    if (rest) core = `${reason ? `${reason}、` : ''}今回はゆっくり休みたいなと思ってるんだ。${sorry}`;
    else if (reason) core = soft ? `${reason}、今回は見送らせてもらえるかな。${sorry}` : `${reason}、今回はやめておくね。${sorry}`;
    else if (d === 0) core = soft ? '今回は見送らせてね、ごめんね。' : '今回はパスさせて、ごめん！';
    else if (w >= 2) core = `せっかくなんだけど、今回は見送らせてもらえるかな。${sorry}`;
    else core = soft ? `今回はちょっと難しくて、見送らせてもらえるかな。${sorry}` : `今回はやめておくね。${sorry}`;
  } else if (r === 1 && w >= 2) {
    if (rest) core = `${reason ? `${reason}、` : ''}今回はゆっくり休ませてもらおうと思っています。せっかくなのにすみません。`;
    else if (reason) core = `${reason}、せっかくなのに申し訳ないのですが、今回は見送らせてもらえるとうれしいです。`;
    else if (d === 0) core = '今回は見送らせてください。';
    else core = 'せっかく声をかけていただいたのに申し訳ないのですが、今回は見送らせてもらえるとうれしいです。';
  } else if (r === 2 && w >= 2) {
    if (rest) core = `${reason ? `${reason}、` : ''}今回は休ませていただければと思っております。せっかくのお誘いなのに申し訳ありません。`;
    else if (reason) core = `${reason}、せっかくお声がけいただいたのに申し訳ないのですが、今回は見送らせていただければと思います。`;
    else if (d === 0) core = '今回は見送らせていただければと思います。';
    else core = 'せっかくお声がけいただいたのに申し訳ないのですが、今回は見送らせていただければと思います。';
  } else if (r === 1) {
    if (rest)
      core = `${reason ? `${reason}、` : ''}今回はゆっくり休ませていただこうと思っています。${soft ? 'せっかくなのに申し訳ありません。' : '申し訳ありません。'}`;
    else if (reason)
      core = soft ? `${reason}、今回は見送らせていただけますか。せっかくなのに申し訳ありません。` : `${reason}、今回は遠慮させてください。申し訳ありません。`;
    else if (d === 0) core = soft ? '今回は見送らせてください。' : '今回は遠慮させてください。';
    else core = soft ? 'せっかくなのですが、今回は見送らせていただけますか。' : '申し訳ありませんが、今回は遠慮させてください。';
  } else {
    if (rest) core = `${reason ? `${reason}、` : ''}今回は休養を優先させていただきたく存じます。`;
    else if (reason)
      core = soft
        ? `${reason}、大変恐縮ではございますが、今回は見送らせていただきたく存じます。`
        : `${reason}、誠に申し訳ございませんが、今回は辞退させていただきます。`;
    else if (d === 0) core = soft ? '今回は見送らせていただきたく存じます。' : '今回は辞退させていただきます。';
    else core = soft ? '大変恐縮ではございますが、今回は見送らせていただきたく存じます。' : '誠に申し訳ございませんが、今回は辞退させていただきます。';
  }

  // また誘ってほしい
  let future: string | undefined;
  if (f.has('d_future')) {
    if (task) {
      future = pick(r, ['また何かあったら声をかけてね。', 'また別の機会にお声がけいただけるとうれしいです。', 'また別の機会がございましたら、お声がけいただけますと幸いです。']);
    } else if (d === 0) {
      future = pick(r, ['また誘ってね。', 'また誘ってください。', 'またの機会にぜひお願いいたします。']);
    } else {
      future = pick(r, [
        w >= 2 ? 'また今度ぜひ誘ってね！' : 'また誘ってくれたらうれしいな。',
        'また機会があれば、ぜひ声をかけていただけるとうれしいです。',
        'また別の機会がございましたら、ぜひお声がけいただけますと幸いです。',
      ]);
    }
  }

  // 関係を大切にしたい
  let relationLine: string | undefined;
  if (wantsRelation) {
    relationLine =
      d === 0
        ? pick(r, ['これからもよろしくね。', '今後ともよろしくお願いします。', '今後ともよろしくお願いいたします。'])
        : pick(r, [
            isFamily ? 'いつも気にかけてくれてありがとうね。' : '声をかけてもらえるのは本当にうれしいから、これからもよろしくね。',
            '声をかけていただけるのは本当にありがたいので、これからもよろしくお願いします。',
            w >= 2
              ? 'お声がけいただけて本当にうれしかったです。今後ともどうぞよろしくお願いいたします。'
              : 'お声がけいただけたことを大変ありがたく思っております。今後ともどうぞよろしくお願いいたします。',
          ]);
  }

  // 結び
  let closing: string | undefined;
  if (r === 0 && d === 2) {
    closing = task || !ctx.event && isFamily ? 'せっかく声をかけてくれたのに、本当にごめんね。' : 'せっかく誘ってくれたのに、本当にごめんね。';
  } else if (!wantsRelation && d >= 1) {
    if (r === 2) closing = d === 2 ? '何卒ご理解賜りますよう、よろしくお願いいたします。' : 'ご理解いただけますと幸いです。';
    else if (r === 1 && d === 2) closing = 'ご理解いただけるとありがたいです。';
  }

  return compose([
    [opener(input.relation, r, d)],
    [pick(r, thanks), r === 0 && w >= 2 && d >= 1 && !wantsRelation && pick(r, thanksExtra), core, future],
    [relationLine, closing],
  ]);
}

/* ------------------------------------------------------------------ */
/* お願いしたい                                                        */
/* ------------------------------------------------------------------ */
const TASK_TEMPLATES: Record<TaskAction, (o: string) => Tri> = {
  help: (o) => [`${o}を手伝ってもらえないかな？`, `${o}を手伝っていただけないでしょうか。`, `${o}についてお力添えいただけないでしょうか。`],
  check: (o) => [`${o}を見てもらえないかな？`, `${o}を確認していただけないでしょうか。`, `${o}をご確認いただけますでしょうか。`],
  teach: (o) => [`${o}について教えてもらえないかな？`, `${o}について教えていただけないでしょうか。`, `${o}についてご教示いただけますでしょうか。`],
  lend: (o) => [`${o}を貸してもらえないかな？`, `${o}を貸していただけないでしょうか。`, `${o}をお貸しいただくことは可能でしょうか。`],
  swap: (o) => [`${o}を代わってもらえないかな？`, `${o}を代わっていただけないでしょうか。`, `${o}をご交代いただくことは可能でしょうか。`],
  consult: (o) => [
    `${o}について相談に乗ってもらえないかな？`,
    `${o}についてご相談に乗っていただけないでしょうか。`,
    `${o}についてご相談させていただけますでしょうか。`,
  ],
};

export function buildRequest(input: MessageInput, ctx: MessageContext, tone: ToneParams): string {
  const { register: r, warmth: w, detail: d } = tone;
  const f = new Set(input.feelings);
  const consult = f.has('r_consult');
  const help = f.has('r_help');
  const priority = f.has('r_priority');
  const urgent = f.has('r_urgent');
  const isFamily = input.relation === 'family';

  const open = opener(input.relation, r, d);
  const cushion =
    w >= 2 && d >= 1 && !priority && !open?.includes('お忙しい')
      ? pick(r, ['忙しいところごめんね。', 'お忙しいところすみません。', 'お忙しいところ恐れ入ります。'])
      : undefined;

  const intro =
    d >= 1
      ? consult
        ? pick(r, ['ちょっと相談したいことがあるんだけど、今いいかな？', '少しご相談したいことがあるのですが、お時間よろしいでしょうか。', '少しご相談させていただきたいことがあり、ご連絡いたしました。'])
        : pick(r, ['ちょっとお願いがあるんだけど、いいかな？', '少しお願いしたいことがあるのですが、よろしいでしょうか。', '折り入ってお願いしたいことがあり、ご連絡いたしました。'])
      : undefined;

  // 何をお願いしたいか
  let body: string;
  if (ctx.task) {
    const action: TaskAction = consult && !help && ctx.task.action === 'help' ? 'consult' : ctx.task.action;
    const prefix = w >= 1 && d >= 1 ? pick(r, ['もしよかったら、', 'もし可能でしたら、', 'もし可能でしたら、']) : '';
    body = prefix + pick(r, TASK_TEMPLATES[action](ctx.task.object));
  } else if (help) {
    body = pick(r, ['少し手伝ってもらえないかな？', '少しお手伝いいただけないでしょうか。', 'お力添えいただけないでしょうか。']);
  } else if (consult) {
    body = pick(r, ['少し話を聞いてもらえるとうれしいな。', '少しだけお話を聞いていただけるとありがたいです。', '少しお時間をいただけますと幸いです。']);
  } else {
    // 内容がわからないときは作らず、書き換え用の空欄にする
    body = pick(r, ['（お願いしたいこと）をお願いできないかな？', '（お願いしたいこと）をお願いできないでしょうか。', '（お願いしたいこと）をお願いできますでしょうか。']);
  }

  const dl = ctx.deadline ? `${ctx.deadline}に` : undefined;
  let timing: string | undefined;
  if (urgent) {
    timing =
      d === 0
        ? pick(r, [`${dl ?? 'できれば早めに'}お願いできると助かる！`, `${dl ?? 'できるだけ早めに'}お願いできると助かります。`, `${dl ?? '至急'}ご対応いただけますと幸いです。`])
        : pick(r, [
            `急で悪いんだけど、${dl ?? 'なるべく早めに'}お願いできると助かる！`,
            `急なお願いで恐縮ですが、${dl ?? 'できるだけ早めに'}ご対応いただけると助かります。`,
            `急なお願いで大変恐縮ですが、${dl ?? '至急'}ご対応いただけますと幸いです。`,
          ]);
  } else if (dl) {
    timing = pick(r, [`${dl}お願いできるとうれしいな。`, `${dl}お願いできると助かります。`, `${dl}ご対応いただけますと幸いです。`]);
  }

  let care: string | undefined;
  if (priority) {
    if (urgent) care = pick(r, ['難しかったら遠慮なく言ってね。', 'もし難しい場合は、遠慮なくおっしゃってください。', 'ご都合が難しい場合は、ご遠慮なくお知らせください。']);
    else if (d === 0) care = pick(r, ['都合のいいときで大丈夫だよ。', 'ご都合のよいときで構いません。', 'ご都合のよろしいときで構いません。']);
    else
      care = pick(r, [
        'もちろん無理はしなくていいからね。都合のいいときで大丈夫だよ。',
        'ご都合のよいときで構いませんので、難しければ遠慮なくおっしゃってください。',
        'ご都合のよろしいときで構いませんので、ご無理のない範囲でご検討いただけますと幸いです。',
      ]);
  }

  const closing = pick(r, [
    w >= 2 && d >= 1 ? 'いつもありがとう、よろしくね！' : isFamily || w >= 1 ? 'よろしくね。' : 'よろしく！',
    d === 2 ? 'どうぞよろしくお願いいたします。' : 'よろしくお願いします。',
    '何卒よろしくお願いいたします。',
  ]);

  return compose([[open], [cushion, intro, body, timing, care], [closing]]);
}

/* ------------------------------------------------------------------ */
/* 謝りたい                                                            */
/* ------------------------------------------------------------------ */
const APOLOGY_FUTURE: Record<string, Tri> = {
  late: ['次からは余裕をもって動くね。', '今後は時間に余裕をもって行動します。', '今後は時間に余裕をもって行動いたします。'],
  reply: ['次からはもっと早く返すね。', '今後はできるだけ早くお返事します。', '今後はより迅速なご連絡を心がけます。'],
  deadline: ['次からは早めに取りかかるね。', '今後は余裕をもったスケジュールで進めます。', '今後はスケジュール管理を徹底いたします。'],
  forgot: ['次は忘れないようにするね。', '今後は忘れないよう気をつけます。', '今後は同様のことがないよう、確実に管理いたします。'],
  mistake: ['次からはもっと気をつけるね。', '今後は確認を徹底します。', '今後は確認を徹底し、再発防止に努めます。'],
  cancel: ['次はちゃんと約束を守るね。', '今後はこのようなことがないよう気をつけます。', '今後はこのようなことがないよう、十分に注意いたします。'],
  words: ['これからは言い方に気をつけるね。', '今後は言葉遣いに気をつけます。', '今後は言動に十分注意いたします。'],
  default: ['次からは気をつけるね。', '今後は同じことがないよう気をつけます。', '今後このようなことがないよう、十分に注意いたします。'],
};

export function buildApology(input: MessageInput, ctx: MessageContext, tone: ToneParams): string {
  const { register: r, warmth: w, detail: d } = tone;
  const f = new Set(input.feelings);
  const trouble = f.has('a_trouble');
  const topic = ctx.apologyTopic;
  const topicPhrase = topic ? `${ctx.pastWhen ? `${ctx.pastWhen}は` : ''}${pick(r, topic.phrase)}` : undefined;

  const intro =
    f.has('a_sincere') && d >= 1
      ? pick(r, ['まずは謝らせてほしい。', 'まずはお詫びをお伝えさせてください。', 'まずは取り急ぎお詫び申し上げます。'])
      : undefined;

  let core: string;
  if (r === 0) {
    const sorry = w === 0 ? 'ごめん！' : '本当にごめんね。';
    core = topicPhrase ? `${topicPhrase}、${trouble ? '迷惑かけて' : ''}${sorry}` : trouble ? `迷惑かけちゃって、${sorry}` : sorry;
  } else if (r === 1) {
    const sorry = w >= 1 ? '本当に申し訳ありません。' : '申し訳ありません。';
    core = topicPhrase
      ? `${topicPhrase}、${trouble ? 'ご迷惑をおかけして' : ''}${sorry}`
      : trouble
        ? `ご迷惑をおかけしてしまい、${sorry}`
        : '本当に申し訳ありません。';
  } else {
    core = topicPhrase
      ? `${topicPhrase}、${trouble ? 'ご迷惑をおかけし、' : ''}誠に申し訳ございません。`
      : trouble
        ? 'このたびはご迷惑をおかけし、誠に申し訳ございません。'
        : 'このたびは誠に申し訳ございません。';
  }

  // 理由：本人が書いた理由だけ。書かれていなければ空欄にする
  let reasonLine: string | undefined;
  if (f.has('a_reason') && d >= 1) {
    const prefix = w >= 1 ? pick(r, ['言い訳になっちゃうけど、', '言い訳になってしまいますが、', '言い訳がましく恐縮ですが、']) : '';
    reasonLine = ctx.reason
      ? prefix + pick(r, ctx.reason.explain)
      : prefix + pick(r, ['実は（理由）だったんだ。', '（理由）のためです。', '（理由）によるものです。']);
  }

  const future = f.has('a_future') ? pick(r, APOLOGY_FUTURE[topic?.key ?? 'default']) : undefined;

  let closing: string | undefined;
  if (d >= 1) {
    if (r === 0) closing = d === 2 ? '改めて、本当にごめんね。' : w >= 2 ? 'これからもよろしくね。' : undefined;
    else if (r === 1) closing = d === 2 ? '重ねて申し訳ありませんでした。' : w >= 2 ? 'これからもよろしくお願いします。' : undefined;
    else closing = d === 2 ? '重ねてお詫び申し上げます。今後ともよろしくお願い申し上げます。' : '重ねてお詫び申し上げます。';
  }

  return compose([[opener(input.relation, r, d)], [intro, core, reasonLine, future], [closing]]);
}
