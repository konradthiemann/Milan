import { parseDay } from "./time";

/**
 * Kleine Tipps für einen guten Umgang mit Medien – ruhig, ohne erhobenen
 * Zeigefinger. Jeden Tag ein anderer (gleich für den ganzen Tag).
 * Keine Regeln wiederholen: die stehen nur unter „Meine Regeln“.
 */
export const TIPS: readonly string[] = [
  "Aufhören, wenn es gerade spannend ist, ist schwer. Genau das ist deine Superkraft.",
  "Spiele und Apps wollen, dass du immer weitermachst. Du entscheidest, wann Schluss ist.",
  "Nach dem Ausschalten: kurz bewegen, etwas trinken und aus dem Fenster in die Ferne schauen.",
  "Wie hast du dich nach der Medienzeit gefühlt? Fröhlich, müde, kribbelig?",
  "Erst lesen oder rausgehen – dann fühlt sich die Medienzeit noch besser an.",
  "Weißt du schon, was du schauen oder spielen willst, bevor du anfängst?",
  "Langeweile ist okay. Oft kommen dann die besten Ideen.",
  "Wenn dir etwas in einem Video oder Spiel komisch vorkommt: erzähl es einem Erwachsenen.",
  "Was hast du heute ohne Bildschirm Schönes gemacht?",
  "Erzähl jemandem, was du gerade liest, hörst oder spielst.",
  "Deine Augen mögen Pausen: zwischendurch kurz in die Ferne schauen."
];

export function tipForDay(day: string): string {
  const daysSinceEpoch = Math.floor(parseDay(day).getTime() / 86_400_000);
  return TIPS[((daysSinceEpoch % TIPS.length) + TIPS.length) % TIPS.length];
}
