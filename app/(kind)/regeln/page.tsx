import { getSettings } from "@/lib/data";
import { formatDuration } from "@/lib/time";

export default async function RulesPage(): Promise<JSX.Element> {
  const s = await getSettings();
  const d = formatDuration;
  const sections: { title: string; items: string[] }[] = [
    {
      title: "📺 Bildschirm (Switch, Tablet, TV, Anton)",
      items: [
        `${d(s.weeklyScreenMin)} pro Woche, max. ${d(s.dailyScreenMin)} am Tag`,
        `Verabredung zu Hause: max. ${d(s.playdateHomeMin)}`,
        `Bei Freunden: max. ${d(s.atFriendsMin)}`,
        `Gemeinsame Medienzeit zählt nicht — an dem Tag aber nur ${d(s.jointDayExtraMin)} extra`,
        "Sportübertragungen dürfen länger gehen, zählen aber voll",
        "Krank: kein Zocken"
      ]
    },
    {
      title: "🎧 Hören",
      items: [`Unbegrenzt — aber nach ${d(s.audioBreakAfterMin)} hören ${d(s.audioBreakMin)} Pause`]
    },
    {
      title: "🚫 Keine Medien",
      items: [
        `${d(s.afterSchoolBlockMin)} nach der Schule`,
        `${d(s.beforeBedBlockMin)} vor dem Schlafengehen`,
        `${d(s.afterWakeBlockMin)} nach dem Aufstehen`,
        "beim Essen und im Bad",
        "nicht mehrere Medien gleichzeitig",
        "kein Hopping von Video zu Video, YouTube nur mit Aufsicht",
        "keine Gaming-Streams & YouTuber"
      ]
    },
    {
      title: "⚖️ Ausgleich pro Woche",
      items: [
        `${d(s.weeklySportGoalMin)} Sport & Bewegung (außer krank)`,
        `${d(s.weeklyReadingGoalMin)} lesen — gern neue Bücher`,
        "Tagebuch an Medien-Tagen",
        `Nicht geschafft? Nächste Woche ${d(s.missedGoalPenaltyMin)} weniger Medienzeit und die fehlende Zeit nachholen`
      ]
    },
    {
      title: "✋ Selbst machen",
      items: [
        "Timer selbst stellen und nach Ablauf selbst ausschalten",
        "Zeit jeden Tag eintragen",
        "Regel gebrochen → am nächsten Tag Medienpause"
      ]
    }
  ];
  return (
    <>
      <h1 className="h1">Meine Regeln</h1>
      {sections.map((sec) => (
        <section key={sec.title} className="card">
          <h2 className="mb-1 text-sm font-bold">{sec.title}</h2>
          <ul className="list-disc pl-5 text-sm">
            {sec.items.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </section>
      ))}
      <p className="text-center text-xs font-bold text-ink-muted">Ausnahme bedeutet nicht regelmäßig!</p>
    </>
  );
}
