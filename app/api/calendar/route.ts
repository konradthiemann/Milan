import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { safeEqualBytes } from "@/lib/auth";
import { classifyEvent, type EventKind, type NormalizedEvent } from "@/lib/calendar";
import { upsertEvents } from "@/lib/calendarSync";
import { prisma } from "@/lib/prisma";
import { dayKey, formatHHMM, isDayKey, minutesOfDay } from "@/lib/time";

// Eingang fuer Termine von aussen, z. B. aus Konrads Claude-Morgenroutine
// (Notion-Kalender -> Milan). Auth: Bearer MILAN_API_TOKEN. Doku: docs/calendar.md

export const dynamic = "force-dynamic";

function authorized(req: NextRequest): boolean {
  const expected = process.env.MILAN_API_TOKEN;
  const header = req.headers.get("authorization") ?? "";
  if (!expected || !header.startsWith("Bearer ")) return false;
  const enc = new TextEncoder();
  return safeEqualBytes(enc.encode(header.slice(7).trim()), enc.encode(expected));
}

const KINDS = ["APPOINTMENT", "PLAYDATE_HOME", "PLAYDATE_AWAY", "SPORT", "HOLIDAY"] as const;
const dateOrDateTime = z.string().refine((v) => isDayKey(v) || !Number.isNaN(Date.parse(v)), "Datum ungültig");

const eventSchema = z.object({
  id: z.string().min(1).max(300),
  title: z.string().min(1).max(300),
  start: dateOrDateTime,
  end: dateOrDateTime.optional(),
  allDay: z.boolean().optional(),
  kind: z.enum(KINDS).optional(),
  calendar: z.string().max(100).optional()
});

const bodySchema = z.object({
  events: z.array(eventSchema).max(500),
  /** Optional: API-Termine in diesem Zeitraum, die nicht in `events` stehen, werden geloescht. */
  replace: z.object({ from: z.string().refine(isDayKey), to: z.string().refine(isDayKey) }).optional()
});

function normalize(e: z.infer<typeof eventSchema>): NormalizedEvent {
  const allDay = e.allDay ?? isDayKey(e.start);
  let day: string;
  let endDay: string;
  let start: string | null = null;
  let end: string | null = null;
  if (allDay) {
    day = isDayKey(e.start) ? e.start : dayKey(new Date(e.start));
    endDay = e.end ? (isDayKey(e.end) ? e.end : dayKey(new Date(e.end))) : day;
  } else {
    const s = new Date(e.start);
    const en = e.end ? new Date(e.end) : s;
    day = dayKey(s);
    endDay = dayKey(en);
    start = formatHHMM(minutesOfDay(s));
    end = formatHHMM(minutesOfDay(en));
  }
  if (endDay < day) endDay = day;
  const kind: EventKind = e.kind ?? classifyEvent(e.title, allDay);
  return { externalId: e.id, title: e.title.trim(), day, endDay, start, end, allDay, kind, calendar: e.calendar ?? null };
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!authorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid body", issues: parsed.error.issues }, { status: 400 });
  const events = parsed.data.events.map(normalize);
  const result = await upsertEvents("API", events, parsed.data.replace ?? null);
  return NextResponse.json({ ok: true, ...result });
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  if (!authorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const from = req.nextUrl.searchParams.get("from") ?? dayKey(new Date());
  const events = await prisma.calendarEvent.findMany({
    where: { endDay: { gte: isDayKey(from) ? from : dayKey(new Date()) } },
    orderBy: [{ day: "asc" }, { start: "asc" }],
    take: 200
  });
  return NextResponse.json({ events });
}

export async function DELETE(req: NextRequest): Promise<NextResponse> {
  if (!authorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id fehlt" }, { status: 400 });
  const res = await prisma.calendarEvent.deleteMany({ where: { source: "API", externalId: id } });
  return NextResponse.json({ ok: true, deleted: res.count });
}
