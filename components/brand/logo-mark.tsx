/** Brand mark (shop awning over a chat bubble). Decorative: pair it with the visible brand name. */
export function LogoMark({
  size = 36,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{ flex: "none" }}
    >
      <defs>
        <linearGradient id="lm-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6d28d9" />
          <stop offset=".55" stopColor="#9333ea" />
          <stop offset="1" stopColor="#c026d3" />
        </linearGradient>
        <linearGradient id="lm-g2" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#d946ef" />
          <stop offset=".5" stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <path d="M10 8h44l4 14H6z" fill="url(#lm-g)" />
      <path d="M21 8h11v14H18zM43 8h11l4 14H46z" fill="#fff" opacity=".28" />
      <path
        d="M6 22a6.5 6.5 0 0 0 13 0 6.5 6.5 0 0 0 13 0 6.5 6.5 0 0 0 13 0 6.5 6.5 0 0 0 13 0z"
        fill="url(#lm-g)"
      />
      <path
        d="M14 34h36a5 5 0 0 1 5 5v9a5 5 0 0 1-5 5H31l-10 7v-7h-7a5 5 0 0 1-5-5v-9a5 5 0 0 1 5-5z"
        fill="url(#lm-g2)"
      />
      <circle cx="24" cy="43.5" r="2.8" fill="#fff" />
      <circle cx="32" cy="43.5" r="2.8" fill="#fff" />
      <circle cx="40" cy="43.5" r="2.8" fill="#fff" />
    </svg>
  );
}
