import { EVENT_KINDS, type EventKind } from "@/lib/calendar";
import { formatDayShort } from "@/lib/time";

export interface EventRowData {
  id: string;
  title: string;
  day: string;
  endDay: string;
  start: string | null;
  end: string | null;
  allDay: boolean;
  kind: EventKind;
}

/** Zeitangabe eines Termins relativ zum angezeigten Tag. */
export function eventTime(e: EventRowData, day?: string): string {
  if (e.allDay) {
    return e.endDay > e.day ? `bis ${formatDayShort(e.endDay)}` : "ganztags";
  }
  if (day && e.day < day) return `bis ${e.end}`;
  if (e.endDay > e.day) return `ab ${e.start}`;
  return `${e.start}–${e.end}`;
}

export function EventRow({ event, day, action }: { event: EventRowData; day?: string; action?: React.ReactNode }): JSX.Element {
  const kind = EVENT_KINDS[event.kind];
  return (
    <li className="flex flex-wrap items-start gap-x-2 gap-y-1 py-1 text-sm">
      <span aria-hidden className="leading-5">{kind.icon}</span>
      <span className="min-w-0 flex-1 break-words leading-5">
        {event.title}
        <span className="block text-xs text-ink-muted">
          {eventTime(event, day)} · {kind.label}
        </span>
      </span>
      {action && <div className="w-full min-w-0 pl-6">{action}</div>}
    </li>
  );
}
