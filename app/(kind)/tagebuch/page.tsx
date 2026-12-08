import { saveDiary } from "@/app/actions";
import { Flash, type FlashParams } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { prisma } from "@/lib/prisma";
import { dayKey, formatDayShort } from "@/lib/time";

export default async function DiaryPage({ searchParams }: { searchParams: FlashParams }): Promise<JSX.Element> {
  const today = dayKey(new Date());
  const entries = await prisma.diaryEntry.findMany({ orderBy: { day: "desc" }, take: 10 });
  const current = entries.find((e) => e.day === today);
  return (
    <>
      <h1 className="h1">Tagebuch</h1>
      <Flash {...searchParams} />
      <form action={saveDiary} className="card flex flex-col gap-2">
        <input type="hidden" name="day" value={today} />
        <label className="label" htmlFor="text">Heute · Was hast du geschaut/gespielt? Wie war&apos;s?</label>
        <textarea id="text" name="text" rows={6} defaultValue={current?.text ?? ""} className="field py-2" />
        <SubmitButton>Speichern</SubmitButton>
      </form>
      {entries.filter((e) => e.day !== today).map((e) => (
        <section key={e.id} className="card">
          <h2 className="text-xs font-bold text-ink-muted">{formatDayShort(e.day)}</h2>
          <p className="whitespace-pre-wrap text-sm">{e.text}</p>
        </section>
      ))}
    </>
  );
}
