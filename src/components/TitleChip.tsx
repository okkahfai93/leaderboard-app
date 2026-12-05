import { Award, Crown, Sparkles, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Title } from "@/types/db";
import { localizedTitleName, titleKindLabel } from "@/i18n/catalog";
import { cn } from "@/lib/utils";

export function TitleChip({
  title,
  showKind = false,
  className,
}: {
  title: Pick<Title, "code" | "name" | "kind" | "bonus_points" | "is_cosmetic">;
  showKind?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const Icon = title.kind === "common" ? Award : title.kind === "event" ? Crown : Sparkles;
  const tone =
    title.kind === "common"
      ? "border-amber-400/40 bg-amber-400/10 text-amber-800 dark:border-amber-300/30 dark:text-amber-100"
      : title.kind === "event"
        ? "border-cyan-400/40 bg-cyan-400/10 text-cyan-800 dark:border-cyan-300/30 dark:text-cyan-100"
        : "border-border bg-muted/40 text-muted-foreground";

  return (
    <span
      className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium", tone, className)}
      title={showKind ? titleKindLabel(title.kind) : undefined}
    >
      <Icon className="h-3.5 w-3.5" />
      {localizedTitleName(title)}
      {title.bonus_points > 0 ? (
        <span className="font-mono text-[11px] opacity-80">+{title.bonus_points}</span>
      ) : (
        <span className="text-[10px] uppercase tracking-wide opacity-60">{t("titleChip.cosmetic")}</span>
      )}
    </span>
  );
}

export function TitleLegend({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <div className={cn("flex flex-wrap gap-2 text-xs", className)}>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 text-amber-800 dark:border-amber-300/30 dark:text-amber-100">
        <Award className="h-3.5 w-3.5" /> {t("titleChip.legendTitle")}
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-400/10 px-2.5 py-1 text-cyan-800 dark:border-cyan-300/30 dark:text-cyan-100">
        <Crown className="h-3.5 w-3.5" /> {t("titleChip.legendEvent")}
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-1 text-muted-foreground">
        <Star className="h-3.5 w-3.5" /> {t("titleChip.legendAchievement")}
      </span>
    </div>
  );
}
