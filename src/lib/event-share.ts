import { formatDate, formatDateTime } from "@/lib/format";

export type EventShareMode = "rsvp" | "join";

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

function parseStart(startsAt: string): Date {
  if (DATE_ONLY.test(startsAt)) {
    const [year, month, day] = startsAt.split("-").map(Number);
    return new Date(year, month - 1, day);
  }
  return new Date(startsAt);
}

export function eventShareUrl(eventId: string, mode: EventShareMode): string {
  const path = `/e/${eventId}/${mode}`;
  if (typeof window === "undefined") return path;
  return `${window.location.origin}${path}`;
}

export function eventHasStarted(startsAt: string, now = Date.now()): boolean {
  return parseStart(startsAt).getTime() <= now;
}

export function eventStartLabel(startsAt: string): string {
  if (DATE_ONLY.test(startsAt)) return formatDate(parseStart(startsAt));
  const date = parseStart(startsAt);
  const dateOnly = date.getHours() === 0 && date.getMinutes() === 0;
  return dateOnly ? formatDate(date) : formatDateTime(date);
}
