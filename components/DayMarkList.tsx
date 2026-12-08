import { deleteDayMark } from "@/app/eltern/actions";
import { formatDayShort } from "@/lib/time";

const LABEL = { SICK: "🤒 Krank", MEDIA_PAUSE: "⛔ Medienpause", NO_SCHOOL: "🏖️ Schulfrei" } as const;

export interface MarkRow {
  id: string;
  day: string;
  kind: keyof typeof LABEL;
  note: string | null;
}

export function DayMarkList({ marks, redirectTo }: { marks: MarkRow[]; redirectTo: string }): JSX.Element {
  if (!marks.length) return <p className="text-sm text-ink-faint">Keine.</p>;
  return (
    <ul className="flex flex-col divide-y divide-line text-sm">
      {marks.map((m) => (
        <li key={m.id} className="flex items-center gap-2 py-1">
          <span className="w-20 shrink-0 text-ink-muted">{formatDayShort(m.day)}</span>
          <span className="flex-1">
            {LABEL[m.kind]}
            {m.note ? <span className="text-ink-muted"> · {m.note}</span> : null}
          </span>
          <form action={deleteDayMark}>
            <input type="hidden" name="id" value={m.id} />
            <input type="hidden" name="redirectTo" value={redirectTo} />
            <button type="submit" className="px-2 text-danger" aria-label="Löschen">
              ✕
            </button>
          </form>
        </li>
      ))}
    </ul>
  );
}
