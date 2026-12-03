import { format, formatDistanceToNowStrict, isPast, isSameDay } from "date-fns";
import { enUS, zhCN } from "date-fns/locale";
import type { Locale } from "date-fns";
import i18n, { currentLanguage, isChinese } from "@/i18n";
import { isAllDayRange } from "@/lib/event-defaults";

export function dateFnsLocale(): Locale {
  return isChinese() ? zhCN : enUS;
}

export function dateTimeFormatPattern(): string {
  return isChinese() ? "yyyy年M月d日 EEE HH:mm" : "EEE d MMM yyyy, h:mm a";
}

export function dateFormatPattern(): string {
  return isChinese() ? "yyyy年M月d日" : "d MMM yyyy";
}

export function timeFormatPattern(): string {
  return isChinese() ? "HH:mm" : "h:mm a";
}

export function formatDateTime(value: string | Date): string {
  return format(new Date(value), dateTimeFormatPattern(), { locale: dateFnsLocale() });
}

export function formatDate(value: string | Date): string {
  return format(new Date(value), dateFormatPattern(), { locale: dateFnsLocale() });
}

export function formatTime(value: string | Date): string {
  return format(new Date(value), timeFormatPattern(), { locale: dateFnsLocale() });
}

export function formatRange(start: string | Date, end: string | Date): string {
  const s = new Date(start);
  const e = new Date(end);
  if (isAllDayRange(s, e)) {
    return `${formatDate(s)} · ${i18n.t("events.allDay" as never)}`;
  }
  if (isSameDay(s, e)) {
    return `${formatDate(s)} · ${formatTime(s)} – ${formatTime(e)}`;
  }
  return `${formatDateTime(s)} – ${formatDateTime(e)}`;
}

export function relativeTime(value: string | Date): string {
  return formatDistanceToNowStrict(new Date(value), {
    addSuffix: true,
    locale: dateFnsLocale(),
  });
}

export function isEventPast(end: string | Date): boolean {
  return isPast(new Date(end));
}

export function formatNumber(value: number, maximumFractionDigits = 2): string {
  return new Intl.NumberFormat(currentLanguage(), {
    maximumFractionDigits,
    minimumFractionDigits: Number.isInteger(value) ? 0 : Math.min(2, maximumFractionDigits),
  }).format(value);
}

export function formatOrdinal(value: number): string {
  if (isChinese()) return `第${value}`;
  const suffixes = ["th", "st", "nd", "rd"];
  const remainder = value % 100;
  const suffix = suffixes[(remainder - 20) % 10] || suffixes[remainder] || suffixes[0];
  return `${value}${suffix}`;
}
