import { EventRow } from "@/components/EventRow";
import { ScheduleTable } from "@/components/ScheduleTable";
import { eventsOnDay } from "@/lib/calendar";
import { maybeSyncInBackground } from "@/lib/calendarSync";
import { getSettings } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { addDays, dayKey, formatDayShort } from "@/lib/time";

const MARK_LABEL = { SICK: "🤒 Krank", MEDIA_PAUSE: "⛔ Medienpause", NO_SCHOOL: "🏖️ Schulfrei" } as const;
const DAYS = 21;

export default async function CalendarPage(): Promise<JSX.Element> {
  await maybeSyncInBackground();
  const today = dayKey(new Date());
  const last = addDays(today, DAYS - 1);
  const [slots, marks, events, settings] = await Promise.all([
    prisma.scheduleSlot.findMany({ orderBy: [{ weekday: "asc" }, { start: "asc" }] }),
    prisma.dayMark.findMany({ where: { day: { gte: today, lte: last } }, orderBy: { day: "asc" } }),
    prisma.calendarEvent.findMany({
      where: { day: { lte: last }, endDay: { gte: today } },
      orderBy: [{ allDay: "desc" }, { start: "asc" }]
    }),
    getSettings()
  ]);
  const days = Array.from({ length: DAYS }, (_, i) => addDays(today, i)).filter(
    (d) => eventsOnDay(events, d).length > 0 || marks.some((m) => m.day === d)
  );

  return (
    <>
      <h1 className="h1">Kalender</h1>
      {days.length === 0 ? <p className="text-sm text-ink-faint">Keine Termine in den nächsten 3 Wochen.</p> : null}
      {days.map((d) => (
        <section key={d} className="card py-2">
          <h2 className="text-xs font-bold uppercase text-ink-muted">
            {d === today ? "Heute" : d === addDays(today, 1) ? "Morgen" : formatDayShort(d)}
          </h2>
          <ul className="divide-y divide-line">
            {marks
              .filter((m) => m.day === d)
              .map((m) => (
                <li key={m.id} className="py-1 text-sm">
                  {MARK_LABEL[m.kind]}
                  {m.note ? <span className="text-ink-muted"> · {m.note}</span> : null}
                </li>
              ))}
            {eventsOnDay(events, d).map((e) => (
              <EventRow key={e.id} event={e} day={d} />
            ))}
          </ul>
        </section>
      ))}

      <section className="card">
        <h2 className="h2 mb-1">Wochenplan</h2>
        <ScheduleTable slots={slots} />
        <p className="mt-2 text-xs text-ink-muted">
          🏫 Schule (danach {settings.afterSchoolBlockMin} min keine Medien) · 🌙 Schlafen–Aufstehen (davor {settings.beforeBedBlockMin} min, danach{" "}
          {settings.afterWakeBlockMin} min keine Medien)
        </p>
      </section>
    </>
  );
}
