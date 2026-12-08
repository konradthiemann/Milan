// Alle Tages-/Wochenrechnungen laufen in Europe/Berlin. Railway-Container
// laufen in UTC, deshalb wird TZ hier (und in instrumentation.ts) gesetzt,
// bevor irgendein Date benutzt wird. Node uebernimmt eine Aenderung von
// process.env.TZ zur Laufzeit.
export const APP_TIMEZONE = "Europe/Berlin";
if (typeof process !== "undefined" && process.env && !process.env.TZ) {
  process.env.TZ = APP_TIMEZONE;
}

const pad = (n: number): string => String(n).padStart(2, "0");

/** Lokaler Tag "YYYY-MM-DD". */
export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Lokale Mitternacht eines Tages. */
export function parseDay(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(day: string, n: number): string {
  const date = parseDay(day);
  date.setDate(date.getDate() + n);
  return dayKey(date);
}

/** 1 = Montag ... 7 = Sonntag. */
export function weekday(day: string): number {
  const js = parseDay(day).getDay();
  return js === 0 ? 7 : js;
}

/** Montag der Woche, in der `day` liegt. */
export function weekStart(day: string): string {
  return addDays(day, 1 - weekday(day));
}

export function weekDays(start: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** "HH:MM" -> Minuten seit Mitternacht. */
export function parseHHMM(value: string): number {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}

export function formatHHMM(minutes: number): string {
  const normalized = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(normalized / 60))}:${pad(normalized % 60)}`;
}

export function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
}

/** Datum aus lokalem Tag + Minuten seit Mitternacht (darf > 1440 sein). */
export function atMinutes(day: string, minutes: number): Date {
  const date = parseDay(day);
  date.setMinutes(Math.round(minutes));
  return date;
}

/** "1 h 15 min", "45 min", "0 min". */
export function formatDuration(totalMinutes: number): string {
  const sign = totalMinutes < 0 ? "−" : "";
  const abs = Math.round(Math.abs(totalMinutes));
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  if (h === 0) return `${sign}${m} min`;
  if (m === 0) return `${sign}${h} h`;
  return `${sign}${h} h ${m} min`;
}

const WEEKDAY_SHORT = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const WEEKDAY_LONG = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];

export function weekdayShort(wd: number): string {
  return WEEKDAY_SHORT[wd - 1];
}

export function weekdayLong(wd: number): string {
  return WEEKDAY_LONG[wd - 1];
}

/** "Mo 08.12." */
export function formatDayShort(day: string): string {
  const [, m, d] = day.split("-");
  return `${weekdayShort(weekday(day))} ${d}.${m}.`;
}

export function isDayKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && dayKey(parseDay(value)) === value;
}

export function isHHMM(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}
