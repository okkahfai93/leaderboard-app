import { describe, expect, it } from "vitest";
import {
  BASE_ATTENDANCE_POINTS,
  DEFAULT_LEVEL_THRESHOLDS,
  DEFAULT_STAT_VALUE,
  canCombineAward,
  computeStatDelta,
  emptyStats,
  levelForPoints,
  levelProgress,
  stageForLevel,
} from "@/lib/scoring";

describe("default stats", () => {
  it("starts all four stats at the default value", () => {
    expect(DEFAULT_STAT_VALUE).toBe(5);
    expect(emptyStats()).toEqual({ str: 5, dex: 5, int: 5, cha: 5 });
  });
});

describe("computeStatDelta", () => {
  it("maps a 10-point board game to CHA 1.75 / INT 0.75", () => {
    expect(
      computeStatDelta(10, { primary: "cha", secondary: "int", secondary_share: 30 }),
    ).toEqual({ cha: 1.75, int: 0.75 });
  });

  it("maps a 10-point Bible study to INT 1.75 / CHA 0.75", () => {
    expect(
      computeStatDelta(10, { primary: "int", secondary: "cha", secondary_share: 30 }),
    ).toEqual({ int: 1.75, cha: 0.75 });
  });

  it("rounds to two decimals", () => {
    expect(computeStatDelta(25, { primary: "cha", secondary: "int", secondary_share: 30 })).toEqual({
      cha: 4.38,
      int: 1.88,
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

describe("level and stage", () => {
  it("uses the pilot level thresholds", () => {
    expect(levelForPoints(0)).toBe(1);
    expect(levelForPoints(9)).toBe(1);
    expect(levelForPoints(10)).toBe(2);
    expect(levelForPoints(24)).toBe(2);
    expect(levelForPoints(25)).toBe(3);
    expect(levelForPoints(45)).toBe(4);
    expect(levelForPoints(174)).toBe(7);
    expect(levelForPoints(175)).toBe(8);
  });

  it("unlocks Apprentice at Level 3", () => {
    expect(stageForLevel(1)).toBe("novice");
    expect(stageForLevel(2)).toBe("novice");
    expect(stageForLevel(3)).toBe("apprentice");
    expect(stageForLevel(8)).toBe("apprentice");
  });

  it("reports progress toward the next level", () => {
    const progress = levelProgress(18, DEFAULT_LEVEL_THRESHOLDS);
    expect(progress.level).toBe(2);
    expect(progress.nextMin).toBe(25);
    expect(progress.pointsNeeded).toBe(7);
    expect(progress.percent).toBe(53);
  });
});

describe("event caps", () => {
  it("allows base plus a 30-point custom title", () => {
    expect(canCombineAward(BASE_ATTENDANCE_POINTS, 30)).toBe(true);
  });

  it("rejects anything above the 40-point event cap", () => {
    expect(canCombineAward(BASE_ATTENDANCE_POINTS, 31)).toBe(false);
    expect(canCombineAward(15, 30)).toBe(false);
  });

  it("rejects a title bonus above 30 even when base is zero", () => {
    expect(canCombineAward(0, 31)).toBe(false);
  });
});
