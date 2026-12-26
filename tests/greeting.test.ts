import { describe, expect, it } from "vitest";

import { getGreeting } from "@/domain/greeting";
import { formatDayMonth } from "@/domain/quotes/format";

describe("getGreeting", () => {
  it.each([
    ["2026-01-15T07:00:00Z", "Bom dia"],
    ["2026-01-15T11:00:00Z", "Boa tarde"],
    ["2026-07-15T17:59:00Z", "Boa tarde"],
    ["2026-07-15T18:00:00Z", "Boa noite"],
    ["2026-01-14T23:30:00Z", "Boa noite"],
  ])("uses Swiss time for %s", (now, expected) => {
    expect(getGreeting(new Date(now)).join(" ")).toBe(expected);
  });
});

describe("formatDayMonth", () => {
  it("splits a stored date", () => {
    expect(formatDayMonth("2026-09-03")).toEqual({ day: "3", month: "set" });
  });

  it("ignores missing or invalid dates", () => {
    expect(formatDayMonth(null)).toBeNull();
    expect(formatDayMonth("2026-13-01")).toBeNull();
  });
});
