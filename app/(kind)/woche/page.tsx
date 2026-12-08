import Link from "next/link";

import { EntryList } from "@/components/EntryList";
import { Progress } from "@/components/Progress";
import { loadRuleData } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { computeDayStatus } from "@/lib/rules";
import { addDays, dayKey, formatDayShort, isDayKey, weekDays, weekStart } from "@/lib/time";

export default async function WeekPage({ searchParams }: { searchParams: { w?: string } }): Promise<JSX.Element> {
  const now = new Date();
  const today = dayKey(now);
  const ws = searchParams.w && isDayKey(searchParams.w) ? weekStart(searchParams.w) : weekStart(today);
  const days = weekDays(ws);
  const data = await loadRuleData(days[6] < today ? days[6] : today);
  const entries = await prisma.entry.findMany({ where: { day: { in: days } }, orderBy: { startedAt: "asc" } });
  const statuses = days.map((d) => computeDayStatus(d, now, data));
  const week = statuses[0].week;

  return (
    <>
      <header className="flex items-center justify-between">
        <Link href={`/woche?w=${addDays(ws, -7)}`} className="btn-secondary h-[2.5rem] min-h-0 w-[2.5rem] shrink-0 px-0 text-lg" aria-label="Vorherige Woche">
          ‹
        </Link>
        <h1 className="text-center text-base font-black leading-tight">
          {formatDayShort(days[0])} – {formatDayShort(days[6])}
        </h1>
        {ws < weekStart(today) ? (
          <Link href={`/woche?w=${addDays(ws, 7)}`} className="btn-secondary h-[2.5rem] min-h-0 w-[2.5rem] shrink-0 px-0 text-lg" aria-label="Nächste Woche">
            ›
          </Link>
        ) : (
          <span className="w-[2.5rem] shrink-0" />
        )}
      </header>

      {/* Die laufende Woche steht schon auf „Heute“ – hier nur für vergangene Wochen. */}
      {ws < weekStart(today) ? (
        <section className="card flex flex-col gap-3">
          <Progress label="Bildschirm" icon="📺" value={week.screenUsed} max={week.budget} mode="limit" color="--c-streaming" />
          <Progress label="Lesen" icon="📖" value={week.readingDone} max={week.readingGoal} color="--c-reading" />
          <Progress label="Sport" icon="⚽" value={week.sportDone} max={week.sportGoal} color="--c-sport" />
        </section>
      ) : null}

      {days.filter((d) => d <= today).reverse().map((d, i) => {
        const status = statuses[days.indexOf(d)];
        const list = entries.filter((e) => e.day === d);
        return (
          <section key={d} className="card">
            <div className="mb-1 flex items-baseline justify-between">
              <h2 className="text-sm font-bold">{i === 0 && d === today ? "Heute" : formatDayShort(d)}</h2>
              <span className={`tabular text-xs ${status.dayUsed > status.dailyLimit ? "font-bold text-danger" : "text-ink-muted"}`}>
                📺 {status.dayUsed}/{status.dailyLimit} min
                {status.isSick ? " · 🤒" : ""}
                {status.isMediaPause ? " · ⛔" : ""}
              </span>
            </div>
            <EntryList entries={list} />
            {status.violations.length ? (
              <ul className="mt-1 text-xs text-danger">
                {status.violations.map((v, j) => (
                  <li key={j}>⚠️ {v.rule}: {v.detail}</li>
                ))}
              </ul>
            ) : null}
          </section>
        );
      })}
    </>
  );
}
