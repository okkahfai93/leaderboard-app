import { useTranslation } from "react-i18next";
import { STAT_KEYS, STAT_META, statTotal } from "@/lib/scoring";
import { statName, statShort } from "@/i18n/catalog";
import type { StatCode, StatTotals } from "@/types/db";
import { useTheme } from "@/features/theme/theme-context";
import { cn } from "@/lib/utils";
import strIcon from "@/assets/sprites/stat-icons/str.png";
import dexIcon from "@/assets/sprites/stat-icons/dex.png";
import intIcon from "@/assets/sprites/stat-icons/int.png";
import chaIcon from "@/assets/sprites/stat-icons/cha.png";

function useStatColor(stat: StatCode): string {
  const { theme } = useTheme();
  const meta = STAT_META[stat];
  return theme === "dark" ? meta.color : meta.lightColor;
}

const STAT_ICON: Record<StatCode, string> = {
  str: strIcon,
  dex: dexIcon,
  int: intIcon,
  cha: chaIcon,
};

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

export function StatDiamond({
  stats,
  className,
}: {
  stats: Partial<StatTotals> | null;
  className?: string;
}) {
  const { theme } = useTheme();
  const values = STAT_KEYS.map((stat) => statTotal(stats, stat));
  const max = Math.max(...values, 1);
  const ratios = values.map((value) => Math.max(0.06, value / max));
  const nodes = [
    { stat: STAT_KEYS[0], position: "left-1/2 top-0 -translate-x-1/2 -translate-y-1/2" },
    { stat: STAT_KEYS[1], position: "right-0 top-1/2 translate-x-1/2 -translate-y-1/2" },
    { stat: STAT_KEYS[2], position: "bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2" },
    { stat: STAT_KEYS[3], position: "left-0 top-1/2 -translate-x-1/2 -translate-y-1/2" },
  ];
  const colorOf = (stat: StatCode) =>
    theme === "dark" ? STAT_META[stat].color : STAT_META[stat].lightColor;

  return (
    <div className={cn("mx-auto flex w-full max-w-[280px] justify-center px-6 py-8", className)}>
      <div
        className="group/stat relative aspect-square w-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
        tabIndex={0}
        aria-label={STAT_KEYS.map((stat) => `${statName(stat)}: ${statTotal(stats, stat).toFixed(2)}`).join(", ")}
      >
        <svg viewBox="0 0 240 240" className="h-full w-full overflow-visible" aria-hidden>
          {[0.25, 0.5, 0.75, 1].map((ring) => (
            <polygon
              key={ring}
              points={STAT_KEYS.map((_, i) => axisPoint(i, ring)).join(" ")}
              fill="none"
              className="stroke-border"
              strokeWidth={1}
            />
          ))}
          {STAT_KEYS.map((_, i) => {
            const [x, y] = axisXY(i, 1);
            return (
              <line
                key={i}
                x1={CENTER}
                y1={CENTER}
                x2={x}
                y2={y}
                className="stroke-border"
                strokeWidth={1}
              />
            );
          })}
          <polygon
            points={STAT_KEYS.map((_, i) => axisPoint(i, ratios[i])).join(" ")}
            className="fill-amber-400/20 stroke-amber-500/90 dark:fill-amber-300/15 dark:stroke-amber-300/90"
            strokeWidth={2}
            strokeLinejoin="round"
          />
          {STAT_KEYS.map((stat, i) => {
            const [x, y] = axisXY(i, ratios[i]);
            return <circle key={stat} cx={x} cy={y} r={3.5} fill={colorOf(stat)} />;
          })}
        </svg>
        {nodes.map(({ stat, position }) => (
          <div
            key={stat}
            className={cn(
              "absolute flex w-20 items-center justify-center text-center",
              position,
            )}
          >
            <StatNode stat={stat} value={statTotal(stats, stat)} />
          </div>
        ))}
      </div>
    </div>
  );
}

const CENTER = 120;
const RADIUS = 92;
const AXIS_ANGLES = [-90, 0, 90, 180];

function axisXY(index: number, ratio: number): [number, number] {
  const rad = (AXIS_ANGLES[index] * Math.PI) / 180;
  const r = RADIUS * ratio;
  return [CENTER + Math.cos(rad) * r, CENTER + Math.sin(rad) * r];
}

function axisPoint(index: number, ratio: number): string {
  return axisXY(index, ratio).join(",");
}

function StatNode({ stat, value }: { stat: StatCode; value: number }) {
  const color = useStatColor(stat);
  return (
    <span
      className="relative inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em]"
      style={{ color }}
    >
      <span className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-sm font-semibold leading-5 tabular-nums opacity-0 transition-opacity duration-200 group-hover/stat:opacity-100 group-focus-visible/stat:opacity-100">
        {value.toFixed(2)}
      </span>
      <img src={STAT_ICON[stat]} alt="" className="h-5 w-5 shrink-0 object-contain" />
      {statShort(stat)}
    </span>
  );
}
