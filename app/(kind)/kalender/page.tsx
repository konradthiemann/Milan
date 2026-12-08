import Link from "next/link";

import { EventRow } from "@/components/EventRow";
import { eventsOnDay } from "@/lib/calendar";
import { maybeSyncInBackground } from "@/lib/calendarSync";
import { prisma } from "@/lib/prisma";
import { addDays, dayKey, formatDayShort, isDayKey, parseHHMM, weekday, weekdayLong } from "@/lib/time";

const MARK_LABEL = { SICK: "🤒 Krank", MEDIA_PAUSE: "⛔ Medienpause", NO_SCHOOL: "🏖️ Schulfrei" } as const;

interface PlanRow {
  key: string;
  icon: string;
  label: string;
  time: string;
  sort: number;
}

export default async function CalendarPage({ searchParams }: { searchParams: { d?: string } }): Promise<JSX.Element> {
  await maybeSyncInBackground();
  const today = dayKey(new Date());
  const day = searchParams.d && isDayKey(searchParams.d) ? searchParams.d : today;
  const wd = weekday(day);
  const prevWd = weekday(addDays(day, -1));

  const [slots, marks, events] = await Promise.all([
    prisma.scheduleSlot.findMany({ where: { weekday: { in: [wd, prevWd] } }, orderBy: { start: "asc" } }),
    prisma.dayMark.findMany({ where: { day } }),
    prisma.calendarEvent.findMany({
      where: { day: { lte: day }, endDay: { gte: day } },
      orderBy: [{ allDay: "desc" }, { start: "asc" }]
    })
  ]);
  const dayEvents = eventsOnDay(events, day);
  const noSchool = marks.some((m) => m.kind === "NO_SCHOOL" || m.kind === "SICK") || dayEvents.some((e) => e.kind === "HOLIDAY");

  // Feste Zeiten aus dem Wochenplan (Aufstehen, Schule, Schlafen)
  const plan: PlanRow[] = [];
  for (const s of slots) {
    if (s.kind === "SLEEP" && s.weekday === prevWd) {
      plan.push({ key: `wake-${s.id}`, icon: "⏰", label: "Aufstehen", time: s.end, sort: parseHHMM(s.end) });
    }
    if (s.weekday !== wd) continue;
    if (s.kind === "SCHOOL" && !noSchool) {
      plan.push({ key: s.id, icon: "🏫", label: "Schule", time: `${s.start}–${s.end}`, sort: parseHHMM(s.start) });
    }
    if (s.kind === "SLEEP") {
      plan.push({ key: s.id, icon: "🌙", label: "Schlafenszeit", time: s.start, sort: parseHHMM(s.start) });
    }
  }

  const allDay = dayEvents.filter((e) => e.allDay || e.day < day);
  const timed = dayEvents.filter((e) => !e.allDay && e.day === day);
  const rows = [
    ...plan.map((p) => ({ sort: p.sort, node: <PlanItem key={p.key} row={p} /> })),
    ...timed.map((e) => ({ sort: e.start ? parseHHMM(e.start) : 0, node: <EventRow key={e.id} event={e} day={day} /> }))
  ].sort((a, b) => a.sort - b.sort);

  const label = day === today ? "Heute" : day === addDays(today, 1) ? "Morgen" : day === addDays(today, -1) ? "Gestern" : null;

  return (
    <>
      <header className="flex items-center justify-between gap-2">
        <Link href={`/kalender?d=${addDays(day, -1)}`} className="btn-secondary h-[2.5rem] min-h-0 w-[2.5rem] shrink-0 px-0 text-lg" aria-label="Vorheriger Tag">
          ‹
        </Link>
        <div className="min-w-0 text-center">
          <h1 className="h1 leading-tight">{label ?? weekdayLong(wd)}</h1>
          <p className="text-xs text-ink-muted">{label ? `${weekdayLong(wd)}, ` : ""}{formatDayShort(day).slice(3)}</p>
        </div>
        <Link href={`/kalender?d=${addDays(day, 1)}`} className="btn-secondary h-[2.5rem] min-h-0 w-[2.5rem] shrink-0 px-0 text-lg" aria-label="Nächster Tag">
          ›
        </Link>
      </header>

      {day !== today ? (
        <Link href="/kalender" className="self-center text-xs text-brand underline">
          Zurück zu heute
        </Link>
      ) : null}

      {marks.length || allDay.length ? (
        <section className="card py-2">
          <h2 className="text-sm font-extrabold">Ganzer Tag</h2>
          <ul className="divide-y divide-line">
            {marks.map((m) => (
              <li key={m.id} className="py-1 text-sm">
                {MARK_LABEL[m.kind]}
                {m.note ? <span className="text-ink-muted"> · {m.note}</span> : null}
              </li>
            ))}
            {allDay.map((e) => (
              <EventRow key={e.id} event={e} day={day} />
            ))}
          </ul>
        </section>
      ) : null}

      <section className="card py-2">
        {rows.length === 0 ? <p className="py-1 text-sm text-ink-faint">Keine Termine.</p> : null}
        <ul className="divide-y divide-line">{rows.map((r) => r.node)}</ul>
      </section>
    </>
  );
}

function PlanItem({ row }: { row: PlanRow }): JSX.Element {
  return (
    <li className="flex items-start gap-2 py-1 text-sm text-ink-muted">
      <span aria-hidden className="leading-5">{row.icon}</span>
      <span className="min-w-0 flex-1 leading-5">
        {row.label}
        <span className="block text-xs">{row.time}</span>
      </span>
    </li>
  );
}
