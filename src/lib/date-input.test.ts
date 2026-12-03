import { describe, expect, it } from "vitest";
import {
  parseLocalInput,
  timeFromLocalInput,
  toLocalDate,
  toLocalDateTime,
  withTime,
} from "@/lib/date-input";

describe("date input helpers", () => {
  it("round-trips a local datetime string", () => {
    const date = new Date(2026, 11, 4, 18, 30);
    expect(toLocalDateTime(date)).toBe("2026-12-04T18:30");

    const parsed = parseLocalInput("2026-12-04T18:30");
    expect(parsed?.getTime()).toBe(date.getTime());
  });

  it("round-trips a local date string", () => {
    const date = new Date(2026, 11, 4, 0, 0);
    expect(toLocalDate(date)).toBe("2026-12-04");

    const parsed = parseLocalInput("2026-12-04", "date");
    expect(parsed?.getFullYear()).toBe(2026);
    expect(parsed?.getMonth()).toBe(11);
    expect(parsed?.getDate()).toBe(4);
  });

  it("keeps the day while applying a picked time", () => {
    const day = new Date(2026, 11, 4, 9, 15);
    expect(toLocalDateTime(withTime(day, "19:45"))).toBe("2026-12-04T19:45");
  });

  it("ignores empty or invalid values", () => {
    expect(parseLocalInput("")).toBeUndefined();
    expect(parseLocalInput("not-a-date")).toBeUndefined();
    expect(timeFromLocalInput("2026-12-04")).toBe("");
    expect(timeFromLocalInput("2026-12-04T07:05")).toBe("07:05");
  });
});
