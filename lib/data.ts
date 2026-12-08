import "server-only";

import { prisma } from "./prisma";
import { computeDayStatus, DEFAULT_SETTINGS, type DayStatus, type RuleData, type RuleSettings } from "./rules";
import { addDays, dayKey, weekStart } from "./time";

export async function getSettings(): Promise<RuleSettings> {
  const row = await prisma.settings.findUnique({ where: { id: 1 } });
  if (!row) return DEFAULT_SETTINGS;
  return {
    weeklyScreenMin: row.weeklyScreenMin,
    dailyScreenMin: row.dailyScreenMin,
    playdateHomeMin: row.playdateHomeMin,
    atFriendsMin: row.atFriendsMin,
    jointDayExtraMin: row.jointDayExtraMin,
    audioBreakAfterMin: row.audioBreakAfterMin,
    audioBreakMin: row.audioBreakMin,
    afterSchoolBlockMin: row.afterSchoolBlockMin,
    beforeBedBlockMin: row.beforeBedBlockMin,
    afterWakeBlockMin: row.afterWakeBlockMin,
    weeklySportGoalMin: row.weeklySportGoalMin,
    weeklyReadingGoalMin: row.weeklyReadingGoalMin,
    missedGoalPenaltyMin: row.missedGoalPenaltyMin,
    trackingStartWeek: row.trackingStartWeek
  };
}

/** Laedt alles, was die Regel-Engine fuer `day` braucht (inkl. 26 Wochen Historie). */
export async function loadRuleData(day: string = dayKey(new Date())): Promise<RuleData> {
  const from = addDays(weekStart(day), -7 * 26);
  const [settings, entries, slots, marks, penalties, events] = await Promise.all([
    getSettings(),
    prisma.entry.findMany({ where: { day: { gte: from } }, orderBy: { startedAt: "asc" } }),
    prisma.scheduleSlot.findMany({ orderBy: [{ weekday: "asc" }, { start: "asc" }] }),
    prisma.dayMark.findMany({ where: { day: { gte: from } } }),
    prisma.penalty.findMany({ where: { weekStart: { gte: from } } }),
    prisma.calendarEvent.findMany({
      where: { endDay: { gte: from } },
      select: { day: true, endDay: true, kind: true }
    })
  ]);
  return { settings, entries, slots, marks, penalties, events };
}

export async function loadTodayStatus(now: Date = new Date()): Promise<{ status: DayStatus; data: RuleData }> {
  const today = dayKey(now);
  const data = await loadRuleData(today);
  return { status: computeDayStatus(today, now, data), data };
}
