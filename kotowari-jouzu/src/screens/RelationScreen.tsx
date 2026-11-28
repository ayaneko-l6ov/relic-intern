import { Check } from 'lucide-react';
import { RELATIONS } from '../data/options';
import type { RelationId } from '../types';
import { StepNav } from '../components/StepNav';
import { StepTitle } from '../components/StepTitle';

const TONE_NOTE: Record<RelationId, string> = {
  friend: '親しみのある、くだけた言葉で考えます',
  family: '気をつかいすぎない、身近な言葉で考えます',
  senior: '「です・ます」を使った、礼儀正しい言葉で考えます',
  boss: 'ビジネスの場にふさわしい敬語で考えます',
  colleague: '「です・ます」を基本に、ほどよい距離感で考えます',
  client: '「お世話になっております」から始まる、改まった敬語で考えます',
  other: '誰に送っても失礼にならない「です・ます」で考えます',
};

interface Props {
  selected?: RelationId;
  onSelect: (id: RelationId) => void;
  onBack: () => void;
  onNext: () => void;
}

export function RelationScreen({ selected, onSelect, onBack, onNext }: Props) {
  return (
    <section className="screen">
      <StepTitle title="誰に伝えますか？" lead="相手に合わせて、言葉づかいや距離感を変えます。" />

      <div className="relation-grid" role="radiogroup" aria-label="伝える相手">
        {RELATIONS.map(({ id, label, icon: Icon }) => {
          const active = selected === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              className={`relation-tile${active ? ' is-selected' : ''}`}
              onClick={() => onSelect(id)}
            >
              {active && (
                <span className="tile-check" aria-hidden>
                  <Check size={14} strokeWidth={3} />
                </span>
              )}
              <Icon size={26} strokeWidth={1.8} aria-hidden />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <p className={`tone-note${selected ? ' is-visible' : ''}`} aria-live="polite">
        {selected ? TONE_NOTE[selected] : '相手を1つ選んでください'}
      </p>

      <StepNav onBack={onBack} onNext={onNext} nextDisabled={!selected} />
    </section>
  );
}
