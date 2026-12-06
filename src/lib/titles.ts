import { Crown, Star, type LucideIcon } from "lucide-react";
import type { TitleKind } from "@/types/db";

/**
 * Single reference for how title kinds are presented.
 *
 * Persisted values come from the Postgres `title_kind` enum
 * (supabase/migrations/20261202000000_init.sql). The award rules are enforced
 * by `titles_stat_code_valid` (supabase/migrations/20261203000300_helper_host_titles.sql):
 *   - common / event: manual titles, +1 to +3 bonus points
 *   - auto:           automatic cosmetic titles, 0 bonus points
 *
 * `common` and `event` are one visible "Title" type. The `event` kind only marks
 * event scope (`event_id`), not a separate icon, tone, legend, or group.
 */
export type TitleDisplayType = "title" | "achievement";

export type TitleTypeMeta = {
  /** User-facing type label, e.g. "Title" or "Achievement". */
  labelKey: "catalog.titleKinds.common" | "catalog.titleKinds.auto";
  /** Section heading used when grouping earned titles. */
  groupKey: "common.titles" | "common.achievements";
  /** Legend copy, e.g. "Title · 1–3 bonus". */
  legendKey: "titleChip.legendTitle" | "titleChip.legendAchievement";
  icon: LucideIcon;
  /** Chip styling shared by TitleChip and TitleLegend. */
  tone: string;
};

/** Runtime list in display order. */
export const TITLE_TYPES = [
  "title",
  "achievement",
] as const satisfies readonly TitleDisplayType[];

export function titleTypeOf(kind: TitleKind): TitleDisplayType {
  return kind === "auto" ? "achievement" : "title";
}

export const TITLE_TYPE_META: Record<TitleDisplayType, TitleTypeMeta> = {
  title: {
    labelKey: "catalog.titleKinds.common",
    groupKey: "common.titles",
    legendKey: "titleChip.legendTitle",
    icon: Crown,
    tone:
      "border-amber-400/40 bg-amber-400/10 text-amber-800 dark:border-amber-300/30 dark:text-amber-100",
  },
  achievement: {
    labelKey: "catalog.titleKinds.auto",
    groupKey: "common.achievements",
    legendKey: "titleChip.legendAchievement",
    icon: Star,
    tone: "border-border bg-muted/40 text-muted-foreground",
  },
};
