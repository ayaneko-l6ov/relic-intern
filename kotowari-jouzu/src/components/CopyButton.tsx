import { Check, Copy } from 'lucide-react';
import { useClipboard } from '../hooks/useClipboard';

interface Props {
  text: string;
  variant?: 'primary' | 'soft';
  disabled?: boolean;
}

export function CopyButton({ text, variant = 'primary', disabled }: Props) {
  const { status, copy } = useClipboard();
  const copied = status === 'copied';
  return (
    <button
      type="button"
      className={`btn btn-${variant} copy-btn${copied ? ' is-copied' : ''}`}
      onClick={() => copy(text)}
      disabled={disabled || !text.trim()}
    >
      {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
      <span aria-live="polite">
        {copied ? 'コピーしました！' : status === 'failed' ? 'コピーできませんでした' : 'コピーする'}
      </span>
    </button>
  );
}
