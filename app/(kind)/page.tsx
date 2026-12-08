import Link from "next/link";

import { logSportFromEvent } from "@/app/actions";
import { EventRow } from "@/components/EventRow";
import { Flash, type FlashParams } from "@/components/Flash";
import { Notice } from "@/components/Notice";
import { Progress } from "@/components/Progress";
import { Ring } from "@/components/Ring";
import { getOrBootstrapAccount } from "@/lib/account";
import { eventsOnDay } from "@/lib/calendar";
import { maybeSyncInBackground } from "@/lib/calendarSync";
import { loadTodayStatus } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { tipForDay } from "@/lib/tips";
import { addDays, formatDuration, formatHHMM, minutesOfDay, parseHHMM, weekday, weekdayLong } from "@/lib/time";

export default async function TodayPage({ searchParams }: { searchParams: FlashParams }): Promise<JSX.Element> {
  const now = new Date();
  const [{ status }, account] = await Promise.all([loadTodayStatus(now), getOrBootstrapAccount()]);
  await maybeSyncInBackground();
  const yesterday = addDays(status.day, -1);
  const [diary, events] = await Promise.all([
    prisma.diaryEntry.findUnique({ where: { day: status.day } }),
    prisma.calendarEvent.findMany({
      where: { day: { lte: status.day }, endDay: { gte: yesterday } },
      orderBy: [{ allDay: "desc" }, { start: "asc" }],
      include: { entries: { select: { id: true } } }
    })
  ]);
  const todayEvents = eventsOnDay(events, status.day);
  // Beendete Sport-Termine (heute/gestern), die noch nicht als Sport eingetragen sind.
  const nowMinutes = minutesOfDay(now);
  const sportToLog = events.filter(
    (e) =>
      e.kind === "SPORT" &&
      !e.allDay &&
      e.end &&
      e.entries.length === 0 &&
      e.endDay === e.day &&
      (e.day === yesterday || (e.day === status.day && parseHHMM(e.end) <= nowMinutes))
  );
  const week = status.week;
  const nowMin = minutesOfDay(now);
  const blocked = Boolean(status.screenBlockedReason);
  // Rot nur, wenn das Limit aufgebraucht ist. Eine Sperrzeit ist kein Fehler – dann grau.
  const ringColor = status.remaining <= 0 ? "--danger" : blocked ? "--ink-faint" : status.remaining <= 15 ? "--c-sport" : "--brand";

  return (
    <>
      <header className="flex flex-wrap items-baseline justify-between gap-x-2">
        <h1 className="h1">Hallo {account?.childName ?? "Milan"} 👋</h1>
        <span className="text-xs text-ink-muted">
          {weekdayLong(weekday(status.day))}, {formatHHMM(nowMin)}
        </span>
      </header>
      <Flash {...searchParams} />

      {status.isSick ? <Notice tone="warning">🤒 Gute Besserung! Heute kein Zocken.</Notice> : null}
      {status.isMediaPause ? <Notice tone="danger">⛔ Heute ist Medienpause.</Notice> : null}

      <section className="card flex flex-col items-center gap-2 text-center xs:flex-row xs:gap-3 xs:text-left">
        <Ring value={status.remaining} max={Math.max(status.dailyLimit, 1)} color={ringColor} size={112}>
          <span className="tabular text-[1.75rem] font-black leading-none">{status.remaining}</span>
          <span className="text-[0.6875rem] font-bold text-ink-muted">min übrig</span>
        </Ring>
        <div className="flex min-w-0 flex-col gap-0.5 xs:gap-1">
          <span className="text-sm font-extrabold">Bildschirm heute</span>
          <span className="tabular text-sm">
            {formatDuration(status.dayUsed)} von {formatDuration(status.dailyLimit)}
          </span>
          {status.dayUsed > status.dailyLimit ? (
            <span className="text-xs font-bold text-danger">{formatDuration(status.dayUsed - status.dailyLimit)} über dem Limit!</span>
          ) : null}
          {status.limitReason !== "Tageslimit" ? (
            <span className="text-xs text-ink-muted">Limit: {status.limitReason}</span>
          ) : null}
          {blocked ? (
            <span className="text-sm font-extrabold text-warning">⏸️ {status.screenBlockedReason}</span>
          ) : (
            <span className="text-sm font-extrabold text-ok">✅ Du darfst jetzt</span>
          )}
          {!blocked && status.nextBlock ? (
            <span className="text-xs text-ink-muted">
              Ab {formatHHMM(status.nextBlock.from)}: {status.nextBlock.reason}
            </span>
          ) : null}
        </div>
      </section>

      {sportToLog.map((e) => (
        <form key={e.id} action={logSportFromEvent}>
          <input type="hidden" name="eventId" value={e.id} />
          <button type="submit" className="btn-secondary w-full border-ok/40 bg-ok-soft">
            ⚽ {e.title.trim()} als Sport eintragen
          </button>
        </form>
      ))}

      {todayEvents.length ? (
        <section className="card py-2">
          <h2 className="h2">Heute</h2>
          <ul className="divide-y divide-line">
            {todayEvents.map((e) => (
              <EventRow key={e.id} event={e} day={status.day} />
            ))}
          </ul>
        </section>
      ) : null}

      <section className="card flex flex-col gap-2 xs:gap-3">
        <h2 className="h2">Diese Woche</h2>
        <Progress label="Bildschirm" icon="📺" value={week.screenUsed} max={week.budget} mode="limit" color="--brand" />
        {week.reductionReasons.length || week.manualPenalty ? (
          <p className="-mt-2 text-xs text-warning">
            Gekürzt: {[...week.reductionReasons, ...week.penaltyReasons].join(", ")}
          </p>
        ) : null}
        <Progress label="Lesen" icon="📖" value={week.readingDone} max={week.readingGoal} color="--c-reading" />
        <Progress label="Sport" icon="⚽" value={week.sportDone} max={week.sportGoal} color="--c-sport" />
      </section>

      {status.audioBreakUntil ? (
        <Notice tone="warning">🎧 Hörpause bis {formatHHMM(minutesOfDay(status.audioBreakUntil))}</Notice>
      ) : status.audioStreakMinutes > 0 ? (
        <Notice tone="info">🎧 Schon {status.audioStreakMinutes} min am Stück gehört.</Notice>
      ) : null}

      {status.diaryRequired && !diary ? (
        <Link href="/tagebuch" className="block">
          <Notice tone="info">📓 Heute war Medientag — Tagebuch schreiben!</Notice>
        </Link>
      ) : null}
      <aside className="flex gap-2 rounded-card border-2 border-dashed border-ink-faint px-3 py-2 text-sm">
        <span aria-hidden>💡</span>
        <p>
          <span className="font-extrabold">Tipp: </span>
          {tipForDay(status.day)}
        </p>
      </aside>
    </>
  );
}
