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

export const DEFAULT_STAT_VALUE = 1;
export const BASE_ATTENDANCE_POINTS = 10;
export const EVENT_POINT_CAP = 16;
export const TITLE_POINT_MIN = 1;
export const TITLE_POINT_MAX = 3;
export const TITLES_PER_EVENT_MAX = 2;
export const TITLE_POINTS_PER_EVENT_MAX = 6;
export const TITLE_POINT_CAP = TITLE_POINTS_PER_EVENT_MAX;
export const CONVERSION_RATE = 0.25;
export const DEFAULT_SECONDARY_SHARE = 40;

export const GENERAL_STAT_PROFILE: StatProfile = { mode: "all" };

export function eventStatProfile(event: {
  primary_stat: StatCode | null;
  secondary_stat: StatCode | null;
}): StatProfile {
  if (!event.primary_stat) return GENERAL_STAT_PROFILE;
  return {
    primary: event.primary_stat,
    secondary: event.secondary_stat,
    secondary_share: event.secondary_stat ? DEFAULT_SECONDARY_SHARE : 0,
  };
}

export const DEFAULT_LEVEL_THRESHOLDS: LevelThreshold[] = [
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
];

export const STAGE_THRESHOLDS: Array<{
  stage: string;
  minLevel: number;
  minTotalStat: number | null;
  minEvents: number;
}> = [
  { stage: "novice", minLevel: 1, minTotalStat: null, minEvents: 0 },
  { stage: "apprentice", minLevel: 3, minTotalStat: null, minEvents: 0 },
  { stage: "adept", minLevel: 5, minTotalStat: 16, minEvents: 0 },
  { stage: "veteran", minLevel: 7, minTotalStat: 24, minEvents: 0 },
  { stage: "champion", minLevel: 9, minTotalStat: 31, minEvents: 0 },
  { stage: "awakened", minLevel: 10, minTotalStat: 34, minEvents: 12 },
];

export const COMMON_TITLE_BONUSES: Record<string, number> = {
  helper: 1,
  host: 2,
};

export const COMMON_TITLE_STATS: Record<string, StatCode | "all"> = {
  helper: "all",
  host: "cha",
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
  if (!profile || points <= 0) return {};

  if (profile.mode === "all") {
    const even = round2((points * CONVERSION_RATE) / STAT_KEYS.length);
    if (even === 0) return {};
    return { str: even, dex: even, int: even, cha: even };
  }

  if (!profile.primary) return {};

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

export function stageFor(
  level: number,
  stats: Partial<StatTotals> | null | undefined,
  attendedEvents: number,
): string {
  const total = STAT_KEYS.reduce((sum, stat) => sum + statTotal(stats, stat), 0);
  let stage = "novice";
  for (const threshold of STAGE_THRESHOLDS) {
    const meetsLevel = level >= threshold.minLevel;
    const meetsTotal = threshold.minTotalStat === null || total >= threshold.minTotalStat;
    const meetsEvents = attendedEvents >= threshold.minEvents;
    if (meetsLevel && meetsTotal && meetsEvents) stage = threshold.stage;
  }
  return stage;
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

export function canAddTitle(
  existingTitles: Array<{ bonus_points: number }>,
  newTitle: { bonus_points: number },
): boolean {
  if (newTitle.bonus_points < TITLE_POINT_MIN || newTitle.bonus_points > TITLE_POINT_MAX) {
    return false;
  }
  if (
    existingTitles.some(
      (title) => title.bonus_points < TITLE_POINT_MIN || title.bonus_points > TITLE_POINT_MAX,
    )
  ) {
    return false;
  }
  if (existingTitles.length >= TITLES_PER_EVENT_MAX) return false;
  const total = existingTitles.reduce((sum, title) => sum + title.bonus_points, newTitle.bonus_points);
  return total <= TITLE_POINTS_PER_EVENT_MAX;
}

export function titleCarriesPoints(bonusPoints: number): boolean {
  return bonusPoints > 0;
}
