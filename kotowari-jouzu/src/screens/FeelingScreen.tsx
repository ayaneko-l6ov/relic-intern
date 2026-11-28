import { Check } from 'lucide-react';
import { FEELINGS, FREE_TEXT_PLACEHOLDER } from '../data/options';
import type { FeelingId, PurposeId } from '../types';
import { StepNav } from '../components/StepNav';
import { StepTitle } from '../components/StepTitle';

const MAX_LENGTH = 200;

interface Props {
  purpose: PurposeId;
  feelings: FeelingId[];
  freeText: string;
  onToggle: (id: FeelingId) => void;
  onFreeText: (text: string) => void;
  onBack: () => void;
  onNext: () => void;
}

export function FeelingScreen({ purpose, feelings, freeText, onToggle, onFreeText, onBack, onNext }: Props) {
  const options = FEELINGS[purpose];
  const example = FREE_TEXT_PLACEHOLDER[purpose].replace(/^例：/, '');

  return (
    <section className="screen">
      <StepTitle title="どんな気持ちを伝えたいですか？" lead="当てはまるものをいくつでも選べます。" />

      <div className="feeling-list" role="group" aria-label="伝えたい気持ち">
        {options.map(({ id, label }) => {
          const active = feelings.includes(id);
          return (
            <button
              key={id}
              type="button"
              role="checkbox"
              aria-checked={active}
              className={`feeling-row${active ? ' is-selected' : ''}`}
              onClick={() => onToggle(id)}
            >
              <span className="checkbox" aria-hidden>
                {active && <Check size={16} strokeWidth={3} />}
              </span>
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <div className="free-input">
        <div className="free-input-head">
          <label htmlFor="free-text">
            くわしい状況 <span className="optional">（任意）</span>
          </label>
          {!freeText && (
            <button type="button" className="text-btn" onClick={() => onFreeText(example)}>
              例文を入れてみる
            </button>
          )}
        </div>
        <textarea
          id="free-text"
          value={freeText}
          maxLength={MAX_LENGTH}
          rows={3}
          placeholder={FREE_TEXT_PLACEHOLDER[purpose]}
          onChange={(e) => onFreeText(e.target.value)}
        />
        <div className="free-input-foot">
          <span>書いた内容のうち、いつ・何の件か・あなたの理由だけを文章に使います。書いていない理由は足しません。</span>
          <span className="counter">
            {freeText.length}/{MAX_LENGTH}
          </span>
        </div>
      </div>

      <StepNav
        onBack={onBack}
        onNext={onNext}
        nextDisabled={feelings.length === 0}
        nextLabel="文章をつくる"
        hint={feelings.length === 0 ? '気持ちを1つ以上選ぶと、文章をつくれます' : undefined}
      />
    </section>
  );
}
