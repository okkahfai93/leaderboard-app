import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { STAT_META, statTotal } from "@/lib/scoring";
import { statName, statShort } from "@/i18n/catalog";
import type { StatCode, StatTotals } from "@/types/db";
import { useTheme } from "@/features/theme/theme-context";
import { cn } from "@/lib/utils";

function useStatColor(stat: StatCode): string {
  const { theme } = useTheme();
  const meta = STAT_META[stat];
  return theme === "dark" ? meta.color : meta.lightColor;
}

export function StatDot({ stat, className }: { stat: StatCode; className?: string }) {
  const color = useStatColor(stat);
  return (
    <span
      className={cn("inline-block h-2 w-2 rounded-full", className)}
      style={{ backgroundColor: color }}
      aria-hidden
    />
  );
}

export function StatChip({
  stat,
  value,
  showName = false,
  className,
}: {
  stat: StatCode;
  value?: number;
  showName?: boolean;
  className?: string;
}) {
  const color = useStatColor(stat);
  return (
    <span
      className={cn("stat-chip", className)}
      style={{ borderColor: `${color}55`, color, backgroundColor: `${color}12` }}
    >
      <StatDot stat={stat} />
      {showName ? statName(stat) : statShort(stat)}
      {typeof value === "number" && <span className="font-mono text-foreground/90">{value.toFixed(2)}</span>}
    </span>
  );
}

export function StatSummary({ stats, className }: { stats: Partial<StatTotals> | null; className?: string }) {
  const { t } = useTranslation();
  const entries = (["str", "dex", "int", "cha"] as StatCode[]).filter((stat) => statTotal(stats, stat) > 0);
  if (entries.length === 0) {
    return <span className={cn("text-xs text-muted-foreground", className)}>{t("stats.noGrowth")}</span>;
  }
  return (
    <span className={cn("flex flex-wrap gap-1.5", className)}>
      {entries.map((stat) => (
        <StatChip key={stat} stat={stat} value={statTotal(stats, stat)} />
      ))}
    </span>
  );
}

export function StatMeter({
  stat,
  value,
  max,
  children,
}: {
  stat: StatCode;
  value: number;
  max: number;
  children?: ReactNode;
}) {
  const color = useStatColor(stat);
  const percent = Math.max(4, Math.min(100, Math.round((value / Math.max(max, 1)) * 100)));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 font-semibold" style={{ color }}>
          <StatDot stat={stat} />
          {statShort(stat)}
          <span className="font-normal text-muted-foreground">{statName(stat)}</span>
        </span>
        <span className="font-mono text-foreground/90">{value.toFixed(2)}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${percent}%`, backgroundColor: color, opacity: 0.85 }}
        />
      </div>
      {children}
    </div>
  );
}
