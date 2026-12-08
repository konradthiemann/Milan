import { describe, expect, it } from "vitest";

import { TIPS, tipForDay } from "./tips";

describe("tipForDay", () => {
  it("ist für einen Tag stabil und wechselt am nächsten", () => {
    expect(tipForDay("2026-12-08")).toBe(tipForDay("2026-12-08"));
    expect(tipForDay("2026-12-08")).not.toBe(tipForDay("2026-12-09"));
  });

  it("geht alle Tipps reihum durch", () => {
    const seen = new Set(Array.from({ length: TIPS.length }, (_, i) => tipForDay(`2026-12-${String(i + 1).padStart(2, "0")}`)));
    expect(seen.size).toBe(TIPS.length);
  });
});
