export function BrandMark({ size = 25 }) {
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="12" stroke="currentColor" strokeWidth="1.5" opacity=".32" />
      <path d="M16 4a12 12 0 0 0 0 24 15.5 15.5 0 0 1 0-24Z" fill="currentColor" />
    </svg>
  );
}

export default function Brand() {
  return (
    <div className="brand">
      <BrandMark />
      <span className="brand-name">月余</span>
    </div>
  );
}
