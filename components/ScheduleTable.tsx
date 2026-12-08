import { weekdayShort } from "@/lib/time";

export interface SlotRow {
  id: string;
  weekday: number;
  kind: "SCHOOL" | "SLEEP";
  start: string;
  end: string;
}

export function ScheduleTable({ slots, action }: { slots: SlotRow[]; action?: (s: SlotRow) => React.ReactNode }): JSX.Element {
  return (
    <ul className="flex flex-col divide-y divide-line text-sm">
      {[1, 2, 3, 4, 5, 6, 7].map((wd) => {
        const list = slots.filter((s) => s.weekday === wd);
        return (
          <li key={wd} className="flex gap-2 py-1.5">
            <span className="w-7 shrink-0 font-bold">{weekdayShort(wd)}</span>
            <div className="flex flex-1 flex-wrap gap-1">
              {list.length === 0 ? <span className="text-ink-faint">—</span> : null}
              {list.map((s) => (
                <span key={s.id} className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-xs">
                  {s.kind === "SCHOOL" ? "🏫" : "🌙"} {s.start}–{s.end}
                  {action ? action(s) : null}
                </span>
              ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
