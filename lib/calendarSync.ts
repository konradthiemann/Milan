import "server-only";

import type { EventKind, NormalizedEvent } from "./calendar";
import { normalizeIcsUrl, parseIcs } from "./calendar";
import { prisma } from "./prisma";
import { addDays, dayKey } from "./time";

const SYNC_KEY = "ics";
const SYNC_INTERVAL_MS = 15 * 60 * 1000;
const PAST_DAYS = 14;
const FUTURE_DAYS = 120;

export interface IcsFeed {
  name: string | null;
  url: string;
}

/** Kalender aus dem Elternbereich plus (optional) CALENDAR_ICS_URLS. */
export async function icsFeeds(): Promise<IcsFeed[]> {
  const rows = await prisma.calendarFeed.findMany({ where: { url: { not: "" } }, orderBy: { position: "asc" } });
  const fromEnv = (process.env.CALENDAR_ICS_URLS ?? "")
    .split(/[\s,]+/)
    .map((u) => u.trim())
    .filter(Boolean);
  return [
    ...rows.map((r) => ({ name: r.name, url: normalizeIcsUrl(r.url) })),
    ...fromEnv.map((u) => ({ name: null, url: normalizeIcsUrl(u) }))
  ];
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

/**
 * Holt alle Kalender. Schlaegt einer fehl, werden die anderen trotzdem
 * gespeichert, aber nichts geloescht (sonst verschwaenden dessen Termine).
 */
export async function syncIcs(): Promise<SyncResult> {
  const feeds = await icsFeeds();
  if (feeds.length === 0) return { ok: false, message: "Noch kein Kalender-Link eingetragen." };
  const window = syncWindow();
  let result: SyncResult;
  try {
    const all: NormalizedEvent[] = [];
    const failed: string[] = [];
    for (const feed of feeds) {
      const label = feed.name ?? "Kalender";
      try {
        const res = await fetch(feed.url, { signal: AbortSignal.timeout(15_000), cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        all.push(...parseIcs(await res.text(), window, feed.name));
      } catch (err) {
        failed.push(`${label} (${err instanceof Error ? err.message : "Fehler"})`);
      }
    }
    // Derselbe Termin in zwei Kalendern (gleiche UID) nur einmal
    const unique = [...new Map(all.map((e) => [e.externalId, e])).values()];
    const { upserted, deleted } = await upsertEvents("ICS", unique, failed.length ? null : window);
    result = failed.length
      ? { ok: false, message: `${upserted} Termine aktualisiert. Nicht erreichbar: ${failed.join(", ")}.` }
      : { ok: true, message: `${upserted} Termine aktualisiert, ${deleted} entfernt.` };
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
  if (running) return;
  const state = await prisma.syncState.findUnique({ where: { key: SYNC_KEY } });
  if (state && Date.now() - state.lastRunAt.getTime() < SYNC_INTERVAL_MS) return;
  if ((await icsFeeds()).length === 0) return;
  running = syncIcs().finally(() => {
    running = null;
  });
}

export async function getSyncState(): Promise<{ lastRunAt: Date; ok: boolean; message: string | null } | null> {
  return prisma.syncState.findUnique({ where: { key: SYNC_KEY } });
}

export type { EventKind };
