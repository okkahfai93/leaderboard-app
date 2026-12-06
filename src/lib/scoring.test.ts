import { describe, expect, it } from "vitest";
import {
  BASE_ATTENDANCE_POINTS,
  DEFAULT_LEVEL_THRESHOLDS,
  DEFAULT_STAT_VALUE,
  GENERAL_STAT_PROFILE,
  canAddTitle,
  canCombineAward,
  computeStatDelta,
  emptyStats,
  eventStatProfile,
  levelForPoints,
  levelProgress,
  stageFor,
} from "@/lib/scoring";

describe("default stats", () => {
  it("starts all four stats at the baseline of 1", () => {
    expect(DEFAULT_STAT_VALUE).toBe(1);
    expect(emptyStats()).toEqual({ str: 1, dex: 1, int: 1, cha: 1 });
  });
});

describe("computeStatDelta", () => {
  it("splits a 10-point General event evenly at 0.63 per stat", () => {
    expect(computeStatDelta(10, GENERAL_STAT_PROFILE)).toEqual({
      str: 0.63,
      dex: 0.63,
      int: 0.63,
      cha: 0.63,
    });
  });

  it("splits a typed 10-point event 6/4 by default (CHA 1.50 / INT 1.00)", () => {
    expect(computeStatDelta(10, { primary: "cha", secondary: "int" })).toEqual({
      cha: 1.5,
      int: 1,
    });
  });

  it("maps a 10-point board game to CHA 1.50 / INT 1.00", () => {
    expect(
      computeStatDelta(10, { primary: "cha", secondary: "int", secondary_share: 40 }),
    ).toEqual({ cha: 1.5, int: 1 });
  });

  it("maps a 10-point Bible study to INT 1.50 / CHA 1.00", () => {
    expect(
      computeStatDelta(10, { primary: "int", secondary: "cha", secondary_share: 40 }),
    ).toEqual({ int: 1.5, cha: 1 });
  });

  it("still respects an explicit non-default share", () => {
    expect(
      computeStatDelta(10, { primary: "cha", secondary: "int", secondary_share: 30 }),
    ).toEqual({ cha: 1.75, int: 0.75 });
  });

  it("converts single-stat title points at 25%", () => {
    expect(computeStatDelta(1, { primary: "str", secondary: null })).toEqual({ str: 0.25 });
    expect(computeStatDelta(2, { primary: "int", secondary: null })).toEqual({ int: 0.5 });
    expect(computeStatDelta(3, { primary: "cha", secondary: null })).toEqual({ cha: 0.75 });
  });

  it("rounds to two decimals", () => {
    expect(computeStatDelta(10, { primary: "cha", secondary: "int", secondary_share: 40 })).toEqual({
      cha: 1.5,
      int: 1,
    });
  });

  it("gives the primary stat all growth when no secondary exists", () => {
    expect(computeStatDelta(10, { primary: "str", secondary: null })).toEqual({ str: 2.5 });
  });

  it("ignores a secondary that duplicates the primary", () => {
    expect(computeStatDelta(10, { primary: "dex", secondary: "dex", secondary_share: 30 })).toEqual({
      dex: 2.5,
    });
  });

  it("returns no delta for zero points or a missing primary", () => {
    expect(computeStatDelta(0, { primary: "cha", secondary: "int", secondary_share: 30 })).toEqual({});
    expect(computeStatDelta(10, {})).toEqual({});
  });
});

describe("eventStatProfile", () => {
  it("treats an event without stats as General all-round", () => {
    expect(eventStatProfile({ primary_stat: null, secondary_stat: null })).toEqual(
      GENERAL_STAT_PROFILE,
    );
  });

  it("gives a primary-only event 100% of growth", () => {
    expect(eventStatProfile({ primary_stat: "str", secondary_stat: null })).toEqual({
      primary: "str",
      secondary: null,
      secondary_share: 0,
    });
  });

  it("uses a fixed 60/40 split when a secondary is set", () => {
    expect(eventStatProfile({ primary_stat: "cha", secondary_stat: "int" })).toEqual({
      primary: "cha",
      secondary: "int",
      secondary_share: 40,
    });
  });
});

describe("level and stage", () => {
  it("uses the 12-week level thresholds", () => {
    expect(DEFAULT_LEVEL_THRESHOLDS).toEqual([
      { level: 1, min_points: 0 },
      { level: 2, min_points: 10 },
      { level: 3, min_points: 20 },
      { level: 4, min_points: 35 },
      { level: 5, min_points: 50 },
      { level: 6, min_points: 65 },
      { level: 7, min_points: 80 },
      { level: 8, min_points: 95 },
      { level: 9, min_points: 110 },
      { level: 10, min_points: 120 },
    ]);
    expect(levelForPoints(0)).toBe(1);
    expect(levelForPoints(9)).toBe(1);
    expect(levelForPoints(10)).toBe(2);
    expect(levelForPoints(110)).toBe(9);
    expect(levelForPoints(120)).toBe(10);
  });

  it("evaluates stages with level, total stats, and attended events", () => {
    expect(stageFor(1, { str: 1, dex: 1, int: 1, cha: 1 }, 0)).toBe("novice");
    expect(stageFor(3, { str: 1, dex: 1, int: 1, cha: 1 }, 2)).toBe("novice");
    expect(stageFor(5, { str: 4, dex: 4, int: 4, cha: 4 }, 5)).toBe("adept");
    expect(stageFor(9, { str: 8, dex: 8, int: 8, cha: 7 }, 11)).toBe("champion");
    expect(stageFor(10, { str: 8.5, dex: 8.5, int: 8.5, cha: 8.5 }, 12)).toBe("awakened");
  });

  it("promotes to Champion at Level 7 and 24 total stats", () => {
    expect(stageFor(7, { str: 6, dex: 6, int: 6, cha: 6 }, 8)).toBe("champion");
    expect(stageFor(6, { str: 6, dex: 6, int: 6, cha: 6 }, 8)).toBe("adept");
    expect(stageFor(7, { str: 6, dex: 6, int: 6, cha: 5.9 }, 8)).toBe("adept");
  });

  it("promotes to Adept at Level 4 and 14 total stats", () => {
    expect(stageFor(4, { str: 3.5, dex: 3.5, int: 3.5, cha: 3.5 }, 4)).toBe("adept");
    expect(stageFor(3, { str: 3.5, dex: 3.5, int: 3.5, cha: 3.5 }, 4)).toBe("novice");
    expect(stageFor(4, { str: 3.5, dex: 3.5, int: 3.5, cha: 3.4 }, 4)).toBe("novice");
  });

  it("keeps a missed event below Awakened", () => {
    expect(stageFor(9, { str: 8, dex: 8, int: 8, cha: 7.5 }, 11)).toBe("champion");
    expect(stageFor(10, { str: 8.5, dex: 8.5, int: 8.5, cha: 8.5 }, 11)).toBe("champion");
  });

  it("reports progress toward the next level", () => {
    const progress = levelProgress(18, DEFAULT_LEVEL_THRESHOLDS);
    expect(progress.level).toBe(2);
    expect(progress.nextMin).toBe(20);
    expect(progress.pointsNeeded).toBe(2);
    expect(progress.percent).toBe(80);
  });
});

describe("event and title caps", () => {
  it("allows base plus a three-point title within 16 points", () => {
    expect(canCombineAward(BASE_ATTENDANCE_POINTS, 3)).toBe(true);
  });

  it("rejects anything above the 16-point event cap", () => {
    expect(canCombineAward(BASE_ATTENDANCE_POINTS, 7)).toBe(false);
    expect(canCombineAward(15, 3)).toBe(false);
  });

  it("enforces at most two titles and a combined +6", () => {
    const three = { bonus_points: 3 };
    expect(canAddTitle([], three)).toBe(true);
    expect(canAddTitle([three], { bonus_points: 3 })).toBe(true);
    expect(canAddTitle([three, three], { bonus_points: 1 })).toBe(false);
    expect(canAddTitle([three], { bonus_points: 4 })).toBe(false);
    expect(canAddTitle([{ bonus_points: 0 }], three)).toBe(false);
    expect(canAddTitle([], { bonus_points: 0 })).toBe(false);
  });
});
