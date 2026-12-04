import { useTranslation } from "react-i18next";
import { Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { celebrateAchievement } from "@/stores/achievementCelebration";

const PREVIEW_CELEBRATION = {
  eventTitle: "Community Game Night",
  points: 10,
  levelUp: true,
  level: 4,
};

export function AchievementPreviewButton() {
  const { t } = useTranslation();
  if (!import.meta.env.DEV) return null;

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => celebrateAchievement(PREVIEW_CELEBRATION)}
      className="fixed bottom-24 left-4 z-40 border-amber-400/40 bg-background/80 text-amber-700 backdrop-blur dark:border-amber-300/20 dark:text-amber-200 md:bottom-6"
    >
      <Trophy className="h-4 w-4" />
      {t("achievements.preview")}
    </Button>
  );
}
