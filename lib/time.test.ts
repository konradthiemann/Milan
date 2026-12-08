import { describe, expect, it } from "vitest";

import { addDays, dayKey, formatDuration, formatHHMM, isDayKey, isHHMM, parseHHMM, weekStart, weekday } from "./time";

describe("time helpers", () => {
  it("computes weekday and week start (Monday)", () => {
    expect(weekday("2026-12-07")).toBe(1);
    expect(weekday("2026-12-13")).toBe(7);
    expect(weekStart("2026-12-13")).toBe("2026-12-07");
    expect(weekStart("2026-12-07")).toBe("2026-12-07");
  });

  it("adds days across DST and month boundaries", () => {
    expect(addDays("2026-03-28", 2)).toBe("2026-03-30");
    expect(addDays("2026-10-24", 2)).toBe("2026-10-26");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("uses Berlin local day for UTC timestamps", () => {
    expect(dayKey(new Date("2026-12-07T23:30:00Z"))).toBe("2026-12-08");
  });

  it("formats and parses", () => {
    expect(parseHHMM("13:15")).toBe(795);
    expect(formatHHMM(795)).toBe("13:15");
    expect(formatHHMM(1440 + 30)).toBe("00:30");
    expect(formatDuration(75)).toBe("1 h 15 min");
    expect(formatDuration(45)).toBe("45 min");
    expect(formatDuration(120)).toBe("2 h");
    expect(formatDuration(-30)).toBe("−30 min");
  });

  it("validates input", () => {
    expect(isDayKey("2026-02-30")).toBe(false);
    expect(isDayKey("2026-02-28")).toBe(true);
    expect(isHHMM("24:00")).toBe(false);
    expect(isHHMM("07:05")).toBe(true);
  });
});
