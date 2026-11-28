import { Fragment } from 'react';
import type { StyleId } from '../types';

/** 送る前のメッセージを、チャットの吹き出しとして見せる */
export function MessageBubble({ text, tone }: { text: string; tone: StyleId }) {
  // 「（理由）」などの書き換え箇所を目立たせる
  const parts = text.split(/(（[^）]+）)/);
  return (
    <div className={`bubble bubble-${tone}`}>
      <p className="bubble-text">
        {parts.map((part, i) =>
          /^（[^）]+）$/.test(part) ? (
            <mark key={i} className="placeholder">
              {part}
            </mark>
          ) : (
            <Fragment key={i}>{part}</Fragment>
          ),
        )}
      </p>
    </div>
  );
}
