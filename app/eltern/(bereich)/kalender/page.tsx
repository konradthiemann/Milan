import { addSlots, deleteSlot } from "@/app/eltern/actions";
import { DayMarkForm } from "@/components/DayMarkForm";
import { DayMarkList } from "@/components/DayMarkList";
import { Flash, type FlashParams } from "@/components/Flash";
import { ScheduleTable } from "@/components/ScheduleTable";
import { SubmitButton } from "@/components/SubmitButton";
import { prisma } from "@/lib/prisma";
import { addDays, dayKey, weekdayShort } from "@/lib/time";

export default async function ParentCalendarPage({ searchParams }: { searchParams: FlashParams }): Promise<JSX.Element> {
  const today = dayKey(new Date());
  const [slots, marks] = await Promise.all([
    prisma.scheduleSlot.findMany({ orderBy: [{ weekday: "asc" }, { start: "asc" }] }),
    prisma.dayMark.findMany({ where: { day: { gte: addDays(today, -14) } }, orderBy: { day: "asc" } })
  ]);

  return (
    <>
      <Flash {...searchParams} />
      <section className="card">
        <h2 className="h2 mb-1">Wochenplan</h2>
        <ScheduleTable
          slots={slots}
          action={(s) => (
            <form action={deleteSlot} className="inline">
              <input type="hidden" name="id" value={s.id} />
              <button type="submit" className="text-danger" aria-label="Löschen">
                ✕
              </button>
            </form>
          )}
        />
      </section>

      <form action={addSlots} className="card flex flex-col gap-2">
        <h2 className="h2">Zeiten hinzufügen</h2>
        <div className="grid grid-cols-7 gap-1">
          {[1, 2, 3, 4, 5, 6, 7].map((wd) => (
            <label key={wd}>
              <input type="checkbox" name="weekday" value={wd} defaultChecked={wd <= 5} className="peer sr-only" />
              <span className="flex min-h-[2.5rem] items-center justify-center rounded-field border-2 border-line text-xs font-bold peer-checked:border-brand peer-checked:bg-brand-soft">
                {weekdayShort(wd)}
              </span>
            </label>
          ))}
        </div>
        <select name="kind" className="field" defaultValue="SCHOOL" aria-label="Art">
          <option value="SCHOOL">🏫 Schule (Beginn–Ende)</option>
          <option value="SLEEP">🌙 Schlafen (Schlafenszeit–Aufstehen am Folgetag)</option>
        </select>
        <div className="grid grid-cols-1 gap-2 xs:grid-cols-2">
          <input name="start" type="time" className="field" defaultValue="08:00" required aria-label="Beginn" />
          <input name="end" type="time" className="field" defaultValue="13:00" required aria-label="Ende" />
        </div>
        <p className="text-xs text-ink-muted">Schlafen ersetzt die bisherige Schlafenszeit der gewählten Tage.</p>
        <SubmitButton>Hinzufügen</SubmitButton>
      </form>

      <section className="card flex flex-col gap-2">
        <h2 className="h2">Besondere Tage</h2>
        <DayMarkForm today={today} redirectTo="/eltern/kalender" />
        <DayMarkList marks={marks} redirectTo="/eltern/kalender" />
      </section>
    </>
  );
}
