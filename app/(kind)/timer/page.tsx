import { cancelSession, pauseSession, resumeSession, startSession, stopSession } from "@/app/actions";
import { CategoryPicker } from "@/components/CategoryPicker";
import { Flash, type FlashParams } from "@/components/Flash";
import { MinuteSlider } from "@/components/MinuteSlider";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { TimerView } from "@/components/TimerView";
import { CATEGORIES, CONTEXT_LABELS, getCategory } from "@/lib/categories";
import { loadTodayStatus } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { canStart, TIMER_GRACE_SECONDS } from "@/lib/rules";

const KINDS = Object.fromEntries(CATEGORIES.map((c) => [c.key, c.kind]));

export default async function TimerPage({ searchParams }: { searchParams: FlashParams }): Promise<JSX.Element> {
  const session = await prisma.activeSession.findUnique({ where: { id: 1 } });

  if (session) {
    const cat = getCategory(session.category);
    return (
      <>
        <h1 className="h1">Timer</h1>
        <Flash {...searchParams} />
        <TimerView
          label={cat.label}
          icon={cat.icon}
          mode={session.mode === "STOPWATCH" ? "STOPWATCH" : "TIMER"}
          targetMinutes={session.targetMinutes}
          startedAt={session.startedAt.toISOString()}
          pausedAt={session.pausedAt?.toISOString() ?? null}
          pausedMs={session.pausedMs}
          serverNow={new Date().toISOString()}
          graceSeconds={TIMER_GRACE_SECONDS}
        >
          <div className="grid w-full grid-cols-2 gap-2">
            <form action={session.pausedAt ? resumeSession : pauseSession}>
              <SubmitButton variant="secondary" className="w-full">
                {session.pausedAt ? "▶ Weiter" : "⏸ Pause"}
              </SubmitButton>
            </form>
            <form action={stopSession}>
              <SubmitButton className="w-full">⏹ Stopp</SubmitButton>
            </form>
          </div>
        </TimerView>
        <form action={cancelSession} className="text-center">
          <button type="submit" className="text-xs text-ink-muted underline">
            Verwerfen (nicht speichern)
          </button>
        </form>
      </>
    );
  }

  const now = new Date();
  const { status } = await loadTodayStatus(now);
  const disabled: Record<string, string> = {};
  for (const c of CATEGORIES) {
    const check = canStart(c.key, status, now);
    if (!check.ok) disabled[c.key] = check.reason;
  }
  const firstAllowed = CATEGORIES.find((c) => !disabled[c.key])?.key;

  return (
    <>
      <h1 className="h1">Timer starten</h1>
      <Flash {...searchParams} />
      {status.screenBlockedReason ? <Notice tone="warning">📺 Bildschirm gerade nicht: {status.screenBlockedReason}</Notice> : null}
      <form action={startSession} className="timer-form flex flex-col gap-3">
        <div>
          <span className="label">Was machst du?</span>
          <CategoryPicker disabled={disabled} defaultValue={firstAllowed} />
        </div>

        <div>
          <span className="sr-only">Art</span>
          <div className="grid grid-cols-2 gap-2">
            {[
              { v: "TIMER", l: "⏳ Timer" },
              { v: "STOPWATCH", l: "⏱️ Stoppuhr" }
            ].map((m, i) => (
              <label key={m.v}>
                <input type="radio" name="mode" value={m.v} defaultChecked={i === 0} className="peer sr-only" />
                <span className="choice min-h-[2.25rem] text-sm xs:min-h-[2.75rem]">
                  {m.l}
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="timer-only">
          <span className="label">Wie lange?</span>
          <MinuteSlider kinds={KINDS} screenMax={status.screenBlockedReason ? null : status.maxScreenStartMinutes} max={120} />
        </div>

        <details className="rounded-field border border-line bg-surface px-2.5 py-1.5 text-sm">
          <summary className="cursor-pointer font-bold text-ink-muted">Verabredung oder Sportspiel?</summary>
          <label className="label mt-2" htmlFor="context">
            Situation (nur Bildschirm)
          </label>
          <select id="context" name="context" className="field" defaultValue="NORMAL">
            {(["NORMAL", "PLAYDATE_HOME", "AT_FRIENDS", "SPORT_EVENT"] as const).map((k) => (
              <option key={k} value={k}>
                {CONTEXT_LABELS[k]}
              </option>
            ))}
          </select>
        </details>

        <div className="action-bar">
          <SubmitButton className="w-full">▶ Los geht&apos;s!</SubmitButton>
        </div>
      </form>
    </>
  );
}
