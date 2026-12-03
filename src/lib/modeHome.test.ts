import { describe, expect, it } from "vitest";
import {
  EVENTS_PATH,
  LEADERBOARD_PATH,
  homeCtaLabel,
  homeLabel,
  homePath,
} from "@/lib/modeHome";

describe("mode home", () => {
  it("sends Standard Mode to events", () => {
    expect(EVENTS_PATH).toBe("/events");
    expect(homePath(false)).toBe("/events");
    expect(homeLabel(false)).toBe("Events");
    expect(homeCtaLabel(false)).toBe("Browse events");
  });

  it("sends Adventure Mode to the leaderboard", () => {
    expect(LEADERBOARD_PATH).toBe("/leaderboard");
    expect(homePath(true)).toBe("/leaderboard");
    expect(homeLabel(true)).toBe("Leaderboard");
    expect(homeCtaLabel(true)).toBe("Open the leaderboard");
  });
});
