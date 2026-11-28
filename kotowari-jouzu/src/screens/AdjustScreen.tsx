import { Feather, RotateCcw, Scissors, Sparkles, Undo2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { STYLE_LABELS } from '../data/options';
import type { AdjustAction, Suggestion } from '../types';
import { CopyButton } from '../components/CopyButton';
import { StepNav } from '../components/StepNav';
import { StepTitle } from '../components/StepTitle';

const ACTIONS: { id: AdjustAction; label: string; icon: LucideIcon; limit: string }[] = [
  { id: 'softer', label: 'もう少し柔らかくする', icon: Feather, limit: 'これ以上は柔らかくできません' },
  { id: 'politer', label: 'もっと丁寧にする', icon: Sparkles, limit: 'これ以上は丁寧にできません' },
  { id: 'shorter', label: '短くする', icon: Scissors, limit: 'これ以上は短くできません' },
];

interface Props {
  suggestion: Suggestion;
  text: string;
  edited: boolean;
  busy: boolean;
  /** AIが使えず定型文に切り替えたときなどのお知らせ */
  notice?: string;
  canUndo: boolean;
  canAdjust: (action: AdjustAction) => boolean;
  onText: (text: string) => void;
  onAdjust: (action: AdjustAction) => void;
  onUndo: () => void;
  onBack: () => void;
  onRestart: () => void;
}

export function AdjustScreen(props: Props) {
  const { suggestion, text, edited, busy, notice, canUndo, canAdjust, onText, onAdjust, onUndo, onBack, onRestart } = props;
  const ref = useRef<HTMLTextAreaElement>(null);

  // 文章の長さに合わせて入力欄の高さを変える
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [text]);

  return (
    <section className="screen">
      <StepTitle title="自分らしく整えましょう" lead="文章は直接書き換えられます。ボタンで言い回しを調整することもできます。" />

      <div className={`editor editor-${suggestion.style}${busy ? ' is-busy' : ''}`}>
        <div className="editor-head">
          <span className="editor-style">{STYLE_LABELS[suggestion.style].label}</span>
          {suggestion.source === 'ai' && <span className="source-badge">AIで作成</span>}
          {edited && <span className="editor-badge">編集中</span>}
        </div>
        <label htmlFor="editor-text" className="sr-only">
          送る文章
        </label>
        <textarea id="editor-text" ref={ref} value={text} onChange={(e) => onText(e.target.value)} />
        <div className="editor-foot">
          <span>{text.length}文字</span>
        </div>
      </div>

      <div className="adjust-buttons">
        {ACTIONS.map(({ id, label, icon: Icon, limit }) => {
          const ok = canAdjust(id);
          return (
            <button key={id} type="button" className="btn btn-chip" onClick={() => onAdjust(id)} disabled={!ok || busy} title={ok ? undefined : limit}>
              <Icon size={17} aria-hidden />
              {label}
            </button>
          );
        })}
        <button type="button" className="btn btn-chip btn-chip-quiet" onClick={onUndo} disabled={!canUndo || busy}>
          <Undo2 size={17} aria-hidden />
          元に戻す
        </button>
      </div>
      {notice && (
        <p className="source-notice" role="status">
          {notice}
        </p>
      )}
      {edited && (
        <p className="adjust-note">
          {suggestion.source === 'ai'
            ? '調整ボタンを押すと、書き換えた文章をもとにAIが言い回しを整えます。「元に戻す」でいつでも戻せます。'
            : '調整ボタンを押すと、書き換えた部分も新しい文章に置き換わります。「元に戻す」でいつでも戻せます。'}
        </p>
      )}

      <div className="copy-area">
        <CopyButton text={text} />
      </div>

      <StepNav onBack={onBack} />
      <div className="restart-row">
        <button type="button" className="text-btn" onClick={onRestart}>
          <RotateCcw size={16} aria-hidden />
          最初からやり直す
        </button>
      </div>
    </section>
  );
}
