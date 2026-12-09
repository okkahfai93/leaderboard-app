import { AchievementPreviewButton } from "@/features/achievements/AchievementPreviewButton";
import { DigivolvePreview } from "@/features/dev/DigivolvePreview";
import { SfxPreview } from "@/features/dev/SfxPreview";
import { TierUpPreview } from "@/features/dev/TierUpPreview";

export function DevPreviewDock() {
  if (!import.meta.env.DEV) return null;

  return (
    <div className="fixed bottom-24 left-4 z-40 flex flex-col items-start gap-2 md:bottom-6">
      <AchievementPreviewButton />
      <DigivolvePreview />
      <TierUpPreview />
      <SfxPreview />
    </div>
  );
}
