export type DateInputMode = "date" | "datetime";

export function parseLocalInput(value: string, mode: DateInputMode = "datetime"): Date | undefined {
  if (!value) return undefined;
  const normalized = mode === "date" ? `${value.slice(0, 10)}T00:00:00` : value;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function toLocalDateTime(date: Date): string {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

export function toLocalDate(date: Date): string {
  return toLocalDateTime(date).slice(0, 10);
}

export function withTime(date: Date, time: string): Date {
  const [hours, minutes] = time.split(":").map(Number);
  const next = new Date(date);
  next.setHours(Number.isFinite(hours) ? hours : 0, Number.isFinite(minutes) ? minutes : 0, 0, 0);
  return next;
}

export function timeFromLocalInput(value: string): string {
  return value.includes("T") ? value.slice(11, 16) : "";
}
