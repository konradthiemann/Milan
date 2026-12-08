// Feste Kategorien (Code statt DB): klein, stabil, und die Regel-Engine
// haengt an `kind`. Neue Kategorien = neuer Eintrag hier.

/**
 * SCREEN  = zaehlt auf Tages-/Wochenlimit (Switch, Streaming/TV, Anton)
 * AUDIO   = unbegrenzt, aber Pause nach X min
 * READING = Ausgleich (Wochenziel Lesen)
 * SPORT   = Ausgleich (Wochenziel Sport)
 */
export type CategoryKind = "SCREEN" | "AUDIO" | "READING" | "SPORT";

export interface Category {
  key: string;
  label: string;
  icon: string;
  kind: CategoryKind;
  /** CSS-Variablen-Name der Farbe (siehe globals.css). */
  color: string;
}

export const CATEGORIES: readonly Category[] = [
  { key: "switch", label: "Switch", icon: "🎮", kind: "SCREEN", color: "--c-switch" },
  { key: "streaming", label: "Tablet / TV", icon: "📺", kind: "SCREEN", color: "--c-streaming" },
  { key: "anton", label: "Anton", icon: "🦉", kind: "SCREEN", color: "--c-anton" },
  { key: "audio", label: "Hören", icon: "🎧", kind: "AUDIO", color: "--c-audio" },
  { key: "reading", label: "Lesen", icon: "📖", kind: "READING", color: "--c-reading" },
  { key: "sport", label: "Sport", icon: "⚽", kind: "SPORT", color: "--c-sport" }
] as const;

const BY_KEY = new Map(CATEGORIES.map((c) => [c.key, c]));

export function getCategory(key: string): Category {
  return BY_KEY.get(key) ?? { key, label: key, icon: "•", kind: "SCREEN", color: "--c-switch" };
}

export function isCategoryKey(key: string): boolean {
  return BY_KEY.has(key);
}

export function categoryKind(key: string): CategoryKind {
  return getCategory(key).kind;
}

export const CONTEXT_LABELS = {
  NORMAL: "Normal",
  PLAYDATE_HOME: "Verabredung zu Hause",
  AT_FRIENDS: "Bei Freunden",
  JOINT: "Gemeinsam mit Eltern",
  SPORT_EVENT: "Sportübertragung"
} as const;

export type EntryContextKey = keyof typeof CONTEXT_LABELS;
