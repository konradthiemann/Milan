import { addDayMarks, addPenalty, deletePenalty } from "@/app/eltern/actions";
import { DayMarkList } from "@/components/DayMarkList";
import { Flash, type FlashParams } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { collectViolations } from "@/lib/analytics";
import { loadRuleData } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { addDays, dayKey, formatDayShort, weekStart } from "@/lib/time";

export default async function PenaltiesPage({ searchParams }: { searchParams: FlashParams }): Promise<JSX.Element> {
  const now = new Date();
  const today = dayKey(now);
  const data = await loadRuleData(today);
  const recentDays = Array.from({ length: 7 }, (_, i) => addDays(today, -6 + i));
  const violations = collectViolations(recentDays, now, data);
  const [penalties, pauses] = await Promise.all([
    prisma.penalty.findMany({ where: { weekStart: { gte: addDays(weekStart(today), -56) } }, orderBy: { createdAt: "desc" } }),
    prisma.dayMark.findMany({ where: { kind: "MEDIA_PAUSE", day: { gte: addDays(today, -28) } }, orderBy: { day: "desc" } })
  ]);
  const pausedDays = new Set(pauses.map((p) => p.day));

  return (
    <>
      <Flash {...searchParams} />

      <section className="card flex flex-col gap-2">
        <h2 className="h2">Verstöße letzte 7 Tage</h2>
        {violations.length === 0 ? <p className="text-sm text-ok">Keine 🎉</p> : null}
        <ul className="flex flex-col divide-y divide-line text-sm">
          {violations.map((v, i) => {
            const next = addDays(v.day, 1);
            return (
              <li key={i} className="flex items-center gap-2 py-1">
                <span className="flex-1">
                  <b>{formatDayShort(v.day)}</b> · {v.rule}
                  <span className="block text-xs text-ink-muted">{v.detail}</span>
                </span>
                {pausedDays.has(next) ? (
                  <span className="text-xs text-ok">Pause {formatDayShort(next)} ✓</span>
                ) : (
                  <form action={addDayMarks}>
                    <input type="hidden" name="from" value={next} />
                    <input type="hidden" name="kind" value="MEDIA_PAUSE" />
                    <input type="hidden" name="note" value={v.rule} />
                    <input type="hidden" name="redirectTo" value="/eltern/strafen" />
                    <SubmitButton variant="secondary" className="min-h-[2.25rem] px-2 text-xs">
                      ⛔ Pause {formatDayShort(next)}
                    </SubmitButton>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <form action={addPenalty} className="card flex flex-col gap-2">
        <h2 className="h2">Wochen-Medienzeit kürzen</h2>
        <div className="grid grid-cols-1 gap-2 xs:grid-cols-2">
          <input name="minutes" type="number" min={1} max={3000} defaultValue={60} className="field" required aria-label="Minuten" />
          <input name="day" type="date" defaultValue={today} className="field" required aria-label="Woche (beliebiger Tag)" />
          <input name="reason" placeholder="Grund" className="field xs:col-span-2" required aria-label="Grund" />
        </div>
        <SubmitButton>Kürzen</SubmitButton>
      </form>

      <section className="card">
        <h2 className="h2 mb-1">Kürzungen</h2>
        {penalties.length === 0 ? <p className="text-sm text-ink-faint">Keine.</p> : null}
        <ul className="flex flex-col divide-y divide-line text-sm">
          {penalties.map((p) => (
            <li key={p.id} className="flex items-center gap-2 py-1">
              <span className="w-24 shrink-0 text-ink-muted">Wo. {formatDayShort(p.weekStart)}</span>
              <span className="flex-1">
                −{p.minutes} min · {p.reason}
              </span>
              <form action={deletePenalty}>
                <input type="hidden" name="id" value={p.id} />
                <button type="submit" className="px-2 text-danger" aria-label="Löschen">
                  ✕
                </button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2 className="h2 mb-1">Medienpausen</h2>
        <DayMarkList marks={pauses} redirectTo="/eltern/strafen" />
      </section>
    </>
  );
}
