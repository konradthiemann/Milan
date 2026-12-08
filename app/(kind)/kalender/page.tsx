import { ScheduleTable } from "@/components/ScheduleTable";
import { getSettings } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { addDays, dayKey, formatDayShort } from "@/lib/time";

const MARK_LABEL = { SICK: "🤒 Krank", MEDIA_PAUSE: "⛔ Medienpause", NO_SCHOOL: "🏖️ Schulfrei" } as const;

export default async function CalendarPage(): Promise<JSX.Element> {
  const today = dayKey(new Date());
  const [slots, marks, settings] = await Promise.all([
    prisma.scheduleSlot.findMany({ orderBy: [{ weekday: "asc" }, { start: "asc" }] }),
    prisma.dayMark.findMany({ where: { day: { gte: today, lte: addDays(today, 30) } }, orderBy: { day: "asc" } }),
    getSettings()
  ]);
  return (
    <>
      <h1 className="h1">Kalender</h1>
      <section className="card">
        <h2 className="h2 mb-1">Wochenplan</h2>
        <ScheduleTable slots={slots} />
        <p className="mt-2 text-xs text-ink-muted">
          🏫 Schule (danach {settings.afterSchoolBlockMin} min keine Medien) · 🌙 Schlafen–Aufstehen (davor {settings.beforeBedBlockMin} min, danach{" "}
          {settings.afterWakeBlockMin} min keine Medien)
        </p>
      </section>
      <section className="card">
        <h2 className="h2 mb-1">Besondere Tage</h2>
        {marks.length === 0 ? <p className="text-sm text-ink-faint">Nichts geplant.</p> : null}
        <ul className="flex flex-col gap-1 text-sm">
          {marks.map((m) => (
            <li key={m.id} className="flex justify-between">
              <span>{MARK_LABEL[m.kind]}{m.note ? ` · ${m.note}` : ""}</span>
              <span className="text-ink-muted">{formatDayShort(m.day)}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
