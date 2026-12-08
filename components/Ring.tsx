interface RingProps {
  value: number;
  max: number;
  size?: number;
  children?: React.ReactNode;
  /** Farbe des Rings als CSS-Variable, z. B. "--brand" */
  color?: string;
}

/**
 * Leichter SVG-Ring im Sticker-Look: dicker Balken mit Kontur, keine
 * Animation (schont schwache Geräte).
 */
export function Ring({ value, max, size = 132, children, color = "--brand" }: RingProps): JSX.Element {
  const stroke = 16;
  const r = (size - stroke) / 2 - 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const mid = size / 2;
  return (
    <div className="relative shrink-0" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}>
      <svg width="100%" height="100%" viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle cx={mid} cy={mid} r={r} fill="none" stroke="rgb(var(--edge))" strokeWidth={stroke + 4} />
        <circle cx={mid} cy={mid} r={r} fill="none" stroke="rgb(var(--surface-2))" strokeWidth={stroke} />
        {pct > 0 ? (
          <circle
            cx={mid}
            cy={mid}
            r={r}
            fill="none"
            stroke={`rgb(var(${color}))`}
            strokeWidth={stroke}
            strokeDasharray={`${c * pct} ${c}`}
            transform={`rotate(-90 ${mid} ${mid})`}
          />
        ) : null}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}
