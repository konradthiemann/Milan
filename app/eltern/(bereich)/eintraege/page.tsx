import { deleteEntry, parentAddEntry } from "@/app/eltern/actions";
import { EntryList } from "@/components/EntryList";
import { Flash, type FlashParams } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { CATEGORIES, CONTEXT_LABELS } from "@/lib/categories";
import { prisma } from "@/lib/prisma";
import { addDays, dayKey, formatDayShort } from "@/lib/time";

export default async function ParentEntriesPage({ searchParams }: { searchParams: FlashParams }): Promise<JSX.Element> {
  const today = dayKey(new Date());
  const entries = await prisma.entry.findMany({
    where: { day: { gte: addDays(today, -21) } },
    orderBy: { startedAt: "desc" }
  });
  const days = [...new Set(entries.map((e) => e.day))];

  return (
    <>
      <Flash {...searchParams} />
      <form action={parentAddEntry} className="card flex flex-col gap-2">
        <h2 className="h2">Eintrag hinzufügen (z. B. gemeinsame Zeit)</h2>
        <div className="grid grid-cols-1 gap-2 xs:grid-cols-2">
          <select name="category" className="field" defaultValue="streaming" aria-label="Kategorie">
            {CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.icon} {c.label}
              </option>
            ))}
          </select>
          <select name="context" className="field" defaultValue="JOINT" aria-label="Situation">
            {Object.entries(CONTEXT_LABELS).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
          <input name="day" type="date" className="field" defaultValue={today} max={today} required aria-label="Tag" />
          <input name="time" type="time" className="field" defaultValue="18:00" required aria-label="Beginn" />
          <input name="minutes" type="number" min={1} max={720} placeholder="Minuten" className="field" required aria-label="Minuten" />
          <input name="note" placeholder="Notiz (optional)" className="field" aria-label="Notiz" />
        </div>
        <SubmitButton>Hinzufügen</SubmitButton>
      </form>

      {days.map((d) => (
        <section key={d} className="card">
          <h2 className="mb-1 text-sm font-bold">{formatDayShort(d)}</h2>
          <EntryList
            entries={entries.filter((e) => e.day === d)}
            action={(e) => (
              <form action={deleteEntry}>
                <input type="hidden" name="id" value={e.id} />
                <button type="submit" className="px-2 text-danger" aria-label="Löschen">
                  ✕
                </button>
              </form>
            )}
          />
        </section>
      ))}
      {days.length === 0 ? <p className="text-sm text-ink-faint">Noch keine Einträge in den letzten 3 Wochen.</p> : null}
    </>
  );
}
