import { describe, expect, it } from "vitest";

import {
  blockWindows,
  canStart,
  computeDayStatus,
  computeWeeks,
  DEFAULT_SETTINGS,
  type Context,
  type EntryLike,
  type RuleData,
  screenSignal,
  sessionMinutes
} from "./rules";
import { addDays } from "./time";

const W1 = "2026-11-30"; // Montag
const W2 = addDays(W1, 7);
const W3 = addDays(W1, 14);

function at(day: string, hhmm: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  const [h, min] = hhmm.split(":").map(Number);
  return new Date(y, m - 1, d, h, min);
}

function entry(category: string, day: string, start: string, minutes: number, context: Context = "NORMAL"): EntryLike {
  return { category, day, startedAt: at(day, start), minutes, context };
}

function data(partial: Partial<RuleData> = {}): RuleData {
  return {
    settings: { ...DEFAULT_SETTINGS, trackingStartWeek: W1 },
    entries: [],
    slots: [],
    marks: [],
    penalties: [],
    ...partial
  };
}

/** Ziele einer Woche erfuellen (Sport + Lesen am Montag). */
function fulfil(week: string, reading = 150, sport = 210): EntryLike[] {
  return [entry("reading", week, "15:00", reading), entry("sport", week, "16:00", sport)];
}

describe("computeWeeks — Kuerzung & Nachholen (Beispiel aus Notion)", () => {
  it("kuerzt kumulativ und addiert Lese-Defizite", () => {
    const entries = [
      entry("reading", W1, "15:00", 30), // Woche 1: nur 30 min gelesen
      entry("sport", W1, "16:00", 210),
      entry("reading", W2, "15:00", 180), // Woche 2: 3 h gelesen
      entry("sport", W2, "16:00", 210)
    ];
    const [w1, w2, w3] = computeWeeks(W3, data({ entries }));

    expect(w1.budget).toBe(300);
    expect(w1.readingGoal).toBe(150);
    expect(w1.missedReading).toBe(true);

    // Woche 2: 4 h Medienzeit, 4,5 h lesen
    expect(w2.budget).toBe(240);
    expect(w2.readingGoal).toBe(270);
    expect(w2.reductionReasons).toContain("Leseziel letzte Woche verfehlt");

    // Woche 3: 3 h Medienzeit, Grundziel + Defizit (270 - 180 = 90) = 240
    expect(w3.budget).toBe(180);
    expect(w3.readingGoal).toBe(240);
  });

  it("setzt das Budget zurueck, sobald alle Ziele erreicht sind", () => {
    const entries = [entry("reading", W1, "15:00", 0), ...fulfil(W2, 300, 420)];
    const [, w2, w3] = computeWeeks(W3, data({ entries }));
    expect(w2.budget).toBe(240);
    expect(w3.budget).toBe(300);
    expect(w3.readingGoal).toBe(150);
  });

  it("reduziert das Sportziel anteilig an Krankheitstagen", () => {
    const marks = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ day: addDays(W1, i), kind: "SICK" as const }));
    const [w1] = computeWeeks(W1, data({ marks }));
    expect(w1.sportGoal).toBe(0);
    expect(w1.missedSport).toBe(false);
  });

  it("zieht manuelle Strafen vom Budget ab", () => {
    const [w1] = computeWeeks(W1, data({ penalties: [{ weekStart: W1, minutes: 45, reason: "Regel gebrochen" }] }));
    expect(w1.budget).toBe(255);
    expect(w1.penaltyReasons).toEqual(["Regel gebrochen"]);
  });

  it("zaehlt gemeinsame Medienzeit nicht", () => {
    const entries = [entry("streaming", W1, "18:00", 90, "JOINT"), entry("switch", W1, "16:00", 30)];
    const [w1] = computeWeeks(W1, data({ entries }));
    expect(w1.screenUsed).toBe(30);
  });
});

describe("blockWindows", () => {
  const slots = [
    { weekday: 1, kind: "SCHOOL" as const, start: "08:00", end: "13:00" },
    { weekday: 7, kind: "SLEEP" as const, start: "20:00", end: "06:30" },
    { weekday: 1, kind: "SLEEP" as const, start: "20:00", end: "06:30" }
  ];

  it("baut Schule, Pause danach, Aufstehen und Schlafen", () => {
    const windows = blockWindows(W1, data({ slots }));
    const reasons = windows.map((w) => `${w.reason}:${w.from}-${w.to}`);
    expect(reasons).toContain("Schule:480-780");
    expect(reasons).toContain("Pause nach der Schule:780-840");
    expect(reasons).toContain("Gerade aufgestanden:390-420");
    expect(reasons).toContain("Bald Schlafenszeit:1140-1200");
  });

  it("ignoriert Schule an schulfreien Tagen", () => {
    const windows = blockWindows(W1, data({ slots, marks: [{ day: W1, kind: "NO_SCHOOL" }] }));
    expect(windows.some((w) => w.reason === "Schule")).toBe(false);
  });

  it("krank: keine Schule und keine Pause danach, Schlafzeiten bleiben", () => {
    const windows = blockWindows(W1, data({ slots, marks: [{ day: W1, kind: "SICK" }] }));
    expect(windows.some((w) => w.reason === "Schule" || w.reason === "Pause nach der Schule")).toBe(false);
    expect(windows.some((w) => w.reason === "Bald Schlafenszeit")).toBe(true);
  });
});

describe("computeDayStatus", () => {
  const slots = [
    { weekday: 1, kind: "SCHOOL" as const, start: "08:00", end: "13:00" },
    { weekday: 1, kind: "SLEEP" as const, start: "20:00", end: "06:30" }
  ];

  it("sperrt direkt nach der Schule und nennt das Ende", () => {
    const status = computeDayStatus(W1, at(W1, "13:30"), data({ slots }));
    expect(status.screenBlockedReason).toBe("Pause nach der Schule bis 14:00");
    expect(canStart("switch", status, at(W1, "13:30")).ok).toBe(false);
  });

  it("begrenzt den Timer auf Rest-Tageszeit und naechste Sperrzeit", () => {
    const now = at(W1, "18:40");
    const status = computeDayStatus(W1, now, data({ slots }));
    // 19:00 beginnt "Bald Schlafenszeit" -> nur 20 min
    expect(status.maxScreenStartMinutes).toBe(20);
    const later = computeDayStatus(W1, at(W1, "15:00"), data({ slots, entries: [entry("switch", W1, "14:00", 45)] }));
    expect(later.remainingToday).toBe(15);
    expect(later.maxScreenStartMinutes).toBe(15);
  });

  it("Verabredung zu Hause begrenzt auf 30 min", () => {
    const status = computeDayStatus(W1, at(W1, "16:00"), data({ entries: [entry("switch", W1, "15:00", 20, "PLAYDATE_HOME")] }));
    expect(status.dailyLimit).toBe(30);
    expect(status.remainingToday).toBe(10);
  });

  it("gemeinsamer Tag erlaubt max. 30 min zusaetzlich", () => {
    const status = computeDayStatus(W1, at(W1, "20:00"), data({ entries: [entry("streaming", W1, "18:00", 120, "JOINT")] }));
    expect(status.dayUsed).toBe(0);
    expect(status.dailyLimit).toBe(30);
  });

  it("Sportuebertragung darf laenger als das Tageslimit gehen", () => {
    const status = computeDayStatus(W1, at(W1, "18:00"), data({ entries: [entry("streaming", W1, "15:00", 105, "SPORT_EVENT")] }));
    expect(status.dailyLimit).toBe(105);
    expect(status.violations).toEqual([]);
    expect(status.week.screenUsed).toBe(105);
  });

  it("krank: kein Zocken, Streaming bleibt moeglich", () => {
    const status = computeDayStatus(W1, at(W1, "15:00"), data({ marks: [{ day: W1, kind: "SICK" }] }));
    expect(canStart("switch", status, at(W1, "15:00"))).toEqual({ ok: false, reason: "Krank: heute kein Zocken" });
    expect(canStart("streaming", status, at(W1, "15:00")).ok).toBe(true);
  });

  it("Medienpause sperrt Bildschirmzeit, aber nicht Lesen", () => {
    const status = computeDayStatus(W1, at(W1, "15:00"), data({ marks: [{ day: W1, kind: "MEDIA_PAUSE" }] }));
    expect(status.dailyLimit).toBe(0);
    expect(canStart("streaming", status, at(W1, "15:00")).ok).toBe(false);
    expect(canStart("reading", status, at(W1, "15:00")).ok).toBe(true);
  });

  it("verlangt eine Hoerpause nach 60 min", () => {
    const entries = [entry("audio", W1, "14:00", 40), entry("audio", W1, "14:45", 25)];
    const status = computeDayStatus(W1, at(W1, "15:15"), data({ entries }));
    expect(status.audioStreakMinutes).toBe(65);
    expect(status.audioBreakUntil?.getHours()).toBe(15);
    expect(status.audioBreakUntil?.getMinutes()).toBe(25);
    expect(canStart("audio", status, at(W1, "15:15")).ok).toBe(false);
    expect(computeDayStatus(W1, at(W1, "15:30"), data({ entries })).audioBreakUntil).toBeNull();
  });

  it("erkennt Verstoesse: Limit, Sperrzeit, mehrere Medien", () => {
    const entries = [
      entry("switch", W1, "13:10", 50), // in der Pause nach der Schule
      entry("streaming", W1, "16:00", 30),
      entry("audio", W1, "16:10", 20) // gleichzeitig mit Streaming
    ];
    const status = computeDayStatus(W1, at(W1, "21:00"), data({ slots, entries }));
    const rules = status.violations.map((v) => v.rule);
    expect(rules).toContain("Tageslimit");
    expect(rules).toContain("Sperrzeit");
    expect(rules).toContain("Mehrere Medien");
    expect(status.diaryRequired).toBe(true);
  });
});

describe("Sperrzeit-Anzeige", () => {
  const slots = [
    { weekday: 1, kind: "SCHOOL" as const, start: "08:00", end: "13:00" },
    { weekday: 1, kind: "SLEEP" as const, start: "20:00", end: "06:30" }
  ];

  it("nennt den aktuellen Grund, aber das Ende der ganzen Sperrkette", () => {
    const status = computeDayStatus(W1, at(W1, "10:00"), data({ slots }));
    expect(status.screenBlockedReason).toBe("Schule bis 14:00");
    expect(status.windows.map((w) => w.reason)).toEqual(["Schule", "Pause nach der Schule", "Bald Schlafenszeit", "Nachtruhe"]);
  });

  it("nennt die naechste Sperre mit eigenem Grund", () => {
    const status = computeDayStatus(W1, at(W1, "16:00"), data({ slots }));
    expect(status.nextBlock?.reason).toBe("Bald Schlafenszeit");
    expect(status.nextBlock?.to).toBe(1440);
  });
});

describe("Kalendertermine in der Regel-Engine", () => {
  const slots = [{ weekday: 1, kind: "SCHOOL" as const, start: "08:00", end: "13:00" }];

  it("Verabredung bei uns begrenzt auf 30 min, bei Freunden auf 60 min", () => {
    const home = computeDayStatus(W1, at(W1, "15:00"), data({ events: [{ day: W1, endDay: W1, kind: "PLAYDATE_HOME" }] }));
    expect(home.dailyLimit).toBe(30);
    expect(home.limitReason).toBe("Verabredung zu Hause");
    const away = computeDayStatus(W1, at(W1, "15:00"), data({ events: [{ day: W1, endDay: W1, kind: "PLAYDATE_AWAY" }] }));
    expect(away.dailyLimit).toBe(60);
  });

  it("Ferien heben die Schulzeiten auf (auch mehrtaegig)", () => {
    const events = [{ day: addDays(W1, -3), endDay: addDays(W1, 3), kind: "HOLIDAY" as const }];
    const status = computeDayStatus(W1, at(W1, "10:00"), data({ slots, events }));
    expect(status.screenBlockedReason).toBeNull();
  });
});

describe("sessionMinutes — 60 s Kulanz nach dem Alarm", () => {
  it("zaehlt nur die Zielzeit, wenn innerhalb von 60 s gestoppt", () => {
    expect(sessionMinutes((30 * 60 + 59) * 1000, 30)).toBe(30);
    expect(sessionMinutes(30 * 60 * 1000, 30)).toBe(30);
  });

  it("zaehlt die volle Zeit, sobald 60 s ueberschritten sind", () => {
    expect(sessionMinutes((30 * 60 + 61) * 1000, 30)).toBe(31);
    expect(sessionMinutes((30 * 60 + 150) * 1000, 30)).toBe(33);
  });

  it("rundet normal ohne Ziel oder vor dem Ziel", () => {
    expect(sessionMinutes(20 * 1000, null)).toBe(0);
    expect(sessionMinutes(10 * 60 * 1000 + 40_000, 30)).toBe(11);
  });
});

describe("screenSignal", () => {
  const base = { isMediaPause: false, remaining: 60, remainingWeek: 300, screenBlockedReason: null };

  it("grün, wenn genug Zeit da ist", () => {
    expect(screenSignal(base).level).toBe("go");
  });

  it("gelb bei Sperrzeit und bei wenig Restzeit", () => {
    expect(screenSignal({ ...base, screenBlockedReason: "Schule bis 13:00" })).toMatchObject({ level: "wait", detail: "Schule bis 13:00" });
    expect(screenSignal({ ...base, remaining: 10 })).toMatchObject({ level: "wait", detail: "Nur noch 10 min" });
  });

  it("rot bei Medienpause oder aufgebrauchter Zeit – auch während einer Sperrzeit", () => {
    expect(screenSignal({ ...base, isMediaPause: true }).level).toBe("stop");
    expect(screenSignal({ ...base, remaining: 0, screenBlockedReason: "Schule bis 13:00" })).toMatchObject({
      level: "stop",
      detail: "Deine Medienzeit für heute ist aufgebraucht"
    });
  });
});
