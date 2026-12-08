import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { classifyEvent, eventsOnDay, normalizeIcsUrl, parseIcs } from "./calendar";

describe("classifyEvent (echte Titel aus Milans Kalender)", () => {
  it.each([
    ["Sebastian bei uns ", false, "PLAYDATE_HOME"],
    ["Anton bei uns", false, "PLAYDATE_HOME"],
    ["Milan bei Esben", false, "PLAYDATE_AWAY"],
    ["Bei Anton", false, "PLAYDATE_AWAY"],
    ["Kinder bei A&B", false, "PLAYDATE_AWAY"],
    ["Basketball ", false, "SPORT"],
    ["🏀 Spieltag", false, "SPORT"],
    ["Weihnachtsferien", true, "HOLIDAY"],
    ["Annette und Björn holen die Kinder ab und nehmen sie mit zum Singen", true, "APPOINTMENT"],
    ["Zahnarzt", false, "APPOINTMENT"]
  ] as const)("%s -> %s", (title, allDay, kind) => {
    expect(classifyEvent(title, allDay)).toBe(kind);
  });
});

describe("parseIcs", () => {
  const ics = readFileSync(join(__dirname, "__fixtures__/milan.ics"), "utf8");
  const events = parseIcs(ics, { from: "2026-12-01", to: "2026-12-31" });

  it("liest Kalendername, Zeiten in Berliner Zeit und erkennt die Art", () => {
    const esben = events.find((e) => e.title === "Milan bei Esben");
    expect(esben).toMatchObject({ day: "2026-12-08", start: "16:00", end: "18:00", kind: "PLAYDATE_AWAY", calendar: "Milan 💛" });
  });

  it("loest Wiederholungen auf, beachtet Verschiebungen und Absagen", () => {
    const basket = events.filter((e) => e.title === "Basketball").map((e) => `${e.day} ${e.start}`);
    expect(basket).toEqual(["2026-12-02 17:00", "2026-12-09 18:00", "2026-12-23 17:00", "2026-12-30 17:00"]);
    expect(new Set(events.map((e) => e.externalId)).size).toBe(events.length);
  });

  it("behandelt mehrtaegige Ganztagstermine (DTEND exklusiv)", () => {
    const ferien = events.find((e) => e.kind === "HOLIDAY");
    expect(ferien).toMatchObject({ day: "2026-12-23", endDay: "2027-01-08", allDay: true, start: null });
    expect(eventsOnDay(events, "2026-12-28").map((e) => e.title)).toContain("Weihnachtsferien");
  });

  it("laesst Termine ausserhalb des Fensters weg", () => {
    expect(events.some((e) => e.title.startsWith("Sebastian"))).toBe(false);
  });

  it("wandelt webcal-Links um", () => {
    expect(normalizeIcsUrl("webcal://p01-caldav.icloud.com/published/2/abc")).toBe("https://p01-caldav.icloud.com/published/2/abc");
  });
});
