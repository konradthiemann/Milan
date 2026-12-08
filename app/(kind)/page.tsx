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
import { screenSignal, type SignalLevel } from "@/lib/rules";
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
  const signal = screenSignal(status);
  const tone = SIGNAL_STYLE[signal.level];

  return (
    <>
      <header className="flex flex-wrap items-baseline justify-between gap-x-2">
        <h1 className="h1">Hallo {account?.childName ?? "Milan"}</h1>
        <span className="text-xs text-ink-muted">
          {weekdayLong(weekday(status.day))}, {formatHHMM(nowMin)}
        </span>
      </header>
      <Flash {...searchParams} />

      {status.isSick ? <Notice tone="info">🤒 Gute Besserung! Heute kein Zocken auf der Switch.</Notice> : null}

      <section className={`rounded-card border-2 p-2.5 xs:p-3 ${tone.box}`} aria-live="polite">
        <div className="flex flex-col items-center gap-2 text-center xs:flex-row xs:gap-3 xs:text-left">
          <Ring value={status.remaining} max={Math.max(status.dailyLimit, 1)} color={tone.ring} size={104}>
            <span className="tabular text-[1.75rem] font-black leading-none">{status.remaining}</span>
            <span className="text-[0.6875rem] font-bold text-ink-muted">min übrig</span>
          </Ring>
          <div className="flex min-w-0 flex-col items-center gap-1 xs:items-start">
            <TrafficLight level={signal.level} />
            <p className={`text-xl font-black leading-tight ${tone.text}`}>{signal.title}</p>
            <p className="text-sm font-bold">{signal.detail}</p>
            {signal.level === "go" && status.nextBlock ? (
              <p className="text-xs text-ink-muted">
                Bis {formatHHMM(status.nextBlock.from)} ({status.nextBlock.reason})
              </p>
            ) : null}
          </div>
        </div>
        <p className="mt-2 border-t border-ink/10 pt-1.5 text-center text-xs text-ink-muted xs:text-left">
          Bildschirm heute: {formatDuration(status.dayUsed)} von {formatDuration(status.dailyLimit)}
          {status.limitReason !== "Tageslimit" ? ` · ${status.limitReason}` : ""}
        </p>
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
        <Progress label="Bildschirm" icon="📺" value={week.screenUsed} max={week.budget} mode="limit" color="--c-streaming" />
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
      <aside className="flex gap-2 rounded-card bg-brand-soft px-3 py-2 text-sm">
        <span aria-hidden>💡</span>
        <p>
          <span className="font-extrabold">Tipp: </span>
          {tipForDay(status.day)}
        </p>
      </aside>
    </>
  );
}

const SIGNAL_STYLE: Record<SignalLevel, { box: string; ring: string; text: string }> = {
  go: { box: "border-ok-strong bg-ok-soft", ring: "--ok-strong", text: "text-ok" },
  wait: { box: "border-warning-strong bg-warning-soft", ring: "--warning-strong", text: "text-warning" },
  stop: { box: "border-danger-strong bg-danger-soft", ring: "--danger-strong", text: "text-danger" }
};

/** Kleine Ampel: das aktive Licht leuchtet, die anderen sind blass. */
function TrafficLight({ level }: { level: SignalLevel }): JSX.Element {
  const lamps: { l: SignalLevel; on: string }[] = [
    { l: "stop", on: "bg-danger-strong" },
    { l: "wait", on: "bg-warning-strong" },
    { l: "go", on: "bg-ok-strong" }
  ];
  return (
    <span className="inline-flex gap-1 rounded-full bg-ink px-1.5 py-1" aria-hidden>
      {lamps.map((x) => (
        <span key={x.l} className={`h-2.5 w-2.5 rounded-full ${x.l === level ? x.on : "bg-white/20"}`} />
      ))}
    </span>
  );
}
