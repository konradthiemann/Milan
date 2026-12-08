import { addDayMarks, deleteDayMark } from "@/app/eltern/actions";
import { Flash, type FlashParams } from "@/components/Flash";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { collectViolations, categoryTotalsByWeek, insights, lastWeeks, screenByHour, screenByWeekday, weekChain } from "@/lib/analytics";
import { CATEGORIES } from "@/lib/categories";
import { loadRuleData } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { addDays, dayKey, formatDayShort, formatDuration, weekdayShort } from "@/lib/time";

const WEEKS = 8;

export default async function ParentDashboard({ searchParams }: { searchParams: FlashParams }): Promise<JSX.Element> {
  const now = new Date();
  const today = dayKey(now);
  const [data, todayMarks] = await Promise.all([loadRuleData(today), prisma.dayMark.findMany({ where: { day: today } })]);
  const sickToday = todayMarks.find((m) => m.kind === "SICK");
  const pauseToday = todayMarks.find((m) => m.kind === "MEDIA_PAUSE");
  const weeks = lastWeeks(today, WEEKS);
  const days30 = Array.from({ length: 30 }, (_, i) => addDays(today, -29 + i));
  const totals = categoryTotalsByWeek(data.entries, weeks);
  const chain = weekChain(today, data, WEEKS);
  const byWeekday = screenByWeekday(data.entries, days30);
  const byHour = screenByHour(data.entries, days30);
  const violations = collectViolations(days30, now, data);
  const tips = insights({ weeks: chain, byWeekday, byHour, violations, dailyLimit: data.settings.dailyScreenMin });

  const maxWeek = Math.max(60, ...totals.map((t) => Object.values(t.totals).reduce((a, b) => a + b, 0)));
  const maxWd = Math.max(1, ...byWeekday, data.settings.dailyScreenMin);
  const maxHour = Math.max(1, ...byHour);
  const yesterday = addDays(today, -1);
  const yesterdayViolations = violations.filter((v) => v.day === yesterday);

  return (
    <>
      <Flash {...searchParams} />
      <section className="card flex flex-col gap-2">
        <h2 className="h2">Heute</h2>
        <QuickMark today={today} label="🤒 Krank" activeText="Heute krank – kein Zocken" mark={sickToday} kind="SICK" />
        <QuickMark today={today} label="⛔ Medienpause" activeText="Heute Medienpause" mark={pauseToday} kind="MEDIA_PAUSE" />
        <p className="text-[0.6875rem] text-ink-muted">Mehrere Tage oder Schulfrei: Kalender → Besondere Tage.</p>
      </section>

      {yesterdayViolations.length ? (
        <Notice tone="danger">
          Gestern {yesterdayViolations.length} Regelverstoß(e) — Regel: heute Medienpause. → Kalender/Strafen
        </Notice>
      ) : null}

      <section className="card">
        <h2 className="h2 mb-2">Erkenntnisse (30 Tage)</h2>
        <ul className="flex flex-col gap-1 text-sm">
          {tips.map((t) => (
            <li key={t.text} className={t.tone === "warning" ? "text-warning" : t.tone === "ok" ? "text-ok" : ""}>
              • {t.text}
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2 className="h2 mb-2">Wochen nach Kategorie</h2>
        <div className="flex h-40 items-end gap-1 xs:gap-1.5">
          {totals.map((w) => (
            <div key={w.weekStart} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
              <div className="flex w-full flex-col-reverse overflow-hidden rounded-t" style={{ height: `${(Object.values(w.totals).reduce((a, b) => a + b, 0) / maxWeek) * 100}%` }}>
                {CATEGORIES.map((c) =>
                  w.totals[c.key] ? (
                    <div key={c.key} title={`${c.label}: ${formatDuration(w.totals[c.key])}`} style={{ flexGrow: w.totals[c.key], background: `rgb(var(${c.color}))` }} />
                  ) : null
                )}
              </div>
              <span className="mt-1 text-[0.625rem] text-ink-muted">{w.weekStart.slice(8, 10)}.{w.weekStart.slice(5, 7)}</span>
            </div>
          ))}
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
          {CATEGORIES.map((c) => (
            <li key={c.key} className="flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: `rgb(var(${c.color}))` }} />
              {c.label}
            </li>
          ))}
        </ul>
      </section>

      <section className="card overflow-x-auto">
        <h2 className="h2 mb-2">Wochenbilanz</h2>
        <table className="w-full text-left text-xs tabular">
          <thead className="text-ink-muted">
            <tr>
              <th className="py-1">Woche</th>
              <th>📺 Ist/Budget</th>
              <th>📖 Ist/Ziel</th>
              <th>⚽ Ist/Ziel</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {[...chain].reverse().map((w) => (
              <tr key={w.weekStart}>
                <td className="py-1">{formatDayShort(w.weekStart)}</td>
                <td className={w.screenUsed > w.budget ? "font-bold text-danger" : ""}>
                  {w.screenUsed}/{w.budget}
                  {w.budget < data.settings.weeklyScreenMin ? " ↓" : ""}
                </td>
                <td className={w.missedReading ? "text-warning" : "text-ok"}>
                  {w.readingDone}/{w.readingGoal}
                </td>
                <td className={w.missedSport ? "text-warning" : "text-ok"}>
                  {w.sportDone}/{w.sportGoal}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-1 text-[0.6875rem] text-ink-muted">Minuten. ↓ = gekürzt (verfehlte Ziele oder Strafe). Aktuelle Woche läuft noch.</p>
      </section>

      <section className="card">
        <h2 className="h2 mb-2">Ø Bildschirm je Wochentag (30 Tage)</h2>
        <div className="flex h-28 items-end gap-1 xs:gap-2">
          {byWeekday.map((v, i) => (
            <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
              <span className="text-[0.625rem] tabular text-ink-muted">{v}</span>
              <div className="w-full rounded-t" style={{ height: `${(v / maxWd) * 100}%`, background: v > data.settings.dailyScreenMin ? "rgb(var(--danger))" : "rgb(var(--brand))" }} />
              <span className="mt-1 text-[0.625rem]">{weekdayShort(i + 1)}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2 className="h2 mb-2">Bildschirm nach Uhrzeit (30 Tage)</h2>
        <div className="flex h-20 items-end gap-px">
          {byHour.map((v, h) => (
            <div key={h} className="flex-1 rounded-t bg-brand" style={{ height: `${(v / maxHour) * 100}%`, opacity: v ? 1 : 0.15, minHeight: 2 }} title={`${h} Uhr: ${v} min`} />
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[0.625rem] text-ink-muted">
          <span>0</span>
          <span>6</span>
          <span>12</span>
          <span>18</span>
          <span>24</span>
        </div>
      </section>

      <section className="card">
        <h2 className="h2 mb-2">Regelverstöße (30 Tage)</h2>
        {violations.length === 0 ? <p className="text-sm text-ok">Keine 🎉</p> : null}
        <ul className="flex flex-col gap-1 text-sm">
          {[...violations].reverse().map((v, i) => (
            <li key={i}>
              <span className="font-semibold">{formatDayShort(v.day)}</span> · {v.rule}: <span className="text-ink-muted">{v.detail}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function QuickMark({
  today,
  label,
  activeText,
  mark,
  kind
}: {
  today: string;
  label: string;
  activeText: string;
  mark: { id: string } | undefined;
  kind: "SICK" | "MEDIA_PAUSE";
}): JSX.Element {
  if (mark) {
    return (
      <form action={deleteDayMark} className="flex flex-wrap items-center justify-between gap-2">
        <input type="hidden" name="id" value={mark.id} />
        <input type="hidden" name="redirectTo" value="/eltern" />
        <span className="text-sm font-semibold text-warning">{activeText}</span>
        <SubmitButton variant="secondary" className="min-h-[2.25rem] px-2 text-xs">
          Aufheben
        </SubmitButton>
      </form>
    );
  }
  return (
    <form action={addDayMarks}>
      <input type="hidden" name="redirectTo" value="/eltern" />
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="from" value={today} />
      <SubmitButton variant="secondary" className="w-full">
        {label}: heute eintragen
      </SubmitButton>
    </form>
  );
}
