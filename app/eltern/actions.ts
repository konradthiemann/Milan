"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { hashPassword, verifyPassword } from "@/lib/auth";
import { classifyEvent } from "@/lib/calendar";
import { syncIcs } from "@/lib/calendarSync";
import { categoryKind, isCategoryKey } from "@/lib/categories";
import { prisma } from "@/lib/prisma";
import { requireParent } from "@/lib/session";
import { addDays, atMinutes, dayKey, isDayKey, isHHMM, parseHHMM, weekStart } from "@/lib/time";

function back(path: string, key: "msg" | "err", text: string): never {
  revalidatePath("/", "layout");
  redirect(`${path}?${key}=${encodeURIComponent(text)}`);
}

// ---------------------------------------------------------------------------
// Eintraege

const entrySchema = z.object({
  category: z.string().refine(isCategoryKey),
  minutes: z.coerce.number().int().min(1).max(720),
  day: z.string().refine(isDayKey),
  time: z.string().refine(isHHMM),
  context: z.enum(["NORMAL", "PLAYDATE_HOME", "AT_FRIENDS", "JOINT", "SPORT_EVENT"]),
  note: z.string().max(500).optional()
});

export async function parentAddEntry(formData: FormData): Promise<void> {
  await requireParent();
  const parsed = entrySchema.safeParse({
    category: formData.get("category"),
    minutes: formData.get("minutes"),
    day: formData.get("day"),
    time: formData.get("time"),
    context: formData.get("context") || "NORMAL",
    note: formData.get("note") || undefined
  });
  if (!parsed.success) back("/eltern/eintraege", "err", "Eingabe unvollständig.");
  const { category, minutes, day, time, context, note } = parsed.data;
  await prisma.entry.create({
    data: {
      category,
      minutes,
      day,
      startedAt: atMinutes(day, parseHHMM(time)),
      context: categoryKind(category) === "SCREEN" ? context : "NORMAL",
      note,
      source: "MANUAL",
      createdBy: "PARENT"
    }
  });
  back("/eltern/eintraege", "msg", "Eintrag gespeichert.");
}

export async function deleteEntry(formData: FormData): Promise<void> {
  await requireParent();
  await prisma.entry.deleteMany({ where: { id: String(formData.get("id")) } });
  back("/eltern/eintraege", "msg", "Eintrag gelöscht.");
}

// ---------------------------------------------------------------------------
// Kalender

const slotSchema = z
  .object({
    weekdays: z.array(z.coerce.number().int().min(1).max(7)).min(1),
    kind: z.enum(["SCHOOL", "SLEEP"]),
    start: z.string().refine(isHHMM),
    end: z.string().refine(isHHMM)
  })
  .refine((s) => s.kind === "SLEEP" || parseHHMM(s.start) < parseHHMM(s.end), "Ende vor Beginn");

export async function addSlots(formData: FormData): Promise<void> {
  await requireParent();
  const parsed = slotSchema.safeParse({
    weekdays: formData.getAll("weekday"),
    kind: formData.get("kind"),
    start: formData.get("start"),
    end: formData.get("end")
  });
  if (!parsed.success) back("/eltern/kalender", "err", "Bitte Wochentage und gültige Zeiten wählen.");
  const { weekdays, kind, start, end } = parsed.data;
  await prisma.$transaction(async (tx) => {
    if (kind === "SLEEP") {
      // Pro Wochentag genau eine Schlafenszeit.
      await tx.scheduleSlot.deleteMany({ where: { kind: "SLEEP", weekday: { in: weekdays } } });
    }
    await tx.scheduleSlot.createMany({ data: weekdays.map((weekday) => ({ weekday, kind, start, end })) });
  });
  back("/eltern/kalender", "msg", "Gespeichert.");
}

export async function deleteSlot(formData: FormData): Promise<void> {
  await requireParent();
  await prisma.scheduleSlot.deleteMany({ where: { id: String(formData.get("id")) } });
  back("/eltern/kalender", "msg", "Gelöscht.");
}

const markSchema = z.object({
  from: z.string().refine(isDayKey),
  to: z.string().refine(isDayKey).optional(),
  kind: z.enum(["SICK", "MEDIA_PAUSE", "NO_SCHOOL"]),
  note: z.string().max(200).optional()
});

export async function addDayMarks(formData: FormData): Promise<void> {
  await requireParent();
  const redirectTo = String(formData.get("redirectTo") || "/eltern/kalender");
  const parsed = markSchema.safeParse({
    from: formData.get("from"),
    to: formData.get("to") || undefined,
    kind: formData.get("kind"),
    note: formData.get("note") || undefined
  });
  if (!parsed.success) back(redirectTo, "err", "Bitte Datum und Art wählen.");
  const { from, kind, note } = parsed.data;
  const to = parsed.data.to && parsed.data.to >= from ? parsed.data.to : from;
  const days: string[] = [];
  for (let d = from; d <= to && days.length < 120; d = addDays(d, 1)) days.push(d);
  await prisma.$transaction(
    days.map((day) =>
      prisma.dayMark.upsert({ where: { day_kind: { day, kind } }, update: { note }, create: { day, kind, note } })
    )
  );
  back(redirectTo, "msg", `${days.length} Tag(e) eingetragen.`);
}

export async function deleteDayMark(formData: FormData): Promise<void> {
  await requireParent();
  const redirectTo = String(formData.get("redirectTo") || "/eltern/kalender");
  await prisma.dayMark.deleteMany({ where: { id: String(formData.get("id")) } });
  back(redirectTo, "msg", "Gelöscht.");
}

// ---------------------------------------------------------------------------
// Strafen

const penaltySchema = z.object({
  day: z.string().refine(isDayKey),
  minutes: z.coerce.number().int().min(1).max(3000),
  reason: z.string().trim().min(1).max(200)
});

export async function addPenalty(formData: FormData): Promise<void> {
  await requireParent();
  const parsed = penaltySchema.safeParse({
    day: formData.get("day") || dayKey(new Date()),
    minutes: formData.get("minutes"),
    reason: formData.get("reason")
  });
  if (!parsed.success) back("/eltern/strafen", "err", "Bitte Minuten und Grund angeben.");
  const { day, minutes, reason } = parsed.data;
  await prisma.penalty.create({ data: { weekStart: weekStart(day), minutes, reason } });
  back("/eltern/strafen", "msg", "Kürzung eingetragen.");
}

export async function deletePenalty(formData: FormData): Promise<void> {
  await requireParent();
  await prisma.penalty.deleteMany({ where: { id: String(formData.get("id")) } });
  back("/eltern/strafen", "msg", "Gelöscht.");
}

// ---------------------------------------------------------------------------
// Einstellungen

const minutes = z.coerce.number().int().min(0).max(3000);
const settingsSchema = z.object({
  weeklyScreenMin: minutes,
  dailyScreenMin: minutes,
  playdateHomeMin: minutes,
  atFriendsMin: minutes,
  jointDayExtraMin: minutes,
  audioBreakAfterMin: minutes,
  audioBreakMin: minutes,
  afterSchoolBlockMin: minutes,
  beforeBedBlockMin: minutes,
  afterWakeBlockMin: minutes,
  weeklySportGoalMin: minutes,
  weeklyReadingGoalMin: minutes,
  missedGoalPenaltyMin: minutes,
  trackingStartWeek: z
    .string()
    .refine((v) => v === "" || isDayKey(v))
    .transform((v) => (v ? weekStart(v) : null))
});

export async function saveSettings(formData: FormData): Promise<void> {
  await requireParent();
  const parsed = settingsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) back("/eltern/einstellungen", "err", "Ungültige Werte.");
  await prisma.settings.upsert({ where: { id: 1 }, update: parsed.data, create: { id: 1, ...parsed.data } });
  back("/eltern/einstellungen", "msg", "Einstellungen gespeichert.");
}

export async function saveAccount(formData: FormData): Promise<void> {
  await requireParent();
  const account = await prisma.account.findUnique({ where: { id: 1 } });
  if (!account) back("/eltern/einstellungen", "err", "Kein Account.");

  const current = String(formData.get("currentParentPassword") ?? "");
  if (!(await verifyPassword(current, account.parentPasswordHash))) {
    back("/eltern/einstellungen", "err", "Aktuelles Eltern-Passwort falsch.");
  }
  const childName = String(formData.get("childName") ?? "").trim();
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const childPassword = String(formData.get("childPassword") ?? "");
  const parentPassword = String(formData.get("parentPassword") ?? "");
  if (childPassword && childPassword.length < 4) back("/eltern/einstellungen", "err", "Kind-Passwort: mind. 4 Zeichen.");
  if (parentPassword && parentPassword.length < 8) back("/eltern/einstellungen", "err", "Eltern-Passwort: mind. 8 Zeichen.");

  await prisma.account.update({
    where: { id: 1 },
    data: {
      ...(childName ? { childName } : {}),
      ...(username ? { username } : {}),
      ...(childPassword ? { passwordHash: await hashPassword(childPassword) } : {}),
      ...(parentPassword ? { parentPasswordHash: await hashPassword(parentPassword) } : {})
    }
  });
  back("/eltern/einstellungen", "msg", "Zugangsdaten gespeichert.");
}

// ---------------------------------------------------------------------------
// Termine

const EVENT_KINDS_LIST = ["APPOINTMENT", "PLAYDATE_HOME", "PLAYDATE_AWAY", "SPORT", "HOLIDAY"] as const;

const eventSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    day: z.string().refine(isDayKey),
    endDay: z.string().refine(isDayKey).optional(),
    allDay: z.boolean(),
    start: z.string().refine(isHHMM).optional(),
    end: z.string().refine(isHHMM).optional(),
    kind: z.enum([...EVENT_KINDS_LIST, "AUTO"])
  })
  .refine((e) => e.allDay || (e.start && e.end), "Uhrzeiten fehlen");

export async function addEvent(formData: FormData): Promise<void> {
  await requireParent();
  const parsed = eventSchema.safeParse({
    title: formData.get("title"),
    day: formData.get("day"),
    endDay: formData.get("endDay") || undefined,
    allDay: formData.get("allDay") === "on",
    start: formData.get("start") || undefined,
    end: formData.get("end") || undefined,
    kind: formData.get("kind") || "AUTO"
  });
  if (!parsed.success) back("/eltern/kalender", "err", "Bitte Titel, Datum und Uhrzeiten angeben.");
  const e = parsed.data;
  const endDay = e.endDay && e.endDay >= e.day ? e.endDay : e.day;
  const kind = e.kind === "AUTO" ? classifyEvent(e.title, e.allDay) : e.kind;
  await prisma.calendarEvent.create({
    data: {
      title: e.title,
      day: e.day,
      endDay,
      allDay: e.allDay,
      start: e.allDay ? null : e.start,
      end: e.allDay ? null : e.end,
      kind,
      kindLocked: e.kind !== "AUTO",
      source: "MANUAL"
    }
  });
  back("/eltern/kalender", "msg", "Termin gespeichert.");
}

export async function deleteEvent(formData: FormData): Promise<void> {
  await requireParent();
  await prisma.calendarEvent.deleteMany({ where: { id: String(formData.get("id")) } });
  back("/eltern/kalender", "msg", "Termin gelöscht.");
}

export async function setEventKind(formData: FormData): Promise<void> {
  await requireParent();
  const kind = z.enum(EVENT_KINDS_LIST).safeParse(formData.get("kind"));
  if (!kind.success) back("/eltern/kalender", "err", "Unbekannte Art.");
  await prisma.calendarEvent.updateMany({
    where: { id: String(formData.get("id")) },
    data: { kind: kind.data, kindLocked: true }
  });
  back("/eltern/kalender", "msg", "Art geändert.");
}

const feedUrlSchema = z
  .string()
  .trim()
  .max(2000)
  .refine((u) => u === "" || /^(https?|webcals?):\/\/\S+$/i.test(u), "Link muss mit webcal:// oder https:// beginnen.");

export async function saveCalendarFeeds(formData: FormData): Promise<void> {
  await requireParent();
  const feeds = await prisma.calendarFeed.findMany();
  const updates: { id: number; url: string }[] = [];
  for (const feed of feeds) {
    const parsed = feedUrlSchema.safeParse(formData.get(`feed-${feed.id}`) ?? "");
    if (!parsed.success) back("/eltern/kalender", "err", `${feed.name}: ${parsed.error.issues[0]?.message ?? "ungültig"}`);
    updates.push({ id: feed.id, url: parsed.data });
  }
  await prisma.$transaction(updates.map((u) => prisma.calendarFeed.update({ where: { id: u.id }, data: { url: u.url } })));
  const result = await syncIcs();
  back("/eltern/kalender", result.ok ? "msg" : "err", `Gespeichert. ${result.message}`);
}

export async function syncCalendarNow(): Promise<void> {
  await requireParent();
  const result = await syncIcs();
  back("/eltern/kalender", result.ok ? "msg" : "err", result.message);
}
