import { addDayMarks } from "@/app/eltern/actions";

import { SubmitButton } from "./SubmitButton";

export function DayMarkForm({ today, redirectTo, defaultKind = "SICK" }: { today: string; redirectTo: string; defaultKind?: string }): JSX.Element {
  return (
    <form action={addDayMarks} className="flex flex-col gap-2">
      <input type="hidden" name="redirectTo" value={redirectTo} />
      <div className="grid grid-cols-1 gap-2 xs:grid-cols-2">
        <select name="kind" className="field xs:col-span-2" defaultValue={defaultKind} aria-label="Art">
          <option value="SICK">🤒 Krank</option>
          <option value="MEDIA_PAUSE">⛔ Medienpause</option>
          <option value="NO_SCHOOL">🏖️ Schulfrei / Ferien</option>
        </select>
        <label className="text-xs text-ink-muted">
          Von
          <input name="from" type="date" className="field" defaultValue={today} required />
        </label>
        <label className="text-xs text-ink-muted">
          Bis (optional)
          <input name="to" type="date" className="field" />
        </label>
        <input name="note" placeholder="Notiz (optional)" className="field xs:col-span-2" aria-label="Notiz" />
      </div>
      <SubmitButton>Eintragen</SubmitButton>
    </form>
  );
}
