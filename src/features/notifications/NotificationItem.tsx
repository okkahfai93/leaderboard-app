import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics";
import type { AppNotification } from "@/types/db";
import {
  NOTIFICATION_KIND_META,
  buildNotificationContent,
} from "@/features/notifications/notificationPresentation";

export function NotificationItem({
  notification,
  compact = false,
  onOpen,
}: {
  notification: AppNotification;
  compact?: boolean;
  onOpen?: (notification: AppNotification) => void;
}) {
  const { t } = useTranslation();
  const meta = NOTIFICATION_KIND_META[notification.kind];
  const Icon = meta.icon;
  const content = buildNotificationContent(notification, t);
  const unread = notification.read_at === null;

  return (
    <Link
      to={content.href}
      onClick={() => {
        void track("notification_opened", { kind: notification.kind });
        onOpen?.(notification);
      }}
      className={cn(
        "flex gap-3 rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        compact ? "p-2.5" : "p-3.5",
        unread
          ? "border-amber-400/40 bg-amber-400/[0.04] hover:bg-amber-400/[0.08] dark:border-amber-300/25"
          : "border-border/70 bg-card hover:bg-muted/40",
      )}
    >
      <span
        className={cn(
          "grid shrink-0 place-items-center rounded-lg border",
          compact ? "h-8 w-8" : "h-9 w-9",
          meta.tone,
        )}
      >
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-medium">{content.title}</span>
          {unread && (
            <>
              <span
                aria-hidden
                className="h-2 w-2 shrink-0 rounded-full bg-amber-500 dark:bg-amber-300"
              />
              <span className="sr-only">{t("notifications.unread")}</span>
            </>
          )}
        </span>
        <span className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
          {content.body}
        </span>
        <span className="mt-1 block text-[10px] text-muted-foreground">
          {relativeTime(notification.created_at)}
        </span>
      </span>
    </Link>
  );
}
