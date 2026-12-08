import { CONTEXT_LABELS, getCategory } from "@/lib/categories";
import { formatDuration, formatHHMM, minutesOfDay } from "@/lib/time";

export interface EntryRow {
  id: string;
  category: string;
  minutes: number;
  startedAt: Date;
  context: keyof typeof CONTEXT_LABELS;
  createdBy: "CHILD" | "PARENT";
}

export function EntryList({ entries, action }: { entries: EntryRow[]; action?: (e: EntryRow) => React.ReactNode }): JSX.Element {
  if (!entries.length) return <p className="text-sm text-ink-faint">Keine Einträge.</p>;
  return (
    <ul className="flex flex-col divide-y divide-line">
      {entries.map((e) => {
        const c = getCategory(e.category);
        return (
          <li key={e.id} className="flex items-center gap-2 py-1.5 text-sm">
            <span className="h-6 w-1 shrink-0 rounded-full" style={{ background: `rgb(var(${c.color}))` }} />
            <span className="w-10 shrink-0 tabular text-xs text-ink-muted xs:w-11">{formatHHMM(minutesOfDay(e.startedAt))}</span>
            <span className="min-w-0 flex-1 break-words">
              {c.icon} {c.label}
              {e.context !== "NORMAL" ? <span className="text-xs text-ink-muted"> · {CONTEXT_LABELS[e.context]}</span> : null}
              {e.createdBy === "PARENT" ? <span className="text-xs text-ink-muted"> · Eltern</span> : null}
            </span>
            <span className="tabular font-semibold">{formatDuration(e.minutes)}</span>
            {action ? action(e) : null}
          </li>
        );
      })}
    </ul>
  );
}
