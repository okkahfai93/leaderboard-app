import { format, formatDistanceToNowStrict, isPast, isSameDay } from "date-fns";

export function formatDateTime(value: string | Date): string {
  return format(new Date(value), "EEE d MMM, h:mm a");
}

export function formatDate(value: string | Date): string {
  return format(new Date(value), "d MMM yyyy");
}

export function formatTime(value: string | Date): string {
  return format(new Date(value), "h:mm a");
}

export function formatRange(start: string | Date, end: string | Date): string {
  const s = new Date(start);
  const e = new Date(end);
  if (isSameDay(s, e)) {
    return `${formatDate(s)} · ${formatTime(s)} – ${formatTime(e)}`;
  }
  return `${formatDateTime(s)} – ${formatDateTime(e)}`;
}

export function relativeTime(value: string | Date): string {
  return formatDistanceToNowStrict(new Date(value), { addSuffix: true });
}

export function isEventPast(end: string | Date): boolean {
  return isPast(new Date(end));
}

export function formatNumber(value: number, maximumFractionDigits = 2): string {
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits,
    minimumFractionDigits: Number.isInteger(value) ? 0 : Math.min(2, maximumFractionDigits),
  }).format(value);
}

export function formatOrdinal(value: number): string {
  const suffixes = ["th", "st", "nd", "rd"];
  const remainder = value % 100;
  const suffix = suffixes[(remainder - 20) % 10] || suffixes[remainder] || suffixes[0];
  return `${value}${suffix}`;
}
