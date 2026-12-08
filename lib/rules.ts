// Regel-Engine: reine Funktionen ohne DB-Zugriff, damit sie vollstaendig per
// Unit-Test abgesichert ist. Quelle der Regeln: Notion "Milans Regeln".
import { categoryKind } from "./categories";
import { addDays, formatHHMM, minutesOfDay, parseHHMM, weekDays, weekday, weekStart } from "./time";

export type Context = "NORMAL" | "PLAYDATE_HOME" | "AT_FRIENDS" | "JOINT" | "SPORT_EVENT";

export interface RuleSettings {
  weeklyScreenMin: number;
  dailyScreenMin: number;
  playdateHomeMin: number;
  atFriendsMin: number;
  jointDayExtraMin: number;
  audioBreakAfterMin: number;
  audioBreakMin: number;
  afterSchoolBlockMin: number;
  beforeBedBlockMin: number;
  afterWakeBlockMin: number;
  weeklySportGoalMin: number;
  weeklyReadingGoalMin: number;
  missedGoalPenaltyMin: number;
  trackingStartWeek: string | null;
}

export const DEFAULT_SETTINGS: RuleSettings = {
  weeklyScreenMin: 300,
  dailyScreenMin: 60,
  playdateHomeMin: 30,
  atFriendsMin: 60,
  jointDayExtraMin: 30,
  audioBreakAfterMin: 60,
  audioBreakMin: 15,
  afterSchoolBlockMin: 60,
  beforeBedBlockMin: 60,
  afterWakeBlockMin: 30,
  weeklySportGoalMin: 210,
  weeklyReadingGoalMin: 150,
  missedGoalPenaltyMin: 60,
  trackingStartWeek: null
};

export interface EntryLike {
  id?: string;
  category: string;
  day: string;
  startedAt: Date;
  minutes: number;
  context: Context;
}

export interface SlotLike {
  weekday: number;
  kind: "SCHOOL" | "SLEEP";
  start: string;
  end: string;
}

export interface DayMarkLike {
  day: string;
  kind: "SICK" | "MEDIA_PAUSE" | "NO_SCHOOL";
  note?: string | null;
}

export interface PenaltyLike {
  weekStart: string;
  minutes: number;
  reason: string;
}

export interface RuleData {
  settings: RuleSettings;
  entries: EntryLike[];
  slots: SlotLike[];
  marks: DayMarkLike[];
  penalties: PenaltyLike[];
  /** Kalendertermine (Verabredungen, Ferien, ...). Optional fuer Altaufrufe. */
  events?: CalendarEventLike[];
}

export interface CalendarEventLike {
  day: string;
  endDay: string;
  kind: "APPOINTMENT" | "PLAYDATE_HOME" | "PLAYDATE_AWAY" | "SPORT" | "HOLIDAY";
}

function hasEvent(data: RuleData, day: string, kind: CalendarEventLike["kind"]): boolean {
  return (data.events ?? []).some((e) => e.kind === kind && e.day <= day && e.endDay >= day);
}

// ---------------------------------------------------------------------------
// Summen

/** Bildschirmzeit, die aufs Limit zaehlt (gemeinsame Zeit zaehlt nicht). */
export function countedScreenMinutes(entries: EntryLike[]): number {
  return entries
    .filter((e) => categoryKind(e.category) === "SCREEN" && e.context !== "JOINT")
    .reduce((sum, e) => sum + e.minutes, 0);
}

export function minutesOfKind(entries: EntryLike[], kind: "AUDIO" | "READING" | "SPORT"): number {
  return entries.filter((e) => categoryKind(e.category) === kind).reduce((sum, e) => sum + e.minutes, 0);
}

function hasMark(marks: DayMarkLike[], day: string, kind: DayMarkLike["kind"]): boolean {
  return marks.some((m) => m.day === day && m.kind === kind);
}

// ---------------------------------------------------------------------------
// Wochen-Kette: Kuerzung + Nachholen

export interface WeekResult {
  weekStart: string;
  /** Wochenbudget nach Kettenkuerzung, vor manuellen Strafen. */
  chainBudget: number;
  manualPenalty: number;
  penaltyReasons: string[];
  /** Effektives Wochenbudget Bildschirmzeit. */
  budget: number;
  screenUsed: number;
  readingGoal: number;
  readingDone: number;
  sportGoal: number;
  sportDone: number;
  sickDays: number;
  missedReading: boolean;
  missedSport: boolean;
  /** Warum das Budget gegenueber der Grundeinstellung gekuerzt wurde. */
  reductionReasons: string[];
}

const MAX_CHAIN_WEEKS = 26;

function chainStart(target: string, data: RuleData): string {
  const configured = data.settings.trackingStartWeek ? weekStart(data.settings.trackingStartWeek) : null;
  const earliestEntry = data.entries.reduce<string | null>(
    (min, e) => (min === null || e.day < min ? e.day : min),
    null
  );
  let start = configured ?? (earliestEntry ? weekStart(earliestEntry) : target);
  const limit = addDays(target, -7 * (MAX_CHAIN_WEEKS - 1));
  if (start < limit) start = limit;
  if (start > target) start = target;
  return start;
}

/**
 * Berechnet die Wochen von Tracking-Start bis `targetWeek` (inklusive).
 *
 * Regel: Wird in einer Woche das Lese- oder Sportziel verfehlt, sinkt die
 * Medienzeit der Folgewoche um 1 h (gegenueber dem Budget der verfehlten
 * Woche, d. h. es kumuliert), und die fehlende Zeit muss zusaetzlich zum
 * Grundziel nachgeholt werden. Werden beide Ziele erreicht, gilt wieder das
 * Grundbudget.
 */
export function computeWeeks(targetWeek: string, data: RuleData): WeekResult[] {
  const s = data.settings;
  const target = weekStart(targetWeek);
  const results: WeekResult[] = [];
  let prev: WeekResult | null = null;

  for (let ws = chainStart(target, data); ws <= target; ws = addDays(ws, 7)) {
    const days = new Set(weekDays(ws));
    const entries = data.entries.filter((e) => days.has(e.day));
    const sickDays = [...days].filter((d) => hasMark(data.marks, d, "SICK")).length;

    let chainBudget = s.weeklyScreenMin;
    const reductionReasons: string[] = [];
    let readingGoal = s.weeklyReadingGoalMin;
    // Sport entfaellt an Krankheitstagen anteilig.
    let sportGoal = Math.round((s.weeklySportGoalMin * (7 - sickDays)) / 7);

    if (prev) {
      if (prev.missedReading || prev.missedSport) {
        chainBudget = Math.max(0, prev.chainBudget - s.missedGoalPenaltyMin);
        if (prev.missedReading) reductionReasons.push("Leseziel letzte Woche verfehlt");
        if (prev.missedSport) reductionReasons.push("Sportziel letzte Woche verfehlt");
      }
      readingGoal += Math.max(0, prev.readingGoal - prev.readingDone);
      sportGoal += Math.max(0, prev.sportGoal - prev.sportDone);
    }

    const weekPenalties = data.penalties.filter((p) => weekStart(p.weekStart) === ws);
    const manualPenalty = weekPenalties.reduce((sum, p) => sum + p.minutes, 0);
    const readingDone = minutesOfKind(entries, "READING");
    const sportDone = minutesOfKind(entries, "SPORT");

    const result: WeekResult = {
      weekStart: ws,
      chainBudget,
      manualPenalty,
      penaltyReasons: weekPenalties.map((p) => p.reason),
      budget: Math.max(0, chainBudget - manualPenalty),
      screenUsed: countedScreenMinutes(entries),
      readingGoal,
      readingDone,
      sportGoal,
      sportDone,
      sickDays,
      missedReading: readingDone < readingGoal,
      missedSport: sportDone < sportGoal,
      reductionReasons
    };
    results.push(result);
    prev = result;
  }
  return results;
}

export function computeWeek(targetWeek: string, data: RuleData): WeekResult {
  const weeks = computeWeeks(targetWeek, data);
  return weeks[weeks.length - 1];
}

// ---------------------------------------------------------------------------
// Sperrzeiten

export interface BlockWindow {
  /** Minuten seit Mitternacht des Tages, [from, to). */
  from: number;
  to: number;
  reason: string;
}

export function blockWindows(day: string, data: RuleData): BlockWindow[] {
  const s = data.settings;
  const wd = weekday(day);
  const windows: BlockWindow[] = [];

  // Krank = keine Schule (und damit auch keine Pause nach der Schule).
  if (!hasMark(data.marks, day, "NO_SCHOOL") && !hasMark(data.marks, day, "SICK") && !hasEvent(data, day, "HOLIDAY")) {
    for (const slot of data.slots.filter((x) => x.kind === "SCHOOL" && x.weekday === wd)) {
      const start = parseHHMM(slot.start);
      const end = parseHHMM(slot.end);
      windows.push({ from: start, to: end, reason: "Schule" });
      if (s.afterSchoolBlockMin > 0) {
        windows.push({ from: end, to: end + s.afterSchoolBlockMin, reason: "Pause nach der Schule" });
      }
    }
  }

  // Schlaf-Slot des Vortags liefert die Aufstehzeit fuer heute.
  const prevWd = wd === 1 ? 7 : wd - 1;
  for (const slot of data.slots.filter((x) => x.kind === "SLEEP" && x.weekday === prevWd)) {
    const wake = parseHHMM(slot.end);
    windows.push({ from: 0, to: wake, reason: "Nachtruhe" });
    if (s.afterWakeBlockMin > 0) {
      windows.push({ from: wake, to: wake + s.afterWakeBlockMin, reason: "Gerade aufgestanden" });
    }
  }

  for (const slot of data.slots.filter((x) => x.kind === "SLEEP" && x.weekday === wd)) {
    const bed = parseHHMM(slot.start);
    windows.push({ from: Math.max(0, bed - s.beforeBedBlockMin), to: bed, reason: "Bald Schlafenszeit" });
    windows.push({ from: bed, to: 1440, reason: "Nachtruhe" });
  }

  return windows.sort((a, b) => a.from - b.from);
}

/** Fasst ueberlappende/angrenzende Fenster zusammen (Grund des ersten bleibt). */
export function mergeWindows(windows: BlockWindow[]): BlockWindow[] {
  const merged: BlockWindow[] = [];
  for (const w of [...windows].sort((a, b) => a.from - b.from)) {
    const last = merged[merged.length - 1];
    if (last && w.from <= last.to) {
      if (w.to > last.to) {
        last.to = w.to;
        last.reason = w.reason;
      }
    } else {
      merged.push({ ...w });
    }
  }
  return merged;
}

// ---------------------------------------------------------------------------
// Tagesstatus

export interface Violation {
  day: string;
  rule: string;
  detail: string;
}

export interface DayStatus {
  day: string;
  isSick: boolean;
  isMediaPause: boolean;
  dailyLimit: number;
  limitReason: string;
  dayUsed: number;
  jointMinutes: number;
  remainingToday: number;
  week: WeekResult;
  remainingWeek: number;
  /** Was jetzt noch an Bildschirmzeit moeglich ist (Tag, Woche). */
  remaining: number;
  windows: BlockWindow[];
  currentBlock: BlockWindow | null;
  nextBlock: BlockWindow | null;
  /** Max. Minuten fuer einen jetzt gestarteten Bildschirm-Timer. */
  maxScreenStartMinutes: number;
  /** Warum gerade kein Bildschirm-Timer moeglich ist (oder null). */
  screenBlockedReason: string | null;
  switchAllowed: boolean;
  audioBreakUntil: Date | null;
  audioStreakMinutes: number;
  readingToday: number;
  sportToday: number;
  diaryRequired: boolean;
  violations: Violation[];
}

function endOf(e: EntryLike): Date {
  return new Date(e.startedAt.getTime() + e.minutes * 60_000);
}

/** Zusammenhaengende Hoerzeit, wenn zwischen Einheiten < Pausenlaenge liegt. */
export function audioStreak(
  entries: EntryLike[],
  now: Date,
  settings: Pick<RuleSettings, "audioBreakMin">
): { minutes: number; lastEnd: Date | null } {
  const audio = entries
    .filter((e) => categoryKind(e.category) === "AUDIO")
    .sort((a, b) => a.startedAt.getTime() - b.startedAt.getTime());
  let minutes = 0;
  let lastEndMs: number | null = null;
  for (const e of audio) {
    const gap = lastEndMs !== null ? (e.startedAt.getTime() - lastEndMs) / 60_000 : Infinity;
    minutes = gap < settings.audioBreakMin ? minutes + e.minutes : e.minutes;
    lastEndMs = Math.max(lastEndMs ?? 0, endOf(e).getTime());
  }
  if (lastEndMs === null) return { minutes: 0, lastEnd: null };
  const lastEnd = new Date(lastEndMs);
  if ((now.getTime() - lastEndMs) / 60_000 >= settings.audioBreakMin) return { minutes: 0, lastEnd };
  return { minutes, lastEnd };
}

function overlaps(a: EntryLike, b: EntryLike): boolean {
  return a.startedAt < endOf(b) && b.startedAt < endOf(a);
}

export function dayViolations(day: string, data: RuleData, status: Omit<DayStatus, "violations">): Violation[] {
  const entries = data.entries.filter((e) => e.day === day);
  const media = entries.filter((e) => ["SCREEN", "AUDIO"].includes(categoryKind(e.category)));
  const screen = entries.filter((e) => categoryKind(e.category) === "SCREEN" && e.context !== "JOINT");
  const violations: Violation[] = [];

  if (status.dayUsed > status.dailyLimit) {
    violations.push({
      day,
      rule: "Tageslimit",
      detail: `${status.dayUsed} von ${status.dailyLimit} min (${status.limitReason})`
    });
  }
  if (status.isMediaPause && status.dayUsed > 0) {
    violations.push({ day, rule: "Medienpause", detail: "Bildschirmzeit an einem Medienpause-Tag" });
  }
  if (status.isSick && screen.some((e) => e.category === "switch")) {
    violations.push({ day, rule: "Krank", detail: "Switch gespielt, obwohl krank" });
  }
  for (const e of screen) {
    if (e.context === "SPORT_EVENT") continue;
    const start = minutesOfDay(e.startedAt);
    const end = start + e.minutes;
    const hit = status.windows.find((w) => start < w.to && w.from < end);
    if (hit) {
      violations.push({
        day,
        rule: "Sperrzeit",
        detail: `${formatHHMM(start)}–${formatHHMM(end)} während „${hit.reason}“`
      });
    }
  }
  for (let i = 0; i < media.length; i += 1) {
    for (let j = i + 1; j < media.length; j += 1) {
      if (overlaps(media[i], media[j])) {
        violations.push({ day, rule: "Mehrere Medien", detail: "Zwei Medien gleichzeitig genutzt" });
      }
    }
  }
  return violations;
}

/**
 * Status eines Tages. `now` bestimmt Sperrzeit/Timer-Grenzen, falls `day`
 * heute ist; fuer vergangene Tage ist nur die Auswertung relevant.
 */
export function computeDayStatus(day: string, now: Date, data: RuleData): DayStatus {
  const s = data.settings;
  const entries = data.entries.filter((e) => e.day === day);
  const week = computeWeek(weekStart(day), data);
  const isSick = hasMark(data.marks, day, "SICK");
  const isMediaPause = hasMark(data.marks, day, "MEDIA_PAUSE");

  let dailyLimit = s.dailyScreenMin;
  let limitReason = "Tageslimit";
  const contexts = new Set(entries.map((e) => e.context));
  // Verabredungen aus dem Kalender wirken wie der entsprechende Eintrags-Kontext.
  if (hasEvent(data, day, "PLAYDATE_AWAY")) contexts.add("AT_FRIENDS");
  if (hasEvent(data, day, "PLAYDATE_HOME")) contexts.add("PLAYDATE_HOME");
  if (contexts.has("AT_FRIENDS") && s.atFriendsMin < dailyLimit) {
    dailyLimit = s.atFriendsMin;
    limitReason = "Bei Freunden";
  }
  if (contexts.has("PLAYDATE_HOME") && s.playdateHomeMin < dailyLimit) {
    dailyLimit = s.playdateHomeMin;
    limitReason = "Verabredung zu Hause";
  }
  if (contexts.has("JOINT") && s.jointDayExtraMin < dailyLimit) {
    dailyLimit = s.jointDayExtraMin;
    limitReason = "Tag mit gemeinsamer Medienzeit";
  }
  const sportEventMinutes = entries
    .filter((e) => e.context === "SPORT_EVENT" && categoryKind(e.category) === "SCREEN")
    .reduce((sum, e) => sum + e.minutes, 0);
  if (sportEventMinutes > dailyLimit) {
    dailyLimit = sportEventMinutes;
    limitReason = "Sportübertragung";
  }
  if (isMediaPause) {
    dailyLimit = 0;
    limitReason = "Medienpause";
  }

  const dayUsed = countedScreenMinutes(entries);
  const jointMinutes = entries
    .filter((e) => categoryKind(e.category) === "SCREEN" && e.context === "JOINT")
    .reduce((sum, e) => sum + e.minutes, 0);
  const remainingToday = Math.max(0, dailyLimit - dayUsed);
  const remainingWeek = Math.max(0, week.budget - week.screenUsed);
  const remaining = Math.min(remainingToday, remainingWeek);

  // Anzeige: einzelne Fenster mit eigenem Grund. Sperr-Logik: zusammengefasst,
  // damit "bis HH:MM" das Ende der ganzen Sperrkette nennt.
  const windows = blockWindows(day, data);
  const merged = mergeWindows(windows);
  const isToday = day === dayKeyOf(now);
  const nowMin = isToday ? minutesOfDay(now) : -1;
  const chain = isToday ? merged.find((w) => nowMin >= w.from && nowMin < w.to) ?? null : null;
  const hit = chain ? [...windows].reverse().find((w) => nowMin >= w.from && nowMin < w.to) : null;
  const currentBlock = chain && hit ? { from: hit.from, to: chain.to, reason: hit.reason } : null;
  const nextChain = isToday ? merged.find((w) => w.from > nowMin) ?? null : null;
  const nextBlock = nextChain
    ? { ...nextChain, reason: windows.find((w) => w.from === nextChain.from)?.reason ?? nextChain.reason }
    : null;

  let screenBlockedReason: string | null = null;
  if (isMediaPause) screenBlockedReason = "Heute ist Medienpause";
  else if (currentBlock) screenBlockedReason = `${currentBlock.reason} bis ${formatHHMM(currentBlock.to)}`;
  else if (remainingWeek <= 0) screenBlockedReason = "Wochen-Medienzeit ist aufgebraucht";
  else if (remainingToday <= 0) screenBlockedReason = "Für heute ist die Medienzeit aufgebraucht";

  const untilNextBlock = nextBlock ? Math.floor(nextBlock.from - nowMin) : Infinity;
  const maxScreenStartMinutes = screenBlockedReason ? 0 : Math.max(0, Math.min(remaining, untilNextBlock));

  const streak = audioStreak(entries, now, s);
  const audioBreakUntil =
    streak.minutes >= s.audioBreakAfterMin && streak.lastEnd
      ? new Date(streak.lastEnd.getTime() + s.audioBreakMin * 60_000)
      : null;

  const base: Omit<DayStatus, "violations"> = {
    day,
    isSick,
    isMediaPause,
    dailyLimit,
    limitReason,
    dayUsed,
    jointMinutes,
    remainingToday,
    week,
    remainingWeek,
    remaining,
    windows,
    currentBlock,
    nextBlock,
    maxScreenStartMinutes,
    screenBlockedReason,
    switchAllowed: !isSick,
    audioBreakUntil: audioBreakUntil && audioBreakUntil > now ? audioBreakUntil : null,
    audioStreakMinutes: streak.minutes,
    readingToday: minutesOfKind(entries, "READING"),
    sportToday: minutesOfKind(entries, "SPORT"),
    diaryRequired: dayUsed + jointMinutes > 0
  };
  return { ...base, violations: dayViolations(day, data, base) };
}

function dayKeyOf(date: Date): string {
  const pad = (n: number): string => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Darf ein Timer dieser Kategorie jetzt gestartet werden? */
export function canStart(
  category: string,
  status: DayStatus,
  now: Date
): { ok: true; maxMinutes: number | null } | { ok: false; reason: string } {
  const kind = categoryKind(category);
  if (kind === "SCREEN") {
    if (category === "switch" && !status.switchAllowed) return { ok: false, reason: "Krank: heute kein Zocken" };
    if (status.screenBlockedReason) return { ok: false, reason: status.screenBlockedReason };
    return { ok: true, maxMinutes: status.maxScreenStartMinutes };
  }
  if (kind === "AUDIO" && status.audioBreakUntil && status.audioBreakUntil > now) {
    return { ok: false, reason: `Hörpause bis ${formatHHMM(minutesOfDay(status.audioBreakUntil))}` };
  }
  return { ok: true, maxMinutes: null };
}

/** Kulanz nach dem Timer-Alarm: so lange darf ausgeschaltet werden, ohne dass Ueberzeit zaehlt. */
export const TIMER_GRACE_SECONDS = 60;

/**
 * Anzurechnende Minuten einer beendeten Timer-/Stoppuhr-Sitzung.
 * Wird innerhalb von 60 s nach dem Alarm gestoppt, zaehlt nur die Zielzeit;
 * danach zaehlt die gesamte Zeit (inklusive der ersten 60 s Ueberzeit).
 */
export function sessionMinutes(elapsedMs: number, targetMinutes: number | null): number {
  const elapsedSec = Math.max(0, elapsedMs / 1000);
  if (targetMinutes !== null) {
    const targetSec = targetMinutes * 60;
    if (elapsedSec >= targetSec && elapsedSec <= targetSec + TIMER_GRACE_SECONDS) return targetMinutes;
  }
  return Math.round(elapsedSec / 60);
}

// ---------------------------------------------------------------------------
// Ampel für die Startseite: eine Antwort auf „Darf ich jetzt?“

export type SignalLevel = "go" | "wait" | "stop";

export interface ScreenSignal {
  level: SignalLevel;
  title: string;
  detail: string;
}

/** Ab so wenig Restzeit zeigt die Ampel Gelb („Bald ist Schluss“). */
export const LOW_REMAINING_MIN = 15;

/**
 * Grün = du darfst, Gelb = warten bzw. bald Schluss, Rot = heute nicht mehr.
 * Rot nur, wenn heute wirklich nichts mehr geht (Medienpause, Limit weg);
 * eine Sperrzeit ist kein Fehler und daher Gelb.
 */
export function screenSignal(
  status: Pick<DayStatus, "isMediaPause" | "remaining" | "remainingWeek" | "screenBlockedReason">
): ScreenSignal {
  if (status.isMediaPause) return { level: "stop", title: "Heute nicht", detail: "Heute ist Medienpause" };
  if (status.remaining <= 0) {
    const detail = status.remainingWeek <= 0 ? "Die Medienzeit dieser Woche ist aufgebraucht" : "Deine Medienzeit für heute ist aufgebraucht";
    return { level: "stop", title: "Heute nicht mehr", detail };
  }
  if (status.screenBlockedReason) return { level: "wait", title: "Jetzt noch nicht", detail: status.screenBlockedReason };
  if (status.remaining <= LOW_REMAINING_MIN) {
    return { level: "wait", title: "Bald ist Schluss", detail: `Nur noch ${status.remaining} min` };
  }
  return { level: "go", title: "Du darfst", detail: `${status.remaining} min übrig` };
}
