import { celebrateAchievement } from "@/stores/achievementCelebration";
import type { ProgressionCelebration } from "@/types/db";

export function celebrateProgression(
  celebration: ProgressionCelebration | null | undefined,
): boolean {
  if (!celebration) return false;

  celebrateAchievement({
    kind: "tier",
    celebrationId: celebration.id,
    fromStage: celebration.from_stage,
    toStage: celebration.to_stage,
    fromStats: celebration.from_stat_totals,
    toStats: celebration.to_stat_totals,
    seed: celebration.avatar_seed,
  });
  return true;
}
