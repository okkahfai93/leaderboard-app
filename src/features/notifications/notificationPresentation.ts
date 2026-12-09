import {
  ArrowUpRight,
  CalendarClock,
  CalendarPlus,
  Crown,
  Flag,
  Megaphone,
  Play,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import type { TFunction } from "i18next";
import { localizedTitleName, stageName } from "@/i18n/catalog";
import { formatOrdinal, relativeTime } from "@/lib/format";
import { titleTypeOf } from "@/lib/titles";
import type {
  AppNotification,
  Json,
  NotificationKind,
  TitleKind,
} from "@/types/db";

export type NotificationKindMeta = {
  icon: LucideIcon;
  tone: string;
};

export const NOTIFICATION_KIND_META: Record<NotificationKind, NotificationKindMeta> = {
  release: {
    icon: Megaphone,
    tone: "border-amber-400/40 bg-amber-400/10 text-amber-700 dark:border-amber-300/30 dark:text-amber-200",
  },
  tier_up: {
    icon: ArrowUpRight,
    tone: "border-sky-400/40 bg-sky-400/10 text-sky-700 dark:border-sky-300/30 dark:text-sky-200",
  },
  title: {
    icon: Crown,
    tone: "border-amber-400/40 bg-amber-400/10 text-amber-700 dark:border-amber-300/30 dark:text-amber-200",
  },
  level_up: {
    icon: Sparkles,
    tone: "border-emerald-400/40 bg-emerald-400/10 text-emerald-700 dark:border-emerald-300/30 dark:text-emerald-200",
  },
  event_reminder: {
    icon: CalendarClock,
    tone: "border-sky-400/40 bg-sky-400/10 text-sky-700 dark:border-sky-300/30 dark:text-sky-200",
  },
  event_published: {
    icon: CalendarPlus,
    tone: "border-emerald-400/40 bg-emerald-400/10 text-emerald-700 dark:border-emerald-300/30 dark:text-emerald-200",
  },
  season_started: {
    icon: Play,
    tone: "border-violet-400/40 bg-violet-400/10 text-violet-700 dark:border-violet-300/30 dark:text-violet-200",
  },
  season_ended: {
    icon: Flag,
    tone: "border-border bg-muted/50 text-muted-foreground",
  },
};

function asRecord(value: Json): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function stringValue(record: Record<string, unknown>, key: string): string | null {
  const value = record[key];
  return typeof value === "string" && value.length > 0 ? value : null;
}

function numberValue(record: Record<string, unknown>, key: string): number | null {
  const value = record[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function safeRelative(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return relativeTime(date);
}

function titleKindValue(value: string | null): TitleKind {
  return value === "event" || value === "auto" ? value : "common";
}

export function buildNotificationHref(
  notification: Pick<AppNotification, "kind" | "payload">,
): string {
  const payload = asRecord(notification.payload);
  switch (notification.kind) {
    case "release":
      return "/whats-new";
    case "event_reminder":
    case "event_published": {
      const eventId = stringValue(payload, "event_id");
      return eventId ? `/events/${eventId}` : "/events";
    }
    case "season_started":
      return "/events";
    case "season_ended":
    case "tier_up":
    case "title":
    case "level_up":
      return "/me";
    default:
      return "/notifications";
  }
}

export function buildNotificationContent(
  notification: Pick<AppNotification, "kind" | "payload">,
  t: TFunction,
): { title: string; body: string; href: string } {
  const payload = asRecord(notification.payload);
  const href = buildNotificationHref(notification);

  switch (notification.kind) {
    case "release": {
      const version = stringValue(payload, "version") ?? "";
      return {
        title: t("notifications.kinds.release.title", { version }),
        body: t("notifications.kinds.release.body"),
        href,
      };
    }
    case "tier_up": {
      const from = stageName(stringValue(payload, "from_stage"));
      const to = stageName(stringValue(payload, "to_stage"));
      return {
        title: t("notifications.kinds.tierUp.title", { stage: to }),
        body: t("notifications.kinds.tierUp.body", { from, to }),
        href,
      };
    }
    case "title": {
      const titleName = localizedTitleName({
        code: stringValue(payload, "title_code") ?? "",
        name: stringValue(payload, "title_name") ?? t("notifications.kinds.title.fallbackTitle"),
      });
      const titleKind = titleKindValue(stringValue(payload, "title_kind"));
      const displayType = titleTypeOf(titleKind);
      const points = numberValue(payload, "points") ?? 0;
      const eventTitle = stringValue(payload, "event_title");

      if (displayType === "achievement") {
        return {
          title: t("notifications.kinds.title.achievementTitle", { title: titleName }),
          body: t("notifications.kinds.title.achievementBody"),
          href,
        };
      }

      return {
        title: t("notifications.kinds.title.title", { title: titleName }),
        body: eventTitle
          ? points > 0
            ? t("notifications.kinds.title.bodyWithEvent", {
                event: eventTitle,
                points,
              })
            : t("notifications.kinds.title.bodyWithEventNoPoints", { event: eventTitle })
          : points > 0
            ? t("notifications.kinds.title.body", { points })
            : t("notifications.kinds.title.bodyNoPoints"),
        href,
      };
    }
    case "level_up": {
      const level = numberValue(payload, "level") ?? 0;
      return {
        title: t("notifications.kinds.levelUp.title", { level }),
        body: t("notifications.kinds.levelUp.body"),
        href,
      };
    }
    case "event_reminder": {
      const eventTitle = stringValue(payload, "event_title") ?? t("notifications.common.event");
      const when = safeRelative(stringValue(payload, "starts_at"));
      return {
        title: t("notifications.kinds.eventReminder.title", { event: eventTitle }),
        body: when
          ? t("notifications.kinds.eventReminder.body", { when })
          : t("notifications.kinds.eventReminder.bodyNoTime"),
        href,
      };
    }
    case "event_published": {
      const eventTitle = stringValue(payload, "event_title") ?? t("notifications.common.event");
      const when = safeRelative(stringValue(payload, "starts_at"));
      return {
        title: t("notifications.kinds.eventPublished.title", { event: eventTitle }),
        body: when
          ? t("notifications.kinds.eventPublished.body", { when })
          : t("notifications.kinds.eventPublished.bodyNoTime"),
        href,
      };
    }
    case "season_started": {
      const season =
        stringValue(payload, "season_label") ??
        stringValue(payload, "season_name") ??
        t("notifications.common.season");
      return {
        title: t("notifications.kinds.seasonStarted.title", { season }),
        body: t("notifications.kinds.seasonStarted.body"),
        href,
      };
    }
    case "season_ended": {
      const season =
        stringValue(payload, "season_label") ??
        stringValue(payload, "season_name") ??
        t("notifications.common.season");
      const rank = numberValue(payload, "rank_final");
      const points = numberValue(payload, "points_final");
      return {
        title: t("notifications.kinds.seasonEnded.title", { season }),
        body:
          rank !== null && points !== null
            ? t("notifications.kinds.seasonEnded.bodyRank", {
                rank: formatOrdinal(rank),
                points,
              })
            : t("notifications.kinds.seasonEnded.body"),
        href,
      };
    }
    default:
      return {
        title: t("notifications.kinds.generic.title"),
        body: t("notifications.kinds.generic.body"),
        href,
      };
  }
}
