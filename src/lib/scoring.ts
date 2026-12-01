import type { LevelThreshold, StatCode, StatProfile, StatTotals } from "@/types/db";

export const STAT_KEYS: StatCode[] = ["str", "dex", "int", "cha"];

export const STAT_META: Record<
  StatCode,
  { short: string; name: string; color: string; role: string; blurb: string }
> = {
  str: {
    short: "STR",
    name: "Strength",
    color: "#ff8a5c",
    role: "Physical effort",
    blurb: "Showing up for the physical work and holding the line with others.",
  },
  dex: {
    short: "DEX",
    name: "Dexterity",
    color: "#5ff0d0",
    role: "Skill and precision",
    blurb: "Coordination, craft, quick thinking, and hands-on contribution.",
  },
  int: {
    short: "INT",
    name: "Intelligence",
    color: "#6cb8ff",
    role: "Knowledge",
    blurb: "Learning, problem solving, and strategic thinking.",
  },
  cha: {
    short: "CHA",
    name: "Charisma",
    color: "#ffd479",
    role: "Social presence",
    blurb: "Welcoming people, building community, and caring for others.",
  },
};

export const DEFAULT_STAT_VALUE = 5;
export const BASE_ATTENDANCE_POINTS = 10;
export const EVENT_POINT_CAP = 40;
export const TITLE_POINT_CAP = 30;
export const CONVERSION_RATE = 0.25;
export const DEFAULT_SECONDARY_SHARE = 30;

export const DEFAULT_LEVEL_THRESHOLDS: LevelThreshold[] = [
  { level: 1, min_points: 0 },
  { level: 2, min_points: 10 },
  { level: 3, min_points: 25 },
  { level: 4, min_points: 45 },
  { level: 5, min_points: 70 },
  { level: 6, min_points: 100 },
  { level: 7, min_points: 135 },
  { level: 8, min_points: 175 },
  { level: 9, min_points: 220 },
  { level: 10, min_points: 270 },
];

export const COMMON_TITLE_BONUSES: Record<string, number> = {
  volunteer: 15,
  judge: 25,
  organizer: 25,
  mvp: 15,
};

export const ROLE_PROFILES: Record<string, StatProfile> = {
  volunteer: { primary: "cha", secondary: "int", secondary_share: 30 },
  judge: { primary: "int", secondary: "cha", secondary_share: 30 },
  organizer: { primary: "int", secondary: "cha", secondary_share: 30 },
  mvp: { primary: "cha", secondary: "int", secondary_share: 30 },
};

export function statTotal(stats: Partial<StatTotals> | null | undefined, stat: StatCode): number {
  return Number(stats?.[stat] ?? 0);
}

export function emptyStats(): StatTotals {
  return {
    str: DEFAULT_STAT_VALUE,
    dex: DEFAULT_STAT_VALUE,
    int: DEFAULT_STAT_VALUE,
    cha: DEFAULT_STAT_VALUE,
  };
}

export function highestStat(stats: Partial<StatTotals> | null | undefined): StatCode {
  return STAT_KEYS.reduce((best, key) =>
    statTotal(stats, key) > statTotal(stats, best) ? key : best,
  STAT_KEYS[0]);
}

export function computeStatDelta(
  points: number,
  profile: StatProfile | null | undefined,
): Partial<StatTotals> {
  if (!profile?.primary || points <= 0) return {};

  const primary = profile.primary;
  let secondary: StatCode | null =
    profile.secondary && profile.secondary !== primary ? profile.secondary : null;
  const share = secondary
    ? Math.max(0, Math.min(100, Number(profile.secondary_share ?? DEFAULT_SECONDARY_SHARE)))
    : 0;

  if (!secondary) secondary = null;

  const result: Partial<StatTotals> = {};
  const primaryDelta = round2(points * CONVERSION_RATE * ((100 - share) / 100));
  if (primaryDelta !== 0) result[primary] = primaryDelta;

  if (secondary) {
    const secondaryDelta = round2(points * CONVERSION_RATE * (share / 100));
    if (secondaryDelta !== 0) result[secondary] = secondaryDelta;
  }

  return result;
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function levelForPoints(
  points: number,
  thresholds: LevelThreshold[] = DEFAULT_LEVEL_THRESHOLDS,
): number {
  const positive = Math.max(0, points);
  const sorted = [...thresholds].sort((a, b) => a.min_points - b.min_points);
  let level = 1;
  for (const threshold of sorted) {
    if (threshold.min_points <= positive) level = threshold.level;
    else break;
  }
  return level;
}

export function stageForLevel(level: number): "novice" | "apprentice" {
  return level >= 3 ? "apprentice" : "novice";
}

export function stageLabel(stage: string | null | undefined): string {
  if (!stage) return "Novice";
  return stage.charAt(0).toUpperCase() + stage.slice(1);
}

export interface LevelProgress {
  level: number;
  currentMin: number;
  nextMin: number | null;
  pointsIntoLevel: number;
  pointsNeeded: number;
  percent: number;
}

export function levelProgress(
  points: number,
  thresholds: LevelThreshold[] = DEFAULT_LEVEL_THRESHOLDS,
): LevelProgress {
  const sorted = [...thresholds].sort((a, b) => a.min_points - b.min_points);
  const level = levelForPoints(points, sorted);
  const current = sorted.find((t) => t.level === level) ?? { level: 1, min_points: 0 };
  const next = sorted.find((t) => t.level === level + 1) ?? null;

  if (!next) {
    return {
      level,
      currentMin: current.min_points,
      nextMin: null,
      pointsIntoLevel: Math.max(0, points - current.min_points),
      pointsNeeded: 0,
      percent: 100,
    };
  }

  const span = Math.max(1, next.min_points - current.min_points);
  const into = Math.max(0, Math.min(span, points - current.min_points));
  return {
    level,
    currentMin: current.min_points,
    nextMin: next.min_points,
    pointsIntoLevel: into,
    pointsNeeded: Math.max(0, next.min_points - points),
    percent: Math.round((into / span) * 100),
  };
}

export function canCombineAward(basePoints: number, titleBonus: number): boolean {
  return basePoints + titleBonus <= EVENT_POINT_CAP && titleBonus <= TITLE_POINT_CAP;
}

export function titleCarriesPoints(bonusPoints: number): boolean {
  return bonusPoints > 0;
}
