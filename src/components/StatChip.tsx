import type { ReactNode } from "react";
import { STAT_META, statTotal } from "@/lib/scoring";
import type { StatCode, StatTotals } from "@/types/db";
import { cn } from "@/lib/utils";

export function StatDot({ stat, className }: { stat: StatCode; className?: string }) {
  return (
    <span
      className={cn("inline-block h-2 w-2 rounded-full", className)}
      style={{ backgroundColor: STAT_META[stat].color }}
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
  const meta = STAT_META[stat];
  return (
    <span
      className={cn("stat-chip", className)}
      style={{ borderColor: `${meta.color}55`, color: meta.color, backgroundColor: `${meta.color}12` }}
    >
      <StatDot stat={stat} />
      {showName ? meta.name : meta.short}
      {typeof value === "number" && <span className="font-mono text-foreground/90">{value.toFixed(2)}</span>}
    </span>
  );
}

export function StatSummary({ stats, className }: { stats: Partial<StatTotals> | null; className?: string }) {
  const entries = (["str", "dex", "int", "cha"] as StatCode[]).filter((stat) => statTotal(stats, stat) > 0);
  if (entries.length === 0) {
    return <span className={cn("text-xs text-muted-foreground", className)}>No stat growth yet</span>;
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
  const meta = STAT_META[stat];
  const percent = Math.max(4, Math.min(100, Math.round((value / Math.max(max, 1)) * 100)));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 font-semibold" style={{ color: meta.color }}>
          <StatDot stat={stat} />
          {meta.short}
          <span className="font-normal text-muted-foreground">{meta.name}</span>
        </span>
        <span className="font-mono text-foreground/90">{value.toFixed(2)}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${percent}%`, backgroundColor: meta.color, opacity: 0.85 }}
        />
      </div>
      {children}
    </div>
  );
}
