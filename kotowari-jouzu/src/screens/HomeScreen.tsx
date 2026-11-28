import { PURPOSES } from '../data/options';
import type { PurposeId } from '../types';
import { LogoMark } from '../components/Logo';

interface Props {
  selected?: PurposeId;
  onSelect: (id: PurposeId) => void;
}

export function HomeScreen({ selected, onSelect }: Props) {
  return (
    <section className="screen home">
      <div className="home-hero">
        <div className="home-brand">
          <LogoMark size={44} />
          <div>
            <p className="home-app-name">ことわり上手</p>
            <p className="home-catch">言いにくい気持ちを、相手に合わせて伝えるコミュニケーションアシスタント</p>
          </div>
        </div>
        <h1 className="home-question" tabIndex={-1} data-step-heading>
          今日はどんなことを
          <br />
          伝えたいですか？
        </h1>
      </div>

      <ul className="purpose-list">
        {PURPOSES.map(({ id, label, description, icon: Icon }) => (
          <li key={id}>
            <button
              type="button"
              className={`purpose-card purpose-${id}${selected === id ? ' is-selected' : ''}`}
              onClick={() => onSelect(id)}
            >
              <span className="purpose-icon">
                <Icon size={28} strokeWidth={1.8} aria-hidden />
              </span>
              <span className="purpose-text">
                <span className="purpose-label">{label}</span>
                <span className="purpose-desc">{description}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="home-note">3つの質問に答えるだけで、送れる文章ができあがります。</p>
    </section>
  );
}
