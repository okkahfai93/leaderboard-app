import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { config, isSupabaseConfigured } from "@/lib/config";
import { useWhatsNewUnread } from "@/stores/whatsNew";

export function AppVersion({ className }: { className?: string }) {
  const { t } = useTranslation();
  const unread = useWhatsNewUnread();

  if (!isSupabaseConfigured) {
    return (
      <span className={cn("text-[11px] text-muted-foreground", className)}>
        v{config.appVersion}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center text-[11px] text-muted-foreground",
        className,
      )}
    >
      <Link
        to="/whats-new"
        aria-label={t("whatsNew.open")}
        className="inline-flex items-center gap-1.5 rounded-sm underline-offset-2 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        v{config.appVersion}
        {unread && (
          <>
            <span aria-hidden className="h-2 w-2 rounded-full bg-amber-500 dark:bg-amber-300" />
            <span className="sr-only">{t("whatsNew.unread")}</span>
          </>
        )}
      </Link>
    </span>
  );
}
