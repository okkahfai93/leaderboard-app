import { addDays, isEqual, startOfDay } from "date-fns";
import { toLocalDate, toLocalDateTime } from "@/lib/date-input";

export interface EventWindow {
  start: string;
  end: string;
}

export function nextRoundHour(now = new Date()): Date {
  const next = new Date(now);
  next.setMinutes(0, 0, 0);
  next.setHours(next.getHours() + 1);
  return next;
}

export function defaultEventWindow(now = new Date()): EventWindow {
  const start = nextRoundHour(now);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  return { start: toLocalDateTime(start), end: toLocalDateTime(end) };
}

export function defaultQuickDate(now = new Date()): string {
  return toLocalDate(addDays(now, 1));
}

export function quickEventWindow(dateValue: string): EventWindow {
  const start = startOfDay(new Date(`${dateValue}T00:00:00`));
  const end = addDays(start, 1);
  return { start: start.toISOString(), end: end.toISOString() };
}

export function isAllDayRange(start: string | Date, end: string | Date): boolean {
  const s = new Date(start);
  const e = new Date(end);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return false;
  return isEqual(startOfDay(s), s) && isEqual(addDays(startOfDay(s), 1), e);
}
