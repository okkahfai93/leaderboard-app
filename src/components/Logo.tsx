import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAdventureMode } from "@/lib/useAdventureMode";
import { homePath } from "@/lib/modeHome";

export function Logo({
  compact = false,
  className,
  to,
}: {
  compact?: boolean;
  className?: string;
  to?: string;
}) {
  const adventure = useAdventureMode();
  const { t } = useTranslation();

  return (
    <Link
      to={to ?? homePath(adventure)}
      className={cn("group inline-flex min-w-0 items-center gap-2.5", className)}
    >
      <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-amber-400/40 bg-amber-400/10 dark:border-amber-300/30 dark:bg-amber-400/10">
        <Sparkles className="h-5 w-5 text-amber-600 transition-transform group-hover:rotate-12 dark:text-amber-300" />
        <span className="absolute inset-0 rounded-xl bg-amber-400/10 blur-md" aria-hidden />
      </span>
      {!compact && (
        <span className="min-w-0 leading-tight">
          <span className="block font-display text-sm font-semibold tracking-wide text-foreground sm:truncate sm:text-base">
            Community Quest
          </span>
          <span className="hidden truncate text-[10px] uppercase tracking-[0.22em] text-muted-foreground sm:block">
            {adventure ? t("logo.seasonal") : t("logo.community")}
          </span>
        </span>
      )}
    </Link>
  );
}
