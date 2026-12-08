// Kalender: Termin-Arten erkennen und ICS-Feeds (iCloud/Google "oeffentlicher
// Kalender"-Link) in einheitliche Termine umwandeln. Rein, ohne DB-Zugriff.
import ICAL from "ical.js";

import { addDays, dayKey, formatHHMM, minutesOfDay } from "./time";

export type EventKind = "APPOINTMENT" | "PLAYDATE_HOME" | "PLAYDATE_AWAY" | "SPORT" | "HOLIDAY";

export const EVENT_KINDS: Record<EventKind, { label: string; icon: string }> = {
  APPOINTMENT: { label: "Termin", icon: "📌" },
  PLAYDATE_HOME: { label: "Verabredung bei uns", icon: "🏠" },
  PLAYDATE_AWAY: { label: "Verabredung bei Freunden", icon: "🚲" },
  SPORT: { label: "Sport", icon: "🏀" },
  HOLIDAY: { label: "Ferien / schulfrei", icon: "🏖️" }
};

export interface NormalizedEvent {
  externalId: string;
  title: string;
  day: string;
  endDay: string;
  start: string | null;
  end: string | null;
  allDay: boolean;
  kind: EventKind;
  calendar: string | null;
}

/**
 * Art aus dem Titel ableiten (Heuristik, im Elternbereich ueberschreibbar):
 * "Sebastian bei uns" -> Verabredung zu Hause, "Milan bei Esben"/"Bei Anton"
 * -> bei Freunden, Basketball/Spieltag/Training -> Sport, Ferien -> schulfrei.
 */
export function classifyEvent(title: string, allDay: boolean): EventKind {
  const t = title.toLowerCase();
  if (/ferien|schulfrei|feiertag|brückentag|brueckentag/.test(t)) return "HOLIDAY";
  if (/\bbei uns\b|\bzu (uns|besuch)\b|kommt zu uns|übernachtet bei uns/.test(t)) return "PLAYDATE_HOME";
  if (/basketball|fußball|fussball|training|spieltag|turnier|schwimm|turnen|sport|🏀|⚽|🏊/.test(t)) return "SPORT";
  if (!allDay && /(^|\s)[Bb]ei\s+\p{Lu}/u.test(title)) return "PLAYDATE_AWAY";
  return "APPOINTMENT";
}

const MAX_OCCURRENCES_PER_EVENT = 400;

function toLocal(time: ICAL.Time): { day: string; minutes: number } {
  const date = time.toJSDate();
  return { day: dayKey(date), minutes: Math.round(minutesOfDay(date)) };
}

function occurrence(
  uid: string,
  title: string,
  startTime: ICAL.Time,
  endTime: ICAL.Time | null,
  calendar: string | null
): NormalizedEvent {
  const allDay = startTime.isDate;
  let day: string;
  let endDay: string;
  let start: string | null = null;
  let end: string | null = null;

  if (allDay) {
    day = startTime.toString().slice(0, 10);
    // DTEND ist bei Ganztagsterminen exklusiv.
    endDay = endTime ? addDays(endTime.toString().slice(0, 10), -1) : day;
    if (endDay < day) endDay = day;
  } else {
    const s = toLocal(startTime);
    const e = endTime ? toLocal(endTime) : s;
    day = s.day;
    endDay = e.day < s.day ? s.day : e.day;
    start = formatHHMM(s.minutes);
    end = formatHHMM(e.minutes);
  }

  return {
    externalId: `${uid}|${startTime.toString()}`,
    title: title.trim() || "Termin",
    day,
    endDay,
    start,
    end,
    allDay,
    kind: classifyEvent(title, allDay),
    calendar
  };
}

/**
 * Liest einen ICS-Feed und liefert alle Termine, die das Fenster [from, to]
 * (Tage, inklusive) beruehren. Wiederholungen werden aufgeloest, Ausnahmen
 * (verschobene Einzeltermine) und abgesagte Termine beruecksichtigt.
 */
export function parseIcs(text: string, window: { from: string; to: string }, calendar: string | null = null): NormalizedEvent[] {
  const root = new ICAL.Component(ICAL.parse(text));
  const name = calendar ?? (root.getFirstPropertyValue("x-wr-calname") as string | null) ?? null;
  for (const tz of root.getAllSubcomponents("vtimezone")) {
    ICAL.TimezoneService.register(tz);
  }

  const masters = new Map<string, ICAL.Event>();
  const exceptions: ICAL.Event[] = [];
  for (const vevent of root.getAllSubcomponents("vevent")) {
    const event = new ICAL.Event(vevent);
    if (event.isRecurrenceException()) exceptions.push(event);
    else masters.set(event.uid, event);
  }
  for (const ex of exceptions) masters.get(ex.uid)?.relateException(ex);

  const out: NormalizedEvent[] = [];
  const touches = (e: NormalizedEvent): boolean => e.endDay >= window.from && e.day <= window.to;
  const cancelled = (c: ICAL.Component): boolean =>
    String(c.getFirstPropertyValue("status") ?? "").toUpperCase() === "CANCELLED";

  for (const event of masters.values()) {
    if (cancelled(event.component)) continue;
    if (!event.isRecurring()) {
      const e = occurrence(event.uid, event.summary ?? "", event.startDate, event.endDate, name);
      if (touches(e)) out.push(e);
      continue;
    }
    const iterator = event.iterator();
    for (let i = 0, next = iterator.next(); next && i < MAX_OCCURRENCES_PER_EVENT; i += 1, next = iterator.next()) {
      const details = event.getOccurrenceDetails(next);
      if (cancelled(details.item.component)) continue;
      const e = occurrence(event.uid, details.item.summary ?? "", details.startDate, details.endDate, name);
      if (e.day > window.to) break;
      if (touches(e)) out.push({ ...e, externalId: `${event.uid}|${next.toString()}` });
    }
  }
  return out.sort((a, b) => (a.day + (a.start ?? "")).localeCompare(b.day + (b.start ?? "")));
}

export interface EventLike {
  day: string;
  endDay: string;
  kind: EventKind;
}

export function eventsOnDay<T extends EventLike>(events: T[], day: string): T[] {
  return events.filter((e) => e.day <= day && e.endDay >= day);
}

/** Webcal-Links funktionieren per HTTPS genauso. */
export function normalizeIcsUrl(url: string): string {
  return url.trim().replace(/^webcals?:\/\//i, "https://");
}
