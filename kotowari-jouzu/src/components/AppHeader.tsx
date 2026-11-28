import { Check } from 'lucide-react';
import { STEP_LABELS } from '../data/options';
import type { StepIndex } from '../types';
import { LogoMark } from './Logo';

interface Props {
  step: StepIndex;
  /** 戻れる一番先のステップ */
  maxReached: StepIndex;
  onJump: (step: StepIndex) => void;
  onHome: () => void;
}

export function AppHeader({ step, maxReached, onJump, onHome }: Props) {
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <button type="button" className="brand" onClick={onHome} aria-label="ことわり上手 ホームへ戻る">
          <LogoMark size={30} />
          <span className="brand-name">ことわり上手</span>
        </button>

        <nav className="progress" aria-label="進行状況">
          <p className="progress-count">
            <span className="progress-count-word">ステップ </span>
            <strong>{step + 1}</strong> / {STEP_LABELS.length}
          </p>
          <ol className="progress-list">
            {STEP_LABELS.map((label, i) => {
              const state = i < step ? 'done' : i === step ? 'current' : 'todo';
              const canJump = i !== step && i <= maxReached;
              return (
                <li key={label} className={`progress-item is-${state}`}>
                  <button
                    type="button"
                    className="progress-dot"
                    onClick={() => onJump(i as StepIndex)}
                    disabled={!canJump}
                    aria-current={state === 'current' ? 'step' : undefined}
                    aria-label={`${i + 1}. ${label}${state === 'done' ? '（完了）' : ''}`}
                  >
                    {state === 'done' ? <Check size={14} strokeWidth={3} aria-hidden /> : i + 1}
                  </button>
                  <span className="progress-label">{label}</span>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
    </header>
  );
}
