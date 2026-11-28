import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';

interface Props {
  onBack: () => void;
  onNext?: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  hint?: ReactNode;
}

/** 画面下部の「戻る / 次へ」 */
export function StepNav({ onBack, onNext, nextLabel = '次へ', nextDisabled, hint }: Props) {
  return (
    <div className={`step-nav${onNext ? ' has-next' : ''}`}>
      {hint && <p className="step-nav-hint">{hint}</p>}
      <div className="step-nav-buttons">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          <ArrowLeft size={18} aria-hidden />
          戻る
        </button>
        {onNext && (
          <button type="button" className="btn btn-primary btn-next" onClick={onNext} disabled={nextDisabled}>
            {nextLabel}
          </button>
        )}
      </div>
    </div>
  );
}
