// Auswertungen fuer den Elternbereich — reine Funktionen.
import { CATEGORIES, categoryKind } from "./categories";
import { computeDayStatus, computeWeeks, type EntryLike, type RuleData, type Violation, type WeekResult } from "./rules";
import { addDays, formatDuration, minutesOfDay, weekday, weekdayLong, weekStart } from "./time";

export interface WeekCategoryTotals {
  weekStart: string;
  totals: Record<string, number>;
}

export function categoryTotalsByWeek(entries: EntryLike[], weeks: string[]): WeekCategoryTotals[] {
  return weeks.map((ws) => {
    const totals: Record<string, number> = Object.fromEntries(CATEGORIES.map((c) => [c.key, 0]));
    for (const e of entries) {
      if (weekStart(e.day) === ws) totals[e.category] = (totals[e.category] ?? 0) + e.minutes;
    }
    return { weekStart: ws, totals };
  });
}

/** Durchschnittliche (gezaehlte) Bildschirmzeit je Wochentag ueber `days`. */
export function screenByWeekday(entries: EntryLike[], days: string[]): number[] {
  const sums = Array(7).fill(0) as number[];
  const counts = Array(7).fill(0) as number[];
  for (const d of days) counts[weekday(d) - 1] += 1;
  const daySet = new Set(days);
  for (const e of entries) {
    if (!daySet.has(e.day) || categoryKind(e.category) !== "SCREEN" || e.context === "JOINT") continue;
    sums[weekday(e.day) - 1] += e.minutes;
  }
  return sums.map((s, i) => (counts[i] ? Math.round(s / counts[i]) : 0));
}

/** Bildschirm-Minuten je Stunde des Tages (Summe ueber den Zeitraum). */
export function screenByHour(entries: EntryLike[], days: string[]): number[] {
  const hours = Array(24).fill(0) as number[];
  const daySet = new Set(days);
  for (const e of entries) {
    if (!daySet.has(e.day) || categoryKind(e.category) !== "SCREEN") continue;
    let t = minutesOfDay(e.startedAt);
    let left = e.minutes;
    while (left > 0 && t < 1440) {
      const h = Math.floor(t / 60);
      const chunk = Math.min(left, (h + 1) * 60 - t);
      hours[h] += chunk;
      left -= chunk;
      t += chunk;
    }
  }
  return hours.map((h) => Math.round(h));
}

export function collectViolations(days: string[], now: Date, data: RuleData): Violation[] {
  return days.flatMap((d) => computeDayStatus(d, now, data).violations);
}

export interface Insight {
  tone: "ok" | "warning" | "info";
  text: string;
}

/** Einfache, nachvollziehbare Muster — keine Blackbox. */
export function insights(params: {
  weeks: WeekResult[];
  byWeekday: number[];
  byHour: number[];
  violations: Violation[];
  dailyLimit: number;
}): Insight[] {
  const out: Insight[] = [];
  const { weeks, byWeekday, byHour, violations, dailyLimit } = params;
  const done = weeks.slice(0, -1);

  if (done.length) {
    const reading = done.filter((w) => !w.missedReading).length;
    const sport = done.filter((w) => !w.missedSport).length;
    out.push({
      tone: reading === done.length ? "ok" : "warning",
      text: `Leseziel in ${reading} von ${done.length} Wochen erreicht.`
    });
    out.push({
      tone: sport === done.length ? "ok" : "warning",
      text: `Sportziel in ${sport} von ${done.length} Wochen erreicht.`
    });
    const avgUse = done.reduce((s, w) => s + (w.budget ? w.screenUsed / w.budget : 0), 0) / done.length;
    out.push({ tone: avgUse > 1 ? "warning" : "info", text: `Wochenbudget im Schnitt zu ${Math.round(avgUse * 100)} % genutzt.` });
  }

  const max = Math.max(...byWeekday);
  if (max > 0) {
    const wd = byWeekday.indexOf(max) + 1;
    out.push({
      tone: max > dailyLimit ? "warning" : "info",
      text: `Meiste Bildschirmzeit am ${weekdayLong(wd)} (Ø ${formatDuration(max)}).`
    });
  }

  const peak = Math.max(...byHour);
  if (peak > 0) {
    const h = byHour.indexOf(peak);
    out.push({ tone: "info", text: `Häufigste Uhrzeit: ${h}–${h + 1} Uhr.` });
  }

  if (violations.length) {
    const counts = new Map<string, number>();
    for (const v of violations) counts.set(v.rule, (counts.get(v.rule) ?? 0) + 1);
    const [rule, n] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    out.push({ tone: "warning", text: `Häufigster Regelverstoß: ${rule} (${n}×).` });
  } else {
    out.push({ tone: "ok", text: "Keine Regelverstöße im Zeitraum. 🎉" });
  }
  return out;
}

export function lastWeeks(today: string, n: number): string[] {
  const current = weekStart(today);
  return Array.from({ length: n }, (_, i) => addDays(current, -7 * (n - 1 - i)));
}

export function weekChain(today: string, data: RuleData, n: number): WeekResult[] {
  return computeWeeks(weekStart(today), data).slice(-n);
}
