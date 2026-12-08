import Link from "next/link";

import { Flash, type FlashParams } from "@/components/Flash";
import { Notice } from "@/components/Notice";
import { Progress } from "@/components/Progress";
import { Ring } from "@/components/Ring";
import { getOrBootstrapAccount } from "@/lib/account";
import { loadTodayStatus } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { formatDuration, formatHHMM, minutesOfDay, weekday, weekdayLong } from "@/lib/time";

export default async function TodayPage({ searchParams }: { searchParams: FlashParams }): Promise<JSX.Element> {
  const now = new Date();
  const [{ status }, account] = await Promise.all([loadTodayStatus(now), getOrBootstrapAccount()]);
  const diary = await prisma.diaryEntry.findUnique({ where: { day: status.day } });
  const week = status.week;
  const nowMin = minutesOfDay(now);
  const upcoming = status.windows.filter((w) => w.to > nowMin);
  const blocked = Boolean(status.screenBlockedReason);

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
        <Ring value={status.remaining} max={Math.max(status.dailyLimit, 1)} danger={blocked} size={112}>
          <span className="tabular text-2xl font-bold leading-none">{status.remaining}</span>
          <span className="text-[0.6875rem] text-ink-muted">min übrig</span>
        </Ring>
        <div className="flex min-w-0 flex-col gap-0.5 xs:gap-1">
          <span className="text-xs font-semibold uppercase text-ink-muted">Bildschirm heute</span>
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
            <span className="text-sm font-semibold text-danger">🚫 {status.screenBlockedReason}</span>
          ) : (
            <span className="text-sm font-semibold text-ok">✅ Du darfst jetzt</span>
          )}
          {!blocked && status.nextBlock ? (
            <span className="text-xs text-ink-muted">
              Ab {formatHHMM(status.nextBlock.from)}: {status.nextBlock.reason}
            </span>
          ) : null}
        </div>
      </section>

      <div className="grid grid-cols-2 gap-2">
        <Link href="/timer" className="btn-primary">
          ⏱️ Timer
        </Link>
        <Link href="/eintragen" className="btn-secondary">
          ➕ Eintragen
        </Link>
      </div>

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

      {upcoming.length ? (
        <section className="card">
          <h2 className="h2 mb-2">Sperrzeiten heute</h2>
          <ul className="flex flex-col gap-1 text-sm">
            {upcoming.map((w) => (
              <li key={`${w.from}-${w.reason}`} className="flex flex-wrap justify-between gap-x-2">
                <span>{w.reason}</span>
                <span className="tabular whitespace-nowrap text-ink-muted">
                  {formatHHMM(w.from)}–{w.to >= 1440 ? "24:00" : formatHHMM(w.to)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
