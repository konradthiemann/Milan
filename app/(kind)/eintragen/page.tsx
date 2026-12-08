import { addEntry } from "@/app/actions";
import { CategoryPicker } from "@/components/CategoryPicker";
import { Flash, type FlashParams } from "@/components/Flash";
import { MinuteSlider } from "@/components/MinuteSlider";
import { SubmitButton } from "@/components/SubmitButton";
import { CATEGORIES, CONTEXT_LABELS } from "@/lib/categories";
import { prisma } from "@/lib/prisma";
import { addDays, dayKey, formatHHMM, minutesOfDay } from "@/lib/time";

const KINDS = Object.fromEntries(CATEGORIES.map((c) => [c.key, c.kind]));

export default async function AddEntryPage({ searchParams }: { searchParams: FlashParams }): Promise<JSX.Element> {
  const now = new Date();
  const today = dayKey(now);
  const sick = await prisma.dayMark.findUnique({ where: { day_kind: { day: today, kind: "SICK" } } });
  const disabled: Record<string, string> = sick ? { switch: "Krank: heute kein Zocken" } : {};
  const defaultStart = formatHHMM(Math.max(0, minutesOfDay(now) - 30));

  return (
    <>
      <h1 className="h1">Zeit eintragen</h1>
      <Flash {...searchParams} />
      {sick ? <p className="text-xs text-warning">🤒 Du bist heute krank – kein Zocken.</p> : null}
      <form action={addEntry} className="flex flex-col gap-3">
        <div>
          <span className="label">Was hast du gemacht?</span>
          <CategoryPicker disabled={disabled} />
        </div>

        <div>
          <span className="label">Wie lange?</span>
          <MinuteSlider kinds={KINDS} max={180} />
        </div>

        <div className="grid grid-cols-1 gap-2 xs:grid-cols-2">
          <div>
            <label className="label" htmlFor="day">Tag</label>
            <select id="day" name="day" className="field" defaultValue={today}>
              <option value={today}>Heute</option>
              <option value={addDays(today, -1)}>Gestern</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="time">Angefangen um</label>
            <input id="time" name="time" type="time" className="field" defaultValue={defaultStart} required />
          </div>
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
          <SubmitButton className="w-full">✓ Eintragen</SubmitButton>
        </div>
      </form>
    </>
  );
}
