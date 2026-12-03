import { describe, expect, it } from "vitest";
import { groupEvents } from "@/features/events/groupEvents";
import type { EventSeries } from "@/types/db";
import type { EventWithRelations } from "@/types/domain";

const NOW = Date.parse("2026-01-10T12:00:00.000Z");

function makeSeries(id: string, groupId: string): EventSeries {
  return {
    id,
    season_id: "season",
    series_group_id: groupId,
    title: "Weekly Meetup",
    description: null,
    location: null,
    first_starts_at: "2026-01-05T10:00:00.000Z",
    duration_minutes: 60,
    time_zone: "UTC",
    rrule: "RRULE:FREQ=WEEKLY",
    primary_stat: null,
    secondary_stat: null,
    created_by: null,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  };
}

function makeEvent(
  id: string,
  startsAt: string,
  overrides: Partial<EventWithRelations> = {},
): EventWithRelations {
  return {
    id,
    season_id: "season",
    title: overrides.title ?? "Event",
    description: null,
    location: null,
    starts_at: startsAt,
    ends_at: new Date(new Date(startsAt).getTime() + 60 * 60 * 1000).toISOString(),
    status: "published",
    primary_stat: null,
    secondary_stat: null,
    series_id: null,
    series_starts_at: null,
    series_group_id: null,
    created_by: null,
    created_at: startsAt,
    updated_at: startsAt,
    participation: null,
    series: null,
    series_group: null,
    ...overrides,
  };
}

describe("groupEvents", () => {
  it("keeps standalone events as individual groups", () => {
    const events = [
      makeEvent("a", "2026-01-12T10:00:00.000Z"),
      makeEvent("b", "2026-01-20T10:00:00.000Z"),
    ];

    const result = groupEvents(events, NOW);

    expect(result.upcoming).toHaveLength(2);
    expect(result.upcoming.map((group) => group.key)).toEqual(["event:a", "event:b"]);
    expect(result.upcoming.every((group) => !group.isSeries)).toBe(true);
  });

  it("collapses a series and uses the next occurrence as the focus", () => {
    const series = makeSeries("series-1", "group-1");
    const events = [
      makeEvent("past", "2026-01-05T10:00:00.000Z", {
        series_id: series.id,
        series_starts_at: "2026-01-05T10:00:00.000Z",
        series_group_id: series.series_group_id,
        series,
        series_group: series,
      }),
      makeEvent("next", "2026-01-12T10:00:00.000Z", {
        series_id: series.id,
        series_starts_at: "2026-01-12T10:00:00.000Z",
        series_group_id: series.series_group_id,
        series,
        series_group: series,
      }),
      makeEvent("later", "2026-01-19T10:00:00.000Z", {
        series_id: series.id,
        series_starts_at: "2026-01-19T10:00:00.000Z",
        series_group_id: series.series_group_id,
        series,
        series_group: series,
      }),
    ];

    const result = groupEvents(events, NOW);

    expect(result.upcoming).toHaveLength(1);
    expect(result.past).toHaveLength(0);
    expect(result.upcoming[0].key).toBe("series:group-1");
    expect(result.upcoming[0].focusEvent.id).toBe("next");
    expect(result.upcoming[0].upcomingCount).toBe(2);
    expect(result.upcoming[0].pastCount).toBe(1);
    expect(result.upcoming[0].totalCount).toBe(3);
  });

  it("puts an all-past series in the past section using the latest occurrence", () => {
    const series = makeSeries("series-1", "group-1");
    const events = [
      makeEvent("first", "2026-01-01T10:00:00.000Z", {
        series_id: series.id,
        series_group_id: series.series_group_id,
        series,
        series_group: series,
      }),
      makeEvent("last", "2026-01-05T10:00:00.000Z", {
        series_id: series.id,
        series_group_id: series.series_group_id,
        series,
        series_group: series,
      }),
    ];

    const result = groupEvents(events, NOW);

    expect(result.upcoming).toHaveLength(0);
    expect(result.past).toHaveLength(1);
    expect(result.past[0].focusEvent.id).toBe("last");
  });

  it("keeps a detached occurrence in its logical group", () => {
    const series = makeSeries("series-1", "group-1");
    const detached = makeEvent("detached", "2026-01-12T10:00:00.000Z", {
      series_id: null,
      series_starts_at: null,
      series_group_id: series.series_group_id,
      series: null,
      series_group: series,
    });
    const attached = makeEvent("attached", "2026-01-19T10:00:00.000Z", {
      series_id: series.id,
      series_group_id: series.series_group_id,
      series,
      series_group: series,
    });

    const result = groupEvents([detached, attached], NOW);

    expect(result.upcoming).toHaveLength(1);
    expect(result.upcoming[0].events.map((event) => event.id)).toEqual([
      "detached",
      "attached",
    ]);
    expect(result.upcoming[0].isSeries).toBe(true);
  });

  it("sorts upcoming groups by focus start and past groups by latest end", () => {
    const first = makeEvent("first", "2026-01-12T10:00:00.000Z");
    const second = makeEvent("second", "2026-01-11T10:00:00.000Z");
    const older = makeEvent("older", "2026-01-01T10:00:00.000Z");
    const newer = makeEvent("newer", "2026-01-05T10:00:00.000Z");

    const result = groupEvents([first, second, older, newer], NOW);

    expect(result.upcoming.map((group) => group.focusEvent.id)).toEqual(["second", "first"]);
    expect(result.past.map((group) => group.focusEvent.id)).toEqual(["newer", "older"]);
  });
});
