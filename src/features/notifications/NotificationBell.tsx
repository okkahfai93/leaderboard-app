import { useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NotificationItem } from "@/features/notifications/NotificationItem";
import {
  invalidateNotifications,
  markAllNotificationsRead,
  markNotificationsRead,
  useNotifications,
} from "@/lib/api";
import type { AppNotification } from "@/types/db";

const MOBILE_QUERY = "(max-width: 639px)";

function subscribeMobile(callback: () => void) {
  if (typeof window.matchMedia !== "function") return () => undefined;
  const query = window.matchMedia(MOBILE_QUERY);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function getMobileSnapshot() {
  if (typeof window.matchMedia !== "function") return false;
  return window.matchMedia(MOBILE_QUERY).matches;
}

function useIsMobile() {
  return useSyncExternalStore(subscribeMobile, getMobileSnapshot, () => false);
}

function NotificationList({
  rows,
  isLoading,
  hasError,
  onRetry,
  onOpen,
}: {
  rows: AppNotification[];
  isLoading: boolean;
  hasError: boolean;
  onRetry: () => void;
  onOpen: (notification: AppNotification) => void;
}) {
  const { t } = useTranslation();

  if (isLoading && rows.length === 0) {
    return (
      <p className="px-2 py-6 text-center text-sm text-muted-foreground">
        {t("notifications.loading")}
      </p>
    );
  }

  if (hasError) {
    return (
      <div className="px-2 py-6 text-center">
        <p className="text-sm text-muted-foreground">{t("notifications.error")}</p>
        <Button type="button" variant="outline" size="sm" className="mt-2" onClick={onRetry}>
          {t("notifications.retry")}
        </Button>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="px-2 py-6 text-center">
        <p className="text-sm font-medium">{t("notifications.empty")}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {t("notifications.emptyDescription")}
        </p>
      </div>
    );
  }

  return (
    <div className="max-h-[min(24rem,60vh)] space-y-1.5 overflow-y-auto">
      {rows.map((notification) => (
        <NotificationItem
          key={notification.id}
          notification={notification}
          compact
          onOpen={onOpen}
        />
      ))}
    </div>
  );
}

export function NotificationBell() {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const { data, error, isLoading, mutate } = useNotifications({ limit: 5 });
  const rows = data?.rows ?? [];
  const unread = data?.unreadCount ?? 0;

  function handleOpen(notification: AppNotification) {
    setOpen(false);
    if (notification.read_at === null) {
      void markNotificationsRead([notification.id])
        .then(invalidateNotifications)
        .catch(() => undefined);
    }
  }

  async function handleMarkAll() {
    if (markingAll || unread === 0) return;
    setMarkingAll(true);
    try {
      await markAllNotificationsRead();
      await Promise.all([mutate(), invalidateNotifications()]);
    } catch {
      void 0;
    } finally {
      setMarkingAll(false);
    }
  }

  const label =
    unread > 0
      ? t("notifications.openWithUnread", { count: unread })
      : t("notifications.open");

  const trigger = (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-label={label}
      title={label}
      className="relative h-9 w-9 p-0 text-muted-foreground hover:text-foreground"
    >
      <Bell className="h-4 w-4" />
      {unread > 0 && (
        <span
          aria-hidden
          className="absolute -right-1 -top-1 grid min-h-[1.1rem] min-w-[1.1rem] place-items-center rounded-full bg-amber-500 px-1 text-[10px] font-semibold leading-none text-slate-950 shadow-sm dark:bg-amber-300"
        >
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Button>
  );

  const markAllButton = (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="h-7 gap-1 px-2 text-[11px] text-muted-foreground hover:text-foreground"
      onClick={() => void handleMarkAll()}
      disabled={markingAll || unread === 0}
    >
      <CheckCheck className="h-3.5 w-3.5" />
      {t("notifications.markAllRead")}
    </Button>
  );

  const viewAll = (
    <Button
      asChild
      variant="ghost"
      size="sm"
      className="w-full justify-between text-muted-foreground hover:text-foreground"
    >
      <Link to="/notifications" onClick={() => setOpen(false)}>
        {t("notifications.viewAll")}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </Button>
  );

  if (isMobile) {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>{trigger}</DialogTrigger>
        <DialogContent className="w-[calc(100vw-1.5rem)] max-w-md gap-3 p-4">
          <DialogTitle className="pr-8 text-base">{t("notifications.title")}</DialogTitle>
          <DialogDescription className="sr-only">
            {t("notifications.description")}
          </DialogDescription>
          <div className="flex items-center justify-end">{markAllButton}</div>
          <NotificationList
            rows={rows}
            isLoading={isLoading}
            hasError={Boolean(error)}
            onRetry={() => void mutate()}
            onOpen={handleOpen}
          />
          <div className="border-t border-border/70 pt-2">{viewAll}</div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-[22rem] p-2">
        <div className="flex items-center justify-between px-1 pb-2">
          <DropdownMenuLabel className="p-0 text-sm font-semibold normal-case tracking-normal">
            {t("notifications.title")}
          </DropdownMenuLabel>
          {markAllButton}
        </div>
        <DropdownMenuSeparator />
        <div className="p-1">
          <NotificationList
            rows={rows}
            isLoading={isLoading}
            hasError={Boolean(error)}
            onRetry={() => void mutate()}
            onOpen={handleOpen}
          />
        </div>
        <DropdownMenuSeparator />
        <div className="mt-1">{viewAll}</div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
