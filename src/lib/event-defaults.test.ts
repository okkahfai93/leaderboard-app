import { describe, expect, it } from "vitest";
import {
  defaultEventWindow,
  defaultQuickDate,
  isAllDayRange,
  nextRoundHour,
  quickEventWindow,
} from "@/lib/event-defaults";

describe("nextRoundHour", () => {
  it("rounds up to the next hour", () => {
    expect(nextRoundHour(new Date(2026, 11, 4, 18, 42))).toEqual(
      new Date(2026, 11, 4, 19, 0, 0, 0),
    );
  });

  it("advances even when already on the hour", () => {
    expect(nextRoundHour(new Date(2026, 11, 4, 18, 0))).toEqual(
      new Date(2026, 11, 4, 19, 0, 0, 0),
    );
  });

  it("rolls over midnight", () => {
    expect(nextRoundHour(new Date(2026, 11, 4, 23, 30))).toEqual(
      new Date(2026, 11, 5, 0, 0, 0, 0),
    );
  });
});

describe("defaultEventWindow", () => {
  it("starts at the next round hour and lasts one hour", () => {
    const window = defaultEventWindow(new Date(2026, 11, 4, 18, 42));
    const start = new Date(window.start);
    const end = new Date(window.end);
    expect(start.getHours()).toBe(19);
    expect(start.getMinutes()).toBe(0);
    expect(end.getTime() - start.getTime()).toBe(60 * 60 * 1000);
  });
});

describe("defaultQuickDate", () => {
  it("defaults to tomorrow's local date", () => {
    expect(defaultQuickDate(new Date(2026, 11, 4, 18, 42))).toBe("2026-12-05");
  });
});

describe("quickEventWindow", () => {
  it("spans local midnight to the next local midnight", () => {
    const window = quickEventWindow("2026-12-04");
    const start = new Date(window.start);
    const end = new Date(window.end);
    expect(start.getFullYear()).toBe(2026);
    expect(start.getMonth()).toBe(11);
    expect(start.getDate()).toBe(4);
    expect(start.getHours()).toBe(0);
    expect(start.getMinutes()).toBe(0);
    expect(end.getDate()).toBe(5);
    expect(end.getHours()).toBe(0);
  });

  it("rolls over month and year boundaries", () => {
    const window = quickEventWindow("2026-12-31");
    const end = new Date(window.end);
    expect(end.getFullYear()).toBe(2027);
    expect(end.getMonth()).toBe(0);
    expect(end.getDate()).toBe(1);
  });
});

describe("isAllDayRange", () => {
  it("accepts a quick event window", () => {
    const window = quickEventWindow("2026-12-04");
    expect(isAllDayRange(window.start, window.end)).toBe(true);
  });

  it("rejects timed ranges", () => {
    const start = new Date(2026, 11, 4, 18, 0);
    expect(isAllDayRange(start, new Date(start.getTime() + 60 * 60 * 1000))).toBe(false);
    expect(isAllDayRange(start, new Date(start.getTime() + 3 * 60 * 60 * 1000))).toBe(false);
  });

  it("rejects invalid dates", () => {
    expect(isAllDayRange("not-a-date", "also-not")).toBe(false);
  });
});
