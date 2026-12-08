import { formatDuration } from "@/lib/time";

interface ProgressProps {
  label: string;
  icon?: string;
  value: number;
  max: number;
  /** CSS-Variable, z. B. "--c-reading" */
  color?: string;
  /** "limit": voll = schlecht (rot), "goal": voll = gut (gruen) */
  mode?: "limit" | "goal";
  hint?: string;
}

export function Progress({ label, icon, value, max, color = "--brand", mode = "goal", hint }: ProgressProps): JSX.Element {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : value > 0 ? 100 : 0;
  const over = mode === "limit" && value > max;
  const done = mode === "goal" && value >= max;
  const fill = over ? "var(--danger)" : `var(${color})`;
  return (
    <div>
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-2">
        <span className="text-sm font-bold">
          {icon ? <span className="mr-1">{icon}</span> : null}
          {label}
        </span>
        <span className={`tabular whitespace-nowrap text-xs ${over ? "font-bold text-danger" : done ? "font-bold text-ok" : "text-ink-muted"}`}>
          {formatDuration(value)} / {formatDuration(max)}
          {done ? " ✓" : ""}
        </span>
      </div>
      <div className="h-3.5 overflow-hidden rounded-full border-2 border-edge bg-surface-2">
        <div
          className={`h-full ${pct < 100 ? "border-r-2 border-edge" : ""}`}
          style={{ width: `${pct}%`, background: `rgb(${fill})`, display: pct > 0 ? undefined : "none" }}
        />
      </div>
      {hint ? <p className="mt-1 text-xs text-ink-muted">{hint}</p> : null}
    </div>
  );
}
