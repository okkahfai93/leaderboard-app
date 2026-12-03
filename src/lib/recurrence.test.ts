import { describe, expect, it } from "vitest";
import {
  buildRRule,
  defaultRecurrence,
  describeRecurrence,
  expandRecurrence,
  parseRecurrence,
  type RecurrenceSettings,
} from "@/lib/recurrence";

const TIME_ZONE = "Asia/Kuala_Lumpur";

function settings(overrides: Partial<RecurrenceSettings> = {}): RecurrenceSettings {
  return {
    frequency: "daily",
    interval: 1,
    weekdays: [0],
    monthlyMode: "day",
    monthlyDay: 5,
    monthlyWeekday: 0,
    monthlyOrdinal: 1,
    ends: "never",
    until: "",
    count: 10,
    ...overrides,
  };
}

function expand(
  overrides: Partial<RecurrenceSettings>,
  start: string,
  season: { starts_at: string; ends_at: string },
) {
  return expandRecurrence({
    settings: settings(overrides),
    start,
    end: new Date(new Date(start).getTime() + 3 * 60 * 60 * 1000).toISOString(),
    season,
    timeZone: TIME_ZONE,
  });
}

const yearSeason = {
  starts_at: "2026-01-01T00:00:00.000Z",
  ends_at: "2026-12-31T15:59:59.000Z",
};

describe("recurrence expansion", () => {
  it("expands a daily series through the season end", () => {
    const start = "2026-01-05T10:00:00.000Z";
    const result = expand(
      { frequency: "daily", ends: "never" },
      start,
      {
        starts_at: "2026-01-01T00:00:00.000Z",
        ends_at: "2026-03-29T15:59:59.000Z",
      },
    );

    expect(result.starts[0]).toBe(start);
    expect(result.starts).toHaveLength(84);
    expect(result.starts.at(-1)).toBe("2026-03-29T10:00:00.000Z");
    expect(result.truncated).toBe(true);
  });

  it("expands weekly on selected weekdays", () => {
    const result = expand(
      { frequency: "weekly", weekdays: [0, 2], ends: "count", count: 5 },
      "2026-01-05T10:00:00.000Z",
      yearSeason,
    );

    expect(result.starts).toEqual([
      "2026-01-05T10:00:00.000Z",
      "2026-01-07T10:00:00.000Z",
      "2026-01-12T10:00:00.000Z",
      "2026-01-14T10:00:00.000Z",
      "2026-01-19T10:00:00.000Z",
    ]);
  });

  it("skips months without the selected day of month", () => {
    const result = expand(
      { frequency: "monthly", monthlyMode: "day", monthlyDay: 31, ends: "count", count: 4 },
      "2026-01-31T10:00:00.000Z",
      yearSeason,
    );

    expect(result.starts).toEqual([
      "2026-01-31T10:00:00.000Z",
      "2026-03-31T10:00:00.000Z",
      "2026-05-31T10:00:00.000Z",
      "2026-07-31T10:00:00.000Z",
    ]);
  });

  it("supports monthly nth and last weekday patterns", () => {
    const firstMonday = expand(
      {
        frequency: "monthly",
        monthlyMode: "weekday",
        monthlyWeekday: 0,
        monthlyOrdinal: 1,
        ends: "count",
        count: 3,
      },
      "2026-01-05T10:00:00.000Z",
      yearSeason,
    );
    expect(firstMonday.starts).toEqual([
      "2026-01-05T10:00:00.000Z",
      "2026-02-02T10:00:00.000Z",
      "2026-03-02T10:00:00.000Z",
    ]);

    const lastFriday = expand(
      {
        frequency: "monthly",
        monthlyMode: "weekday",
        monthlyWeekday: 4,
        monthlyOrdinal: -1,
        ends: "count",
        count: 3,
      },
      "2026-01-30T10:00:00.000Z",
      yearSeason,
    );
    expect(lastFriday.starts).toEqual([
      "2026-01-30T10:00:00.000Z",
      "2026-02-27T10:00:00.000Z",
      "2026-03-27T10:00:00.000Z",
    ]);
  });

  it("supports yearly leap-day patterns", () => {
    const result = expand(
      { frequency: "yearly", ends: "count", count: 3 },
      "2028-02-29T10:00:00.000Z",
      {
        starts_at: "2028-01-01T00:00:00.000Z",
        ends_at: "2036-12-31T15:59:59.000Z",
      },
    );

    expect(result.starts).toEqual([
      "2028-02-29T10:00:00.000Z",
      "2032-02-29T10:00:00.000Z",
      "2036-02-29T10:00:00.000Z",
    ]);
  });

  it("clips an until date to the season end", () => {
    const result = expand(
      { frequency: "weekly", weekdays: [0], ends: "until", until: "2027-01-31" },
      "2026-12-07T10:00:00.000Z",
      {
        starts_at: "2026-01-01T00:00:00.000Z",
        ends_at: "2026-12-31T15:59:59.000Z",
      },
    );

    expect(result.starts.at(-1)).toBe("2026-12-28T10:00:00.000Z");
    expect(result.truncated).toBe(true);
  });

  it("requires the pattern to include the start date", () => {
    expect(() =>
      expand(
        { frequency: "weekly", weekdays: [1], ends: "count", count: 3 },
        "2026-01-05T10:00:00.000Z",
        yearSeason,
      ),
    ).toThrow(/must include the start date/);

    expect(() =>
      expand(
        { frequency: "weekly", weekdays: [], ends: "count", count: 3 },
        "2026-01-05T10:00:00.000Z",
        yearSeason,
      ),
    ).toThrow(/at least one day/);

    expect(() =>
      expand(
        { frequency: "monthly", monthlyMode: "day", monthlyDay: 15, ends: "count", count: 3 },
        "2026-01-05T10:00:00.000Z",
        yearSeason,
      ),
    ).toThrow(/must include the start date/);
  });

  it("rejects recurring occurrences that cross the local calendar day", () => {
    expect(() =>
      expandRecurrence({
        settings: settings({ frequency: "daily", ends: "count", count: 1 }),
        start: "2026-01-05T15:30:00.000Z",
        end: "2026-01-05T16:30:00.000Z",
        season: yearSeason,
        timeZone: TIME_ZONE,
      }),
    ).toThrow(/same day/);
  });

  it("allows recurring occurrences that end on the same local day", () => {
    const result = expandRecurrence({
      settings: settings({ frequency: "daily", ends: "count", count: 1 }),
      start: "2026-01-05T10:00:00.000Z",
      end: "2026-01-05T13:00:00.000Z",
      season: yearSeason,
      timeZone: TIME_ZONE,
    });

    expect(result.starts).toEqual(["2026-01-05T10:00:00.000Z"]);
  });
});

describe("recurrence rules", () => {
  it("round-trips a weekly rule", () => {
    const start = "2026-01-05T10:00:00.000Z";
    const original = settings({
      frequency: "weekly",
      interval: 2,
      weekdays: [0, 2],
      ends: "count",
      count: 5,
    });
    const rrule = buildRRule(original, start, TIME_ZONE);
    const parsed = parseRecurrence(rrule, start, TIME_ZONE);

    expect(parsed.frequency).toBe("weekly");
    expect(parsed.interval).toBe(2);
    expect(parsed.weekdays).toEqual([0, 2]);
    expect(parsed.ends).toBe("count");
    expect(parsed.count).toBe(5);
  });

  it("round-trips a monthly nth-weekday rule", () => {
    const start = "2026-01-30T10:00:00.000Z";
    const original = settings({
      frequency: "monthly",
      monthlyMode: "weekday",
      monthlyWeekday: 4,
      monthlyOrdinal: -1,
      ends: "until",
      until: "2026-06-30",
    });
    const rrule = buildRRule(original, start, TIME_ZONE);
    const parsed = parseRecurrence(rrule, start, TIME_ZONE);

    expect(parsed.frequency).toBe("monthly");
    expect(parsed.monthlyMode).toBe("weekday");
    expect(parsed.monthlyWeekday).toBe(4);
    expect(parsed.monthlyOrdinal).toBe(-1);
    expect(parsed.ends).toBe("until");
    expect(parsed.until).toBe("2026-06-30");
  });

  it("describes common patterns", () => {
    expect(describeRecurrence(settings({ frequency: "daily" }))).toBe("Daily");
    expect(
      describeRecurrence(settings({ frequency: "weekly", weekdays: [0, 2] })),
    ).toBe("Weekly on Mon, Wed");
    expect(
      describeRecurrence(
        settings({
          frequency: "monthly",
          monthlyMode: "weekday",
          monthlyWeekday: 4,
          monthlyOrdinal: -1,
        }),
      ),
    ).toBe("Monthly on the last Friday");
    expect(describeRecurrence(settings({ frequency: "none" }))).toBe("Does not repeat");
  });

  it("treats a one-off rule as not repeating", () => {
    const rrule = buildRRule(
      settings({ frequency: "none" }),
      "2026-01-05T10:00:00.000Z",
      TIME_ZONE,
    );
    expect(describeRecurrence(rrule)).toBe("Does not repeat");
    expect(parseRecurrence(rrule, "2026-01-05T10:00:00.000Z", TIME_ZONE).frequency).toBe("none");
  });

  it("defaults to the start date's weekday, day, and ordinal", () => {
    const result = defaultRecurrence("2026-01-30T10:00:00.000Z", TIME_ZONE);
    expect(result.frequency).toBe("none");
    expect(result.weekdays).toEqual([4]);
    expect(result.monthlyDay).toBe(30);
    expect(result.monthlyWeekday).toBe(4);
    expect(result.monthlyOrdinal).toBe(-1);
  });
});
