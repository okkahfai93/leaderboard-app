import { Frequency, RRule, type Options } from "rrule";
import i18n from "@/i18n";

export const COMMUNITY_TIME_ZONE_FALLBACK = "Asia/Kuala_Lumpur";

export type RepeatFrequency = "none" | "daily" | "weekly" | "monthly" | "yearly";
export type RecurrenceEnd = "never" | "until" | "count";
export type MonthlyMode = "day" | "weekday";

export interface RecurrenceSettings {
  frequency: RepeatFrequency;
  interval: number;
  weekdays: number[];
  monthlyMode: MonthlyMode;
  monthlyDay: number;
  monthlyWeekday: number;
  monthlyOrdinal: number;
  ends: RecurrenceEnd;
  until: string;
  count: number;
}

export interface RecurrenceSeason {
  starts_at: string;
  ends_at: string;
}

export interface ExpandedRecurrence {
  starts: string[];
  rrule: string;
  truncated: boolean;
  total: number;
}

export const WEEKDAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export const WEEKDAY_LONG_KEYS = [
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
  "sun",
] as const;

const ORDINAL_KEYS: Record<number, "first" | "second" | "third" | "fourth" | "last"> = {
  1: "first",
  2: "second",
  3: "third",
  4: "fourth",
  [-1]: "last",
};

interface WallClockParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

const partsFormatterCache = new Map<string, Intl.DateTimeFormat>();

function partsFormatter(timeZone: string): Intl.DateTimeFormat {
  const cached = partsFormatterCache.get(timeZone);
  if (cached) return cached;
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  partsFormatterCache.set(timeZone, formatter);
  return formatter;
}

function partsInZone(date: Date, timeZone: string): WallClockParts {
  const parts = partsFormatter(timeZone).formatToParts(date);
  const values: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== "literal") values[part.type] = Number(part.value);
  }
  return {
    year: values.year,
    month: values.month,
    day: values.day,
    hour: values.hour,
    minute: values.minute,
    second: values.second,
  };
}

function floatingDate(parts: WallClockParts): Date {
  return new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second),
  );
}

function partsFromFloating(date: Date): WallClockParts {
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes(),
    second: date.getUTCSeconds(),
  };
}

function offsetMs(date: Date, timeZone: string): number {
  const parts = partsInZone(date, timeZone);
  return floatingDate(parts).getTime() - date.getTime();
}

function wallClockToUtc(parts: WallClockParts, timeZone: string): Date {
  const utcGuess = floatingDate(parts).getTime();
  const offset = offsetMs(new Date(utcGuess), timeZone);
  return new Date(utcGuess - offset);
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function weekdayIndex(parts: WallClockParts): number {
  return (new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay() + 6) % 7;
}

function defaultOrdinal(parts: WallClockParts): number {
  const lastDay = daysInMonth(parts.year, parts.month);
  return parts.day + 7 > lastDay ? -1 : Math.min(4, Math.ceil(parts.day / 7));
}

function startParts(start: string | Date, timeZone: string): WallClockParts {
  return partsInZone(new Date(start), timeZone);
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function floatingDateString(date: Date): string {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

function localDateString(date: Date, timeZone: string): string {
  const parts = partsInZone(date, timeZone);
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
}

function parseDateOnly(value: string): WallClockParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: 23,
    minute: 59,
    second: 59,
  };
}

export function defaultRecurrence(start: string | Date, timeZone: string): RecurrenceSettings {
  const parts = startParts(start, timeZone);
  return {
    frequency: "none",
    interval: 1,
    weekdays: [weekdayIndex(parts)],
    monthlyMode: "day",
    monthlyDay: parts.day,
    monthlyWeekday: weekdayIndex(parts),
    monthlyOrdinal: defaultOrdinal(parts),
    ends: "never",
    until: "",
    count: 10,
  };
}

function buildRuleOptions(
  settings: RecurrenceSettings,
  start: string | Date,
  timeZone: string,
): Options {
  const parts = startParts(start, timeZone);
  const interval = Math.max(1, Math.floor(settings.interval || 1));
  if (settings.frequency === "weekly" && settings.weekdays.length === 0) {
    throw new Error(i18n.t("recurrence.errors.chooseWeekday"));
  }
  const options: Options = {
    freq: Frequency.DAILY,
    dtstart: floatingDate(parts),
    interval,
    wkst: RRule.MO,
    count: null,
    until: null,
    tzid: null,
    bysetpos: null,
    bymonth: null,
    bymonthday: null,
    bynmonthday: null,
    byyearday: null,
    byweekno: null,
    byweekday: null,
    bynweekday: null,
    byhour: null,
    byminute: null,
    bysecond: null,
    byeaster: null,
  };

  switch (settings.frequency) {
    case "daily":
      options.freq = Frequency.DAILY;
      break;
    case "weekly":
      options.freq = Frequency.WEEKLY;
      options.byweekday = settings.weekdays.length
        ? settings.weekdays
        : [weekdayIndex(parts)];
      break;
    case "monthly":
      options.freq = Frequency.MONTHLY;
      if (settings.monthlyMode === "weekday") {
        options.byweekday = [settings.monthlyWeekday];
        options.bysetpos = [settings.monthlyOrdinal || 1];
      } else {
        options.bymonthday = [Math.max(1, Math.min(31, settings.monthlyDay))];
      }
      break;
    case "yearly":
      options.freq = Frequency.YEARLY;
      options.bymonth = [parts.month];
      options.bymonthday = [parts.day];
      break;
    case "none":
    default:
      options.freq = Frequency.DAILY;
      options.count = 1;
      break;
  }

  if (settings.frequency !== "none") {
    if (settings.ends === "count") {
      options.count = Math.max(1, Math.min(200, Math.floor(settings.count || 1)));
    } else if (settings.ends === "until") {
      const untilParts = parseDateOnly(settings.until);
      if (!untilParts) throw new Error(i18n.t("recurrence.errors.invalidEnd"));
      options.until = floatingDate(untilParts);
    }
  }

  return options;
}

function rruleLine(rule: RRule): string {
  const line = rule
    .toString()
    .split("\n")
    .find((entry) => entry.startsWith("RRULE:"));
  if (!line) throw new Error(i18n.t("recurrence.errors.buildRule"));
  return line;
}

export function buildRRule(
  settings: RecurrenceSettings,
  start: string | Date,
  timeZone: string,
): string {
  return rruleLine(new RRule(buildRuleOptions(settings, start, timeZone)));
}

export function expandRecurrence({
  settings,
  start,
  end,
  season,
  timeZone,
  cap = 200,
}: {
  settings: RecurrenceSettings;
  start: string;
  end: string;
  season: RecurrenceSeason;
  timeZone: string;
  cap?: number;
}): ExpandedRecurrence {
  const startDate = new Date(start);
  if (Number.isNaN(startDate.getTime())) throw new Error(i18n.t("recurrence.errors.invalidStart"));
  const endDate = new Date(end);
  if (Number.isNaN(endDate.getTime())) throw new Error(i18n.t("recurrence.errors.invalidEndDate"));
  if (endDate <= startDate) throw new Error(i18n.t("recurrence.errors.endAfterStart"));
  const durationMs = endDate.getTime() - startDate.getTime();

  if (settings.frequency === "none") {
    return { starts: [startDate.toISOString()], rrule: "", truncated: false, total: 1 };
  }

  const options = buildRuleOptions(settings, start, timeZone);
  const rule = new RRule(options);
  const seasonStart = new Date(season.starts_at).getTime();
  const seasonEnd = new Date(season.ends_at).getTime();
  if (startDate.getTime() < seasonStart || startDate.getTime() + durationMs > seasonEnd) {
    throw new Error(i18n.t("recurrence.errors.insideSeason"));
  }

  const seasonEndParts = partsInZone(new Date(season.ends_at), timeZone);
  const floatingSeasonEnd = floatingDate(seasonEndParts);
  const raw = rule.between(options.dtstart as Date, floatingSeasonEnd, true);
  const capped = raw.slice(0, cap);
  const starts = capped
    .map((date) => wallClockToUtc(partsFromFloating(date), timeZone))
    .filter((date) => {
      const time = date.getTime();
      return time >= seasonStart && time + durationMs <= seasonEnd;
    })
    .map((date) => date.toISOString());

  if (
    starts.some((value) => {
      const occurrenceStart = new Date(value);
      const occurrenceEnd = new Date(occurrenceStart.getTime() + durationMs);
      return (
        localDateString(occurrenceStart, timeZone) !== localDateString(occurrenceEnd, timeZone)
      );
    })
  ) {
    throw new Error(i18n.t("recurrence.errors.sameDay"));
  }

  if (starts.length === 0) {
    throw new Error(i18n.t("recurrence.errors.noOccurrences"));
  }
  if (starts[0] !== startDate.toISOString()) {
    throw new Error(i18n.t("recurrence.errors.mustIncludeStart"));
  }

  const untilParts = settings.ends === "until" ? parseDateOnly(settings.until) : null;
  const untilBeyondSeason =
    untilParts !== null &&
    floatingDate(untilParts).getTime() > floatingSeasonEnd.getTime();
  const countClipped =
    settings.ends === "count" && starts.length < Math.max(1, Math.min(200, settings.count));
  const truncated =
    raw.length > cap ||
    settings.ends === "never" ||
    untilBeyondSeason ||
    countClipped ||
    starts.length < capped.length;

  return { starts, rrule: rruleLine(rule), truncated, total: starts.length };
}

export function parseRecurrence(
  rrule: string,
  start: string | Date,
  timeZone: string,
): RecurrenceSettings {
  const fallback = defaultRecurrence(start, timeZone);
  if (!rrule) return fallback;

  let rule: RRule;
  try {
    rule = RRule.fromString(rrule);
  } catch {
    return fallback;
  }

  const options = rule.options;
  if (options.count === 1 && !options.until) {
    return { ...fallback, frequency: "none" };
  }

  const frequency: RepeatFrequency =
    options.freq === Frequency.DAILY
      ? "daily"
      : options.freq === Frequency.WEEKLY
        ? "weekly"
        : options.freq === Frequency.MONTHLY
          ? "monthly"
          : options.freq === Frequency.YEARLY
            ? "yearly"
            : fallback.frequency;

  const weekdays = Array.isArray(options.byweekday) && options.byweekday.length
    ? options.byweekday
    : fallback.weekdays;

  const bymonthday = Array.isArray(options.bymonthday)
    ? options.bymonthday[0]
    : options.bymonthday ?? undefined;
  const bysetpos = Array.isArray(options.bysetpos)
    ? options.bysetpos[0]
    : options.bysetpos ?? undefined;
  const monthlyMode: MonthlyMode = bysetpos ? "weekday" : "day";

  return {
    ...fallback,
    frequency,
    interval: options.interval || 1,
    weekdays,
    monthlyMode,
    monthlyDay: bymonthday ?? fallback.monthlyDay,
    monthlyWeekday: weekdays[0] ?? fallback.monthlyWeekday,
    monthlyOrdinal: bysetpos ?? fallback.monthlyOrdinal,
    ends: options.until ? "until" : options.count ? "count" : "never",
    until: options.until ? floatingDateString(options.until) : "",
    count: options.count ?? fallback.count,
  };
}

export function hasRepeatPattern(input: RecurrenceSettings | string): boolean {
  if (typeof input === "string") {
    if (!input) return false;
    try {
      const rule = RRule.fromString(input);
      return !(rule.options.count === 1 && !rule.options.until);
    } catch {
      return true;
    }
  }
  return input.frequency !== "none";
}

function shortWeekday(day: number): string {
  const key = WEEKDAY_KEYS[day] ?? "mon";
  return i18n.t(`recurrence.weekdayShort.${key}` as never);
}

function longWeekday(day: number): string {
  const key = WEEKDAY_LONG_KEYS[day] ?? "mon";
  return i18n.t(`recurrence.weekdayLong.${key}` as never);
}

export function describeRecurrence(input: RecurrenceSettings | string): string {
  if (typeof input === "string") {
    if (!input) return i18n.t("recurrence.doesNotRepeat");
    let rule: RRule;
    try {
      rule = RRule.fromString(input);
    } catch {
      return i18n.t("recurrence.recurring");
    }
    const options = rule.options;
    if (options.count === 1 && !options.until) return i18n.t("recurrence.doesNotRepeat");
    const settings: RecurrenceSettings = {
      frequency:
        options.freq === Frequency.DAILY
          ? "daily"
          : options.freq === Frequency.WEEKLY
            ? "weekly"
            : options.freq === Frequency.MONTHLY
              ? "monthly"
              : "yearly",
      interval: options.interval || 1,
      weekdays: Array.isArray(options.byweekday)
        ? options.byweekday
        : [],
      monthlyMode:
        (Array.isArray(options.bysetpos) && options.bysetpos.length > 0) ||
        typeof options.bysetpos === "number"
          ? "weekday"
          : "day",
      monthlyDay: Array.isArray(options.bymonthday) ? options.bymonthday[0] ?? 1 : 1,
      monthlyWeekday: Array.isArray(options.byweekday) ? options.byweekday[0] ?? 0 : 0,
      monthlyOrdinal: Array.isArray(options.bysetpos)
        ? options.bysetpos[0] ?? 1
        : typeof options.bysetpos === "number"
          ? options.bysetpos
          : 1,
      ends: options.until ? "until" : options.count ? "count" : "never",
      until: options.until ? floatingDateString(options.until) : "",
      count: options.count ?? 0,
    };
    return describeRecurrence(settings);
  }

  const settings = input;
  if (settings.frequency === "none") return i18n.t("recurrence.doesNotRepeat");

  const interval = Math.max(1, settings.interval || 1);
  let summary = "";
  if (settings.frequency === "daily") {
    summary =
      interval === 1
        ? i18n.t("recurrence.daily")
        : i18n.t("recurrence.everyDays", { count: interval });
  } else if (settings.frequency === "weekly") {
    const days = (settings.weekdays.length ? settings.weekdays : [0])
      .slice()
      .sort((a, b) => a - b)
      .map((day) => shortWeekday(day))
      .filter(Boolean)
      .join(i18n.t("recurrence.listSeparator"));
    summary = i18n.t("recurrence.weeklyOn", {
      base: interval === 1 ? i18n.t("recurrence.weekly") : i18n.t("recurrence.everyWeeks", { count: interval }),
      days,
    });
  } else if (settings.frequency === "monthly") {
    if (settings.monthlyMode === "weekday") {
      const ordinalKey = ORDINAL_KEYS[settings.monthlyOrdinal] ?? "first";
      const ordinal = i18n.t(`recurrence.ordinal.${ordinalKey}` as never);
      const weekday = longWeekday(settings.monthlyWeekday);
      summary = i18n.t("recurrence.monthlyOnWeekday", {
        base: interval === 1 ? i18n.t("recurrence.monthly") : i18n.t("recurrence.everyMonths", { count: interval }),
        ordinal,
        weekday,
      });
    } else {
      summary = i18n.t("recurrence.monthlyOnDay", {
        base: interval === 1 ? i18n.t("recurrence.monthly") : i18n.t("recurrence.everyMonths", { count: interval }),
        day: settings.monthlyDay,
      });
    }
  } else {
    summary =
      interval === 1
        ? i18n.t("recurrence.yearly")
        : i18n.t("recurrence.everyYears", { count: interval });
  }

  if (settings.ends === "until" && settings.until) {
    summary += i18n.t("recurrence.until", { date: settings.until });
  } else if (settings.ends === "count" && settings.count > 1) {
    summary += i18n.t("recurrence.times", { count: settings.count });
  }

  return summary;
}
