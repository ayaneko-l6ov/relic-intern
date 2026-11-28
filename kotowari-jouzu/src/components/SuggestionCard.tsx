import { PenLine } from 'lucide-react';
import { STYLE_LABELS } from '../data/options';
import type { Suggestion } from '../types';
import { CopyButton } from './CopyButton';
import { MessageBubble } from './MessageBubble';

interface Props {
  suggestion: Suggestion;
  onEdit: () => void;
}

export function SuggestionCard({ suggestion, onEdit }: Props) {
  const { label, note } = STYLE_LABELS[suggestion.style];
  return (
    <article className={`suggestion suggestion-${suggestion.style}`}>
      <header className="suggestion-head">
        <h2>{label}</h2>
        <p>{note}</p>
      </header>
      <MessageBubble text={suggestion.text} tone={suggestion.style} />
      {suggestion.hasPlaceholder && (
        <p className="placeholder-note">（　）の部分は、あなたの言葉に書き換えてから送ってください。</p>
      )}
      <div className="suggestion-actions">
        <CopyButton text={suggestion.text} />
        <button type="button" className="btn btn-soft" onClick={onEdit}>
          <PenLine size={18} aria-hidden />
          編集・調整する
        </button>
      </div>
    </article>
  );
}
