import "server-only";

import type { EventKind, NormalizedEvent } from "./calendar";
import { normalizeIcsUrl, parseIcs } from "./calendar";
import { prisma } from "./prisma";
import { addDays, dayKey } from "./time";

const SYNC_KEY = "ics";
const SYNC_INTERVAL_MS = 15 * 60 * 1000;
const PAST_DAYS = 14;
const FUTURE_DAYS = 120;

export function icsUrls(): string[] {
  return (process.env.CALENDAR_ICS_URLS ?? "")
    .split(/[\s,]+/)
    .map((u) => u.trim())
    .filter(Boolean)
    .map(normalizeIcsUrl);
}

export function syncWindow(today: string = dayKey(new Date())): { from: string; to: string } {
  return { from: addDays(today, -PAST_DAYS), to: addDays(today, FUTURE_DAYS) };
}

/**
 * Speichert Termine einer Quelle. Termine dieser Quelle im Fenster, die nicht
 * mehr geliefert werden, werden geloescht (abgesagt/verschoben). Von Hand
 * gesetzte Arten (kindLocked) bleiben erhalten.
 */
export async function upsertEvents(
  source: "ICS" | "API",
  events: NormalizedEvent[],
  window: { from: string; to: string } | null
): Promise<{ upserted: number; deleted: number }> {
  return prisma.$transaction(async (tx) => {
    for (const e of events) {
      const data = {
        title: e.title,
        day: e.day,
        endDay: e.endDay,
        start: e.start,
        end: e.end,
        allDay: e.allDay,
        calendar: e.calendar
      };
      await tx.calendarEvent.upsert({
        where: { source_externalId: { source, externalId: e.externalId } },
        create: { ...data, kind: e.kind, source, externalId: e.externalId },
        update: data
      });
      await tx.calendarEvent.updateMany({
        where: { source, externalId: e.externalId, kindLocked: false, NOT: { kind: e.kind } },
        data: { kind: e.kind }
      });
    }
    let deleted = 0;
    if (window) {
      const res = await tx.calendarEvent.deleteMany({
        where: {
          source,
          day: { lte: window.to },
          endDay: { gte: window.from },
          externalId: { notIn: events.map((e) => e.externalId) }
        }
      });
      deleted = res.count;
    }
    return { upserted: events.length, deleted };
  });
}

export interface SyncResult {
  ok: boolean;
  message: string;
}

/** Holt alle ICS-Feeds. Bei einem Fehler wird nichts geloescht. */
export async function syncIcs(): Promise<SyncResult> {
  const urls = icsUrls();
  if (urls.length === 0) return { ok: false, message: "Kein Kalender verknüpft (CALENDAR_ICS_URLS fehlt)." };
  const window = syncWindow();
  let result: SyncResult;
  try {
    const all: NormalizedEvent[] = [];
    for (const url of urls) {
      const res = await fetch(url, { signal: AbortSignal.timeout(15_000), cache: "no-store" });
      if (!res.ok) throw new Error(`Kalender-Abruf fehlgeschlagen (HTTP ${res.status})`);
      all.push(...parseIcs(await res.text(), window));
    }
    const { upserted, deleted } = await upsertEvents("ICS", all, window);
    result = { ok: true, message: `${upserted} Termine aktualisiert, ${deleted} entfernt.` };
  } catch (err) {
    result = { ok: false, message: err instanceof Error ? err.message : "Unbekannter Fehler" };
  }
  await prisma.syncState.upsert({
    where: { key: SYNC_KEY },
    create: { key: SYNC_KEY, lastRunAt: new Date(), ok: result.ok, message: result.message },
    update: { lastRunAt: new Date(), ok: result.ok, message: result.message }
  });
  return result;
}

let running: Promise<SyncResult> | null = null;

/**
 * Synchronisiert im Hintergrund, wenn der letzte Lauf > 15 min her ist.
 * Blockiert die Seite nicht — neue Termine erscheinen beim naechsten Aufruf.
 */
export async function maybeSyncInBackground(): Promise<void> {
  if (running || icsUrls().length === 0) return;
  const state = await prisma.syncState.findUnique({ where: { key: SYNC_KEY } });
  if (state && Date.now() - state.lastRunAt.getTime() < SYNC_INTERVAL_MS) return;
  running = syncIcs().finally(() => {
    running = null;
  });
}

export async function getSyncState(): Promise<{ lastRunAt: Date; ok: boolean; message: string | null } | null> {
  return prisma.syncState.findUnique({ where: { key: SYNC_KEY } });
}

export type { EventKind };
