import { addEvent, addSlots, deleteEvent, deleteSlot, saveCalendarFeeds, setEventKind, syncCalendarNow } from "@/app/eltern/actions";
import { EventRow } from "@/components/EventRow";
import { DayMarkForm } from "@/components/DayMarkForm";
import { DayMarkList } from "@/components/DayMarkList";
import { Flash, type FlashParams } from "@/components/Flash";
import { ScheduleTable } from "@/components/ScheduleTable";
import { SubmitButton } from "@/components/SubmitButton";
import { EVENT_KINDS, type EventKind } from "@/lib/calendar";
import { getSyncState, icsFeeds } from "@/lib/calendarSync";
import { prisma } from "@/lib/prisma";
import { addDays, dayKey, formatDayShort, formatHHMM, minutesOfDay, weekdayShort } from "@/lib/time";

const SOURCE_LABEL = { MANUAL: "von Hand", ICS: "Kalender-Abo", API: "API" } as const;

export default async function ParentCalendarPage({ searchParams }: { searchParams: FlashParams }): Promise<JSX.Element> {
  const today = dayKey(new Date());
  const [slots, marks, events, sync, feeds, activeFeeds] = await Promise.all([
    prisma.scheduleSlot.findMany({ orderBy: [{ weekday: "asc" }, { start: "asc" }] }),
    prisma.dayMark.findMany({ where: { day: { gte: addDays(today, -14) } }, orderBy: { day: "asc" } }),
    prisma.calendarEvent.findMany({
      where: { endDay: { gte: today }, day: { lte: addDays(today, 60) } },
      orderBy: [{ day: "asc" }, { allDay: "desc" }, { start: "asc" }]
    }),
    getSyncState(),
    prisma.calendarFeed.findMany({ orderBy: { position: "asc" } }),
    icsFeeds()
  ]);
  const hasFeed = activeFeeds.length > 0;

  return (
    <>
      <Flash {...searchParams} />

      <section className="card flex flex-col gap-2">
        <h2 className="h2">Besondere Tage (krank, Medienpause, schulfrei)</h2>
        <DayMarkForm today={today} redirectTo="/eltern/kalender" />
        <DayMarkList marks={marks} redirectTo="/eltern/kalender" />
      </section>

      <section className="card flex flex-col gap-2">
        <h2 className="h2">Termine (nächste 60 Tage)</h2>
        {hasFeed ? (
          <form action={syncCalendarNow} className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
            <span>
              Kalender-Abo:{" "}
              {sync ? (
                <span className={sync.ok ? "text-ok" : "text-danger"}>
                  {formatDayShort(dayKey(sync.lastRunAt))} {formatHHMM(minutesOfDay(sync.lastRunAt))} · {sync.message}
                </span>
              ) : (
                "noch nie synchronisiert"
              )}
            </span>
            <SubmitButton variant="secondary" className="min-h-[2.25rem] px-2 text-xs">
              🔄 Jetzt abgleichen
            </SubmitButton>
          </form>
        ) : (
          <p className="text-xs text-ink-muted">Noch kein Kalender-Link eingetragen (siehe „Kalender-Abos“ unten).</p>
        )}
        {events.length === 0 ? <p className="text-sm text-ink-faint">Keine Termine.</p> : null}
        <ul className="divide-y divide-line">
          {events.map((e) => (
            <EventRow
              key={e.id}
              event={e}
              action={
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="text-[0.625rem] text-ink-faint">
                    {formatDayShort(e.day)} · {e.calendar ?? SOURCE_LABEL[e.source]}
                  </span>
                  <div className="flex min-w-0 items-center gap-1">
                    <form action={setEventKind} className="flex min-w-0 items-center gap-1">
                      <input type="hidden" name="id" value={e.id} />
                      <select name="kind" defaultValue={e.kind} className="min-w-0 max-w-full rounded border border-line bg-surface text-xs" aria-label="Art">
                        {(Object.keys(EVENT_KINDS) as EventKind[]).map((k) => (
                          <option key={k} value={k}>
                            {EVENT_KINDS[k].icon} {EVENT_KINDS[k].label}
                          </option>
                        ))}
                      </select>
                      <button type="submit" className="text-xs text-brand underline">
                        OK
                      </button>
                    </form>
                    <form action={deleteEvent}>
                      <input type="hidden" name="id" value={e.id} />
                      <button type="submit" className="px-1 text-danger" aria-label="Löschen">
                        ✕
                      </button>
                    </form>
                  </div>
                </div>
              }
            />
          ))}
        </ul>
        <p className="text-[0.6875rem] text-ink-muted">
          Gelöschte Termine aus dem Kalender-Abo kommen beim nächsten Abgleich wieder — dort im iCloud-Kalender löschen.
        </p>
      </section>

      <form action={saveCalendarFeeds} className="card flex flex-col gap-2">
        <h2 className="h2">Kalender-Abos</h2>
        <p className="text-xs text-ink-muted">
          iCloud: Kalender-App → Kalender teilen → „Öffentlicher Kalender“ an → Link kopieren und hier einfügen. Leer lassen = nicht
          abonniert.
        </p>
        {feeds.map((f) => (
          <label key={f.id} className="text-xs text-ink-muted">
            {f.name}
            <input
              name={`feed-${f.id}`}
              type="text"
              inputMode="url"
              defaultValue={f.url}
              placeholder="webcal://p…-caldav.icloud.com/…"
              className="field"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
        ))}
        <SubmitButton>Speichern & abgleichen</SubmitButton>
      </form>

      <form action={addEvent} className="card flex flex-col gap-2">
        <h2 className="h2">Termin eintragen</h2>
        <input name="title" placeholder="z. B. Sebastian bei uns" className="field" required aria-label="Titel" />
        <div className="grid grid-cols-1 gap-2 xs:grid-cols-2">
          <label className="text-xs text-ink-muted">
            Tag
            <input name="day" type="date" className="field" defaultValue={today} required />
          </label>
          <label className="text-xs text-ink-muted">
            Bis (mehrtägig, optional)
            <input name="endDay" type="date" className="field" />
          </label>
          <label className="text-xs text-ink-muted">
            Von
            <input name="start" type="time" className="field" defaultValue="15:00" />
          </label>
          <label className="text-xs text-ink-muted">
            Bis
            <input name="end" type="time" className="field" defaultValue="17:00" />
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="allDay" className="h-5 w-5" /> Ganztägig
        </label>
        <select name="kind" className="field" defaultValue="AUTO" aria-label="Art">
          <option value="AUTO">Art automatisch erkennen</option>
          {(Object.keys(EVENT_KINDS) as EventKind[]).map((k) => (
            <option key={k} value={k}>
              {EVENT_KINDS[k].icon} {EVENT_KINDS[k].label}
            </option>
          ))}
        </select>
        <p className="text-[0.6875rem] text-ink-muted">
          🏠 Verabredung bei uns → max. 30 min Bildschirm · 🚲 bei Freunden → max. 1 h · 🏖️ Ferien → keine Schulzeiten · 🏀 Sport → mit einem Tipp als Sportzeit eintragbar
        </p>
        <SubmitButton>Termin speichern</SubmitButton>
      </form>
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

    </>
  );
}
