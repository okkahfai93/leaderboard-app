import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/States";
import { Button } from "@/components/ui/button";
import { NotificationItem } from "@/features/notifications/NotificationItem";
import { PushOptInCard } from "@/features/notifications/PushOptInCard";
import {
  invalidateNotifications,
  markAllNotificationsRead,
  markNotificationsRead,
  useNotifications,
} from "@/lib/api";
import { cn } from "@/lib/utils";
import type { AppNotification } from "@/types/db";

type Filter = "all" | "unread";

export function NotificationsPage() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<Filter>("all");
  const [limit, setLimit] = useState(50);
  const [markingAll, setMarkingAll] = useState(false);
  const { data, error, isLoading, mutate } = useNotifications({
    unreadOnly: filter === "unread",
    limit,
  });

  const rows = data?.rows ?? [];
  const unreadCount = data?.unreadCount ?? 0;
  const total = data?.total ?? 0;

  function setActiveFilter(next: Filter) {
    setFilter(next);
    setLimit(50);
  }

  function handleOpen(notification: AppNotification) {
    if (notification.read_at !== null) return;
    void markNotificationsRead([notification.id])
      .then(invalidateNotifications)
      .catch(() => undefined);
  }

  async function handleMarkAll() {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    try {
      await markAllNotificationsRead();
      await Promise.all([mutate(), invalidateNotifications()]);
      toast.success(t("notifications.markAllReadSuccess"));
    } catch {
      toast.error(t("notifications.error"));
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t("notifications.eyebrow")}
        title={t("notifications.title")}
        description={t("notifications.description")}
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleMarkAll()}
            disabled={markingAll || unreadCount === 0}
          >
            <CheckCheck className="h-4 w-4" />
            {t("notifications.markAllRead")}
          </Button>
        }
      />

      <PushOptInCard />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-muted/60 p-1" role="group" aria-label={t("notifications.filterLabel")}>
          {(["all", "unread"] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setActiveFilter(value)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                filter === value
                  ? "bg-background text-foreground shadow"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {value === "all" ? t("notifications.all") : t("notifications.unread")}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          {unreadCount === 0
            ? t("notifications.allCaughtUp")
            : t("notifications.unreadCount", { count: unreadCount })}
        </p>
      </div>

      {isLoading && rows.length === 0 ? (
        <LoadingBlock rows={4} />
      ) : error ? (
        <ErrorState title={t("notifications.error")} onRetry={() => void mutate()} />
      ) : rows.length === 0 ? (
        <EmptyState
          title={filter === "unread" ? t("notifications.emptyUnread") : t("notifications.empty")}
          description={t("notifications.emptyDescription")}
        />
      ) : (
        <div className="space-y-2">
          {rows.map((notification) => (
            <NotificationItem
              key={notification.id}
              notification={notification}
              onOpen={handleOpen}
            />
          ))}
        </div>
      )}

      {!isLoading && !error && rows.length > 0 && rows.length < total && (
        <div className="flex justify-center">
          <Button type="button" variant="outline" size="sm" onClick={() => setLimit((value) => value + 50)}>
            {t("notifications.loadMore")}
          </Button>
        </div>
      )}
    </div>
  );
}
