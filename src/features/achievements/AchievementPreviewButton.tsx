import { useTranslation } from "react-i18next";
import { Crown, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { celebrateAchievement } from "@/stores/achievementCelebration";

const PREVIEW_JOIN_CELEBRATION = {
  kind: "join" as const,
  eventTitle: "Community Game Night",
  points: 10,
  levelUp: true,
  level: 4,
};

const PREVIEW_TITLE_CELEBRATION = {
  kind: "title" as const,
  profileTitleId: "preview-title",
  titleName: "Helper",
  titleKind: "common" as const,
  eventTitle: "Community Game Night",
  points: 1,
  preview: true,
};

export function AchievementPreviewButton() {
  const { t } = useTranslation();
  if (!import.meta.env.DEV) return null;

  return (
    <div className="fixed bottom-24 left-4 z-40 flex flex-col items-start gap-2 md:bottom-6">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => celebrateAchievement(PREVIEW_JOIN_CELEBRATION)}
        className="border-amber-400/40 bg-background/80 text-amber-700 backdrop-blur dark:border-amber-300/20 dark:text-amber-200"
      >
        <Trophy className="h-4 w-4" />
        {t("achievements.preview")}
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => celebrateAchievement(PREVIEW_TITLE_CELEBRATION)}
        className="border-amber-400/40 bg-background/80 text-amber-700 backdrop-blur dark:border-amber-300/20 dark:text-amber-200"
      >
        <Crown className="h-4 w-4" />
        {t("achievements.previewTitle")}
      </Button>
    </div>
  );
}
