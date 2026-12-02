import { describe, expect, it } from "vitest";
import { eventHasStarted, eventShareUrl } from "@/lib/event-share";

describe("event share links", () => {
  it("uses separate RSVP and join paths", () => {
    expect(eventShareUrl("event-1", "rsvp")).toBe(
      `${window.location.origin}/e/event-1/rsvp`,
    );
    expect(eventShareUrl("event-1", "join")).toBe(
      `${window.location.origin}/e/event-1/join`,
    );
  });
});

describe("eventHasStarted", () => {
  it("unlocks at the configured datetime", () => {
    const startsAt = new Date(2026, 11, 2, 18, 0).toISOString();
    expect(eventHasStarted(startsAt, new Date(2026, 11, 2, 17, 59).getTime())).toBe(false);
    expect(eventHasStarted(startsAt, new Date(2026, 11, 2, 18, 0).getTime())).toBe(true);
  });

  it("unlocks at the start of a date-only event", () => {
    const startsAt = new Date(2026, 11, 2, 0, 0).toISOString();
    expect(eventHasStarted(startsAt, new Date(2026, 11, 1, 23, 59).getTime())).toBe(false);
    expect(eventHasStarted(startsAt, new Date(2026, 11, 2, 0, 0).getTime())).toBe(true);
  });

  it("treats a bare date as local midnight", () => {
    expect(eventHasStarted("2026-12-02", new Date(2026, 11, 1, 23, 59).getTime())).toBe(false);
    expect(eventHasStarted("2026-12-02", new Date(2026, 11, 2, 0, 0).getTime())).toBe(true);
  });
});
