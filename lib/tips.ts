import { parseDay } from "./time";

/**
 * Kleine Tipps für einen guten Umgang mit Medien – ruhig, ohne erhobenen
 * Zeigefinger. Jeden Tag ein anderer (gleich für den ganzen Tag).
 */
export const TIPS: readonly string[] = [
  "Erst den Timer stellen, dann anfangen – so entscheidest du, wann Schluss ist.",
  "Aufhören, wenn es gerade spannend ist, ist schwer. Genau das ist deine Superkraft.",
  "Nach dem Ausschalten: kurz bewegen, etwas trinken und aus dem Fenster in die Ferne schauen.",
  "Eine Folge, dann Pause. Nicht von Video zu Video hüpfen.",
  "Wie hast du dich nach der Medienzeit gefühlt? Das kannst du ins Tagebuch schreiben.",
  "Erst lesen oder rausgehen – dann fühlt sich die Medienzeit noch besser an.",
  "Zusammen schauen macht mehr Spaß. Frag doch mal, wer mitschaut.",
  "Nach einer Stunde Hörspiel: 15 Minuten Ohrenpause.",
  "Weißt du schon, was du schauen oder spielen willst, bevor du anfängst?",
  "Langeweile ist okay. Oft kommen dann die besten Ideen.",
  "Beim Essen und im Bad bleiben die Geräte aus – da ist Zeit für Gespräche.",
  "Trag deine Zeit gleich ein, dann musst du dir nichts merken."
];

export function tipForDay(day: string): string {
  const daysSinceEpoch = Math.floor(parseDay(day).getTime() / 86_400_000);
  return TIPS[((daysSinceEpoch % TIPS.length) + TIPS.length) % TIPS.length];
}
