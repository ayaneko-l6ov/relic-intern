/** 吹き出しの中に小さな花びらを置いたロゴマーク */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className="logo-mark">
      <path
        d="M20 4c9.4 0 16 6 16 13.6S29.4 31.2 20 31.2c-1.6 0-3.1-.2-4.5-.5L8.6 35c-.8.5-1.8-.2-1.5-1.1l1.6-5.4C5.8 25.9 4 22 4 17.6 4 10 10.6 4 20 4Z"
        fill="var(--lavender-200)"
      />
      <path
        d="M20 11.5c1.7-2.4 6-1.6 6 1.8 0 3.3-4 5.6-6 7.2-2-1.6-6-3.9-6-7.2 0-3.4 4.3-4.2 6-1.8Z"
        fill="var(--pink-400)"
      />
    </svg>
  );
}
