import { describe, expect, it } from "vitest";

import { categoryTotalsByWeek, insights, lastWeeks, screenByHour, screenByWeekday } from "./analytics";
import type { EntryLike } from "./rules";

const e = (category: string, day: string, h: number, minutes: number, context: EntryLike["context"] = "NORMAL"): EntryLike => {
  const [y, m, d] = day.split("-").map(Number);
  return { category, day, startedAt: new Date(y, m - 1, d, h, 30), minutes, context };
};

describe("analytics", () => {
  const entries = [
    e("switch", "2026-11-30", 16, 60),
    e("streaming", "2026-12-07", 17, 45),
    e("streaming", "2026-12-07", 19, 90, "JOINT"),
    e("reading", "2026-12-07", 18, 30)
  ];

  it("sums per week and category", () => {
    const [w1, w2] = categoryTotalsByWeek(entries, ["2026-11-30", "2026-12-07"]);
    expect(w1.totals.switch).toBe(60);
    expect(w2.totals.streaming).toBe(135);
    expect(w2.totals.reading).toBe(30);
  });

  it("averages by weekday excluding joint time", () => {
    const avg = screenByWeekday(entries, ["2026-11-30", "2026-12-07"]);
    expect(avg[0]).toBe(53); // (60 + 45) / 2 Montage
  });

  it("spreads minutes over hours", () => {
    const hours = screenByHour([e("switch", "2026-12-07", 16, 60)], ["2026-12-07"]);
    expect(hours[16]).toBe(30);
    expect(hours[17]).toBe(30);
  });

  it("lists last weeks oldest first", () => {
    expect(lastWeeks("2026-12-09", 3)).toEqual(["2026-11-23", "2026-11-30", "2026-12-07"]);
  });

  it("reports the most common violation", () => {
    const list = insights({
      weeks: [],
      byWeekday: [0, 0, 0, 0, 90, 0, 0],
      byHour: Array(24).fill(0),
      violations: [
        { day: "x", rule: "Sperrzeit", detail: "" },
        { day: "y", rule: "Sperrzeit", detail: "" }
      ],
      dailyLimit: 60
    });
    expect(list.map((i) => i.text)).toContain("Häufigster Regelverstoß: Sperrzeit (2×).");
    expect(list.map((i) => i.text)).toContain("Meiste Bildschirmzeit am Freitag (Ø 1 h 30 min).");
  });
});
