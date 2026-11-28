import { RotateCcw } from 'lucide-react';
import { feelingLabel, purposeLabel, relationLabel } from '../data/options';
import type { GenerationResult, MessageInput, Suggestion } from '../types';
import { StepNav } from '../components/StepNav';
import { StepTitle } from '../components/StepTitle';
import { SuggestionCard } from '../components/SuggestionCard';

interface Props {
  input: MessageInput;
  result?: GenerationResult;
  loading: boolean;
  onEdit: (s: Suggestion) => void;
  onBack: () => void;
  onRestart: () => void;
}

export function ResultScreen({ input, result, loading, onEdit, onBack, onRestart }: Props) {
  if (loading || !result) {
    return (
      <section className="screen">
        <div className="thinking" role="status">
          <span className="thinking-dots" aria-hidden>
            <i />
            <i />
            <i />
          </span>
          <p tabIndex={-1} data-step-heading>
            あなたに合った伝え方を考えています
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="screen">
      <StepTitle title="あなたに合った伝え方を考えました！" lead="そのまま送るならコピー、言い回しを変えたいときは「編集・調整する」へ。" />

      <div className="summary">
        <p className="summary-row">
          <span className="chip chip-strong">{purposeLabel(input.purpose)}</span>
          <span className="chip chip-strong">{relationLabel(input.relation)}</span>
          {input.feelings.map((f) => (
            <span key={f} className="chip">
              {feelingLabel(f)}
            </span>
          ))}
        </p>
        {result.source === 'ai' && (
          <p className="summary-row">
            <span className="source-badge">AIで作成</span>
            <span className="source-caption">内容に間違いがないか、送る前に確認してください。</span>
          </p>
        )}
        {result.detected.length > 0 && (
          <p className="summary-row detected">
            <span className="detected-title">入力から反映したこと</span>
            {result.detected.map((d) => (
              <span key={d.label + d.value} className="chip chip-outline">
                {d.label}：{d.value}
              </span>
            ))}
          </p>
        )}
      </div>

      {result.notice && (
        <p className="source-notice" role="status">
          {result.notice}
        </p>
      )}

      <div className="suggestion-list">
        {result.suggestions.map((s) => (
          <SuggestionCard key={s.style} suggestion={s} onEdit={() => onEdit(s)} />
        ))}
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
