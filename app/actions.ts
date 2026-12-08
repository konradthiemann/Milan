"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getOrBootstrapAccount } from "@/lib/account";
import { verifyPassword } from "@/lib/auth";
import { categoryKind, isCategoryKey } from "@/lib/categories";
import { loadRuleData } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { canStart, computeDayStatus, sessionMinutes, type Context } from "@/lib/rules";
import { endParentSession, endSessions, requireChild, startChildSession, startParentSession } from "@/lib/session";
import { addDays, atMinutes, dayKey, isDayKey, isHHMM, parseHHMM } from "@/lib/time";

function fail(path: string, message: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}err=${encodeURIComponent(message)}`);
}

// ---------------------------------------------------------------------------
// Login

export async function login(formData: FormData): Promise<void> {
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const account = await getOrBootstrapAccount();
  if (!account) fail("/login", "Noch kein Account eingerichtet (Env-Variablen fehlen).");
  if (username !== account.username || !(await verifyPassword(password, account.passwordHash))) {
    // Kleine Bremse gegen Durchprobieren.
    await new Promise((r) => setTimeout(r, 800));
    fail("/login", "Name oder Passwort falsch.");
  }
  await startChildSession();
  redirect("/");
}

export async function logout(): Promise<void> {
  endSessions();
  redirect("/login");
}

export async function parentLogin(formData: FormData): Promise<void> {
  await requireChild();
  const password = String(formData.get("password") ?? "");
  const account = await getOrBootstrapAccount();
  if (!account || !(await verifyPassword(password, account.parentPasswordHash))) {
    await new Promise((r) => setTimeout(r, 800));
    fail("/eltern/login", "Eltern-Passwort falsch.");
  }
  await startParentSession();
  redirect("/eltern");
}

export async function parentLogout(): Promise<void> {
  endParentSession();
  redirect("/");
}

// ---------------------------------------------------------------------------
// Manuelle Eintraege (Kind)

const CHILD_CONTEXTS = ["NORMAL", "PLAYDATE_HOME", "AT_FRIENDS", "SPORT_EVENT"] as const;

const entrySchema = z.object({
  category: z.string().refine(isCategoryKey, "Unbekannte Kategorie"),
  minutes: z.coerce.number().int().min(1).max(600),
  day: z.string().refine(isDayKey),
  time: z.string().refine(isHHMM, "Uhrzeit fehlt"),
  context: z.enum(CHILD_CONTEXTS).default("NORMAL")
});

export async function addEntry(formData: FormData): Promise<void> {
  await requireChild();
  const today = dayKey(new Date());
  const parsed = entrySchema.safeParse({
    category: formData.get("category"),
    minutes: formData.get("minutesCustom") || formData.get("minutes"),
    day: formData.get("day") ?? today,
    time: formData.get("time"),
    context: formData.get("context") || "NORMAL"
  });
  if (!parsed.success) fail("/eintragen", "Bitte Kategorie, Dauer und Uhrzeit angeben.");
  const { category, minutes, day, time, context } = parsed.data;
  if (day !== today && day !== addDays(today, -1)) fail("/eintragen", "Nur heute oder gestern eintragen.");

  const startedAt = atMinutes(day, parseHHMM(time));
  if (startedAt.getTime() > Date.now() + 60_000) fail("/eintragen", "Die Zeit liegt in der Zukunft.");
  if (category === "switch") {
    const sick = await prisma.dayMark.findUnique({ where: { day_kind: { day, kind: "SICK" } } });
    if (sick) fail("/eintragen", "Krank: an dem Tag kein Zocken.");
  }

  await prisma.entry.create({
    data: {
      category,
      minutes,
      day,
      startedAt,
      context: categoryKind(category) === "SCREEN" ? context : "NORMAL",
      source: "MANUAL",
      createdBy: "CHILD"
    }
  });
  revalidatePath("/", "layout");
  redirect("/?msg=" + encodeURIComponent("Eingetragen ✓"));
}

// ---------------------------------------------------------------------------
// Timer / Stoppuhr

const startSchema = z.object({
  category: z.string().refine(isCategoryKey),
  mode: z.enum(["TIMER", "STOPWATCH"]),
  minutes: z.coerce.number().int().min(1).max(240).optional(),
  context: z.enum(CHILD_CONTEXTS).default("NORMAL")
});

export async function startSession(formData: FormData): Promise<void> {
  await requireChild();
  const parsed = startSchema.safeParse({
    category: formData.get("category"),
    mode: formData.get("mode"),
    minutes: formData.get("minutesCustom") || formData.get("minutes") || undefined,
    context: formData.get("context") || "NORMAL"
  });
  if (!parsed.success) fail("/timer", "Bitte Medium und Dauer wählen.");
  const { category, mode } = parsed.data;
  const kind = categoryKind(category);
  const context: Context = kind === "SCREEN" ? parsed.data.context : "NORMAL";
  if (mode === "TIMER" && !parsed.data.minutes) fail("/timer", "Bitte eine Dauer wählen.");

  const existing = await prisma.activeSession.findUnique({ where: { id: 1 } });
  if (existing) redirect("/timer");

  const now = new Date();
  const today = dayKey(now);
  const data = await loadRuleData(today);
  // Kontext (z. B. Verabredung) wirkt sich schon beim Start aufs Tageslimit aus.
  const probe = { ...data, entries: [...data.entries, { category, day: today, startedAt: now, minutes: 0, context }] };
  const status = computeDayStatus(today, now, probe);
  const check = canStart(category, status, now);
  if (!check.ok) fail("/timer", check.reason);

  let target: number | null = mode === "TIMER" ? parsed.data.minutes ?? null : null;
  if (kind === "SCREEN" && context !== "SPORT_EVENT" && check.maxMinutes !== null) {
    // Bildschirm: nie laenger als erlaubt — auch die Stoppuhr klingelt am Limit.
    target = target === null ? check.maxMinutes : Math.min(target, check.maxMinutes);
  }
  if (kind === "AUDIO") {
    const audioLeft = Math.max(1, data.settings.audioBreakAfterMin - status.audioStreakMinutes);
    target = target === null ? audioLeft : Math.min(target, audioLeft);
  }

  await prisma.activeSession.create({
    data: { id: 1, category, mode, context, targetMinutes: target, startedAt: now, pausedMs: 0 }
  });
  revalidatePath("/", "layout");
  redirect("/timer");
}

export async function pauseSession(): Promise<void> {
  await requireChild();
  await prisma.activeSession.updateMany({ where: { id: 1, pausedAt: null }, data: { pausedAt: new Date() } });
  revalidatePath("/", "layout");
  redirect("/timer");
}

export async function resumeSession(): Promise<void> {
  await requireChild();
  const session = await prisma.activeSession.findUnique({ where: { id: 1 } });
  if (session?.pausedAt) {
    const extra = Date.now() - session.pausedAt.getTime();
    await prisma.activeSession.update({
      where: { id: 1 },
      data: { pausedAt: null, pausedMs: session.pausedMs + extra }
    });
  }
  revalidatePath("/", "layout");
  redirect("/timer");
}

/** Beendet die laufende Session und speichert sie als Eintrag. */
export async function stopSession(): Promise<void> {
  await requireChild();
  const session = await prisma.activeSession.findUnique({ where: { id: 1 } });
  if (!session) redirect("/timer");

  const end = session.pausedAt ?? new Date();
  const elapsedMs = end.getTime() - session.startedAt.getTime() - session.pausedMs;
  // 60 s Kulanz nach dem Alarm: rechtzeitig gestoppt -> nur Zielzeit.
  const minutes = sessionMinutes(elapsedMs, session.targetMinutes);

  await prisma.$transaction(async (tx) => {
    await tx.activeSession.delete({ where: { id: 1 } });
    if (minutes >= 1) {
      await tx.entry.create({
        data: {
          category: session.category,
          minutes,
          day: dayKey(session.startedAt),
          startedAt: session.startedAt,
          context: session.context,
          source: session.mode,
          createdBy: "CHILD"
        }
      });
    }
  });
  revalidatePath("/", "layout");
  // Sitzungen unter 1 Minute werden still verworfen (keine Meldung fuers Kind).
  redirect(minutes >= 1 ? "/?msg=" + encodeURIComponent(`${minutes} min gespeichert ✓`) : "/");
}

export async function cancelSession(): Promise<void> {
  await requireChild();
  await prisma.activeSession.deleteMany({ where: { id: 1 } });
  revalidatePath("/", "layout");
  redirect("/timer");
}

// ---------------------------------------------------------------------------
// Tagebuch

export async function saveDiary(formData: FormData): Promise<void> {
  await requireChild();
  const text = String(formData.get("text") ?? "").trim().slice(0, 5000);
  const day = String(formData.get("day") ?? dayKey(new Date()));
  const today = dayKey(new Date());
  if (day !== today && day !== addDays(today, -1)) fail("/tagebuch", "Nur heute oder gestern.");
  if (!text) {
    await prisma.diaryEntry.deleteMany({ where: { day } });
  } else {
    await prisma.diaryEntry.upsert({ where: { day }, update: { text }, create: { day, text } });
  }
  revalidatePath("/", "layout");
  redirect("/tagebuch?msg=" + encodeURIComponent("Gespeichert ✓"));
}

// ---------------------------------------------------------------------------
// Sport-Termin (z. B. Basketball) mit einem Tipp als Sportzeit eintragen

export async function logSportFromEvent(formData: FormData): Promise<void> {
  await requireChild();
  const id = String(formData.get("eventId") ?? "");
  const event = await prisma.calendarEvent.findUnique({ where: { id }, include: { entries: { select: { id: true } } } });
  const today = dayKey(new Date());
  if (!event || event.kind !== "SPORT" || event.allDay || !event.start || !event.end) fail("/", "Termin nicht gefunden.");
  if (event.entries.length > 0) redirect("/");
  if (event.day !== today && event.day !== addDays(today, -1)) fail("/", "Nur für heute oder gestern.");

  const minutes = parseHHMM(event.end) - parseHHMM(event.start);
  if (minutes < 1 || minutes > 600) fail("/", "Dauer ungültig.");
  await prisma.entry.create({
    data: {
      category: "sport",
      minutes,
      day: event.day,
      startedAt: atMinutes(event.day, parseHHMM(event.start)),
      source: "MANUAL",
      createdBy: "CHILD",
      note: event.title,
      eventId: event.id
    }
  });
  revalidatePath("/", "layout");
  redirect("/?msg=" + encodeURIComponent(`${event.title.trim()}: ${minutes} min Sport ✓`));
}
