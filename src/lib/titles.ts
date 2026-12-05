import { Award, Crown, Star, type LucideIcon } from "lucide-react";
import type { TitleKind } from "@/types/db";
import { TITLE_POINT_MAX, TITLE_POINT_MIN } from "@/lib/scoring";

/**
 * Single reference for the three title kinds.
 *
 * Persisted values come from the Postgres `title_kind` enum
 * (supabase/migrations/20261202000000_init.sql). The award rules are enforced
 * by `titles_stat_code_valid` (supabase/migrations/20261203000300_helper_host_titles.sql):
 *   - common / event: manual titles, +1 to +3 bonus points
 *   - auto:           automatic cosmetic titles, 0 bonus points
 */
export type TitleKindMeta = {
  /** Kind label, e.g. "Title", "Event title", "Achievement". */
  labelKey: `catalog.titleKinds.${TitleKind}`;
  /** Section heading used when grouping earned titles. */
  groupKey: "common.titles" | "profile.eventTitles" | "common.achievements";
  /** Legend copy, e.g. "Title · 1–3 bonus". */
  legendKey: "titleChip.legendTitle" | "titleChip.legendEvent" | "titleChip.legendAchievement";
  icon: LucideIcon;
  /** Automatic and worth no points. */
  cosmetic: boolean;
  /** Bonus-point range enforced by the DB check constraint. */
  minBonus: number;
  maxBonus: number;
  /** Chip styling shared by TitleChip and TitleLegend. */
  tone: string;
};

/** Runtime list in display order. Keep in sync with the `TitleKind` union. */
export const TITLE_KINDS = [
  "common",
  "event",
  "auto",
] as const satisfies readonly TitleKind[];

export const TITLE_KIND_META: Record<TitleKind, TitleKindMeta> = {
  common: {
    labelKey: "catalog.titleKinds.common",
    groupKey: "common.titles",
    legendKey: "titleChip.legendTitle",
    icon: Award,
    cosmetic: false,
    minBonus: TITLE_POINT_MIN,
    maxBonus: TITLE_POINT_MAX,
    tone:
      "border-amber-400/40 bg-amber-400/10 text-amber-800 dark:border-amber-300/30 dark:text-amber-100",
  },
  event: {
    labelKey: "catalog.titleKinds.event",
    groupKey: "profile.eventTitles",
    legendKey: "titleChip.legendEvent",
    icon: Crown,
    cosmetic: false,
    minBonus: TITLE_POINT_MIN,
    maxBonus: TITLE_POINT_MAX,
    tone:
      "border-cyan-400/40 bg-cyan-400/10 text-cyan-800 dark:border-cyan-300/30 dark:text-cyan-100",
  },
  auto: {
    labelKey: "catalog.titleKinds.auto",
    groupKey: "common.achievements",
    legendKey: "titleChip.legendAchievement",
    icon: Star,
    cosmetic: true,
    minBonus: 0,
    maxBonus: 0,
    tone: "border-border bg-muted/40 text-muted-foreground",
  },
};
