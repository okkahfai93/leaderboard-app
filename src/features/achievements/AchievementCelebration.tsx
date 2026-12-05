import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useTranslation } from "react-i18next";
import { Sparkles, Trophy, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { acknowledgeProfileTitles } from "@/lib/api";
import { playAchievementChime } from "@/lib/achievementSound";
import { useAchievementCelebrationStore } from "@/stores/achievementCelebration";

const CELEBRATION_DURATION_MS = 6000;

const CONFETTI_COLORS = ["#fbbf24", "#5ff0d0", "#34d399", "#a78bfa"];

const CONFETTI_PIECES = Array.from({ length: 28 }, (_, index) => ({
  left: (index * 37 + 11) % 100,
  delay: (index % 7) * 0.18,
  duration: 2.6 + (index % 5) * 0.35,
  drift: (index % 2 === 0 ? 1 : -1) * (18 + (index % 4) * 12),
  rotation: 180 + (index % 6) * 90,
  color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
  size: 6 + (index % 3) * 3,
}));

export function AchievementCelebration() {
  const { t } = useTranslation();
  const current = useAchievementCelebrationStore((state) => state.current);
  const dismissAchievement = useAchievementCelebrationStore((state) => state.dismissAchievement);
  const soundEnabled = useAchievementCelebrationStore((state) => state.soundEnabled);
  const setSoundEnabled = useAchievementCelebrationStore((state) => state.setSoundEnabled);
  const playedIdRef = useRef<string | null>(null);
  const currentId = current?.id;

  useEffect(() => {
    if (!currentId) {
      playedIdRef.current = null;
      return;
    }
    if (playedIdRef.current === currentId) return;
    playedIdRef.current = currentId;
    if (soundEnabled) playAchievementChime();
  }, [currentId, soundEnabled]);

  useEffect(() => {
    if (!currentId) return;
    const timer = window.setTimeout(() => dismissAchievement(), CELEBRATION_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [currentId, dismissAchievement]);

  const currentProfileTitleId =
    current?.kind === "title" && !current.preview ? current.profileTitleId : null;

  useEffect(() => {
    if (!currentProfileTitleId) return;
    void acknowledgeProfileTitles([currentProfileTitleId]).catch(() => undefined);
  }, [currentProfileTitleId]);

  return (
    <DialogPrimitive.Root
      open={Boolean(current)}
      onOpenChange={(open) => {
        if (!open) dismissAchievement();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[100] bg-[radial-gradient(circle_at_50%_35%,rgba(251,191,36,0.16),rgba(2,6,23,0.88)_45%,rgba(2,6,23,0.96))] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[100] overflow-hidden"
        >
          {CONFETTI_PIECES.map((piece, index) => (
            <span
              key={`${currentId ?? "idle"}-${index}`}
              className="achievement-confetti"
              style={
                {
                  left: `${piece.left}%`,
                  backgroundColor: piece.color,
                  width: piece.size,
                  height: piece.size * 1.6,
                  animationDelay: `${piece.delay}s`,
                  animationDuration: `${piece.duration}s`,
                  "--confetti-drift": `${piece.drift}px`,
                  "--confetti-rotation": `${piece.rotation}deg`,
                } as CSSProperties
              }
            />
          ))}
        </div>
        {current && (
          <DialogPrimitive.Content
            key={current.id}
            className="achievement-card fixed left-1/2 top-1/2 z-[100] w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-3xl border border-amber-400/40 bg-card bg-[radial-gradient(circle_at_top,rgba(251,191,36,0.18),transparent_42%)] p-6 pb-8 text-center shadow-[0_30px_120px_-30px_rgba(251,191,36,0.55)] outline-none dark:border-amber-300/30"
          >
            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              aria-label={soundEnabled ? t("achievements.mute") : t("achievements.unmute")}
              aria-pressed={!soundEnabled}
              className="absolute right-4 top-4 rounded-full border border-border bg-muted/40 p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <div className="relative mx-auto mb-5 grid h-20 w-20 place-items-center">
              <span className="achievement-ring absolute inset-0 rounded-full border border-amber-400/40 bg-amber-400/10 dark:border-amber-300/30" />
              <span className="relative grid h-16 w-16 place-items-center rounded-full border border-amber-200/40 bg-gradient-to-br from-amber-300 to-orange-500 text-slate-950 shadow-[0_0_40px_-6px_rgba(251,191,36,0.85)]">
                <Trophy className="h-8 w-8" />
              </span>
            </div>

            <p className="eyebrow text-amber-700/80 dark:text-amber-300/80">
              {current.kind === "title" && current.titleKind !== "auto"
                ? t("achievements.titleEyebrow")
                : t("achievements.eyebrow")}
            </p>
            <DialogPrimitive.Title className="mt-2 font-display text-3xl font-semibold tracking-wide text-amber-800 dark:text-amber-100">
              {t("achievements.heading")}
            </DialogPrimitive.Title>
            <DialogPrimitive.Description asChild>
              <div className="mt-3 space-y-3">
                {current.kind === "join" ? (
                  <p className="line-clamp-2 text-balance text-base text-foreground">
                    {t("achievements.joined", { title: current.eventTitle })}
                  </p>
                ) : (
                  <>
                    <p className="line-clamp-2 text-balance text-base text-foreground">
                      {t("achievements.titleEarned", { title: current.titleName })}
                    </p>
                    {current.eventTitle && (
                      <p className="text-sm text-muted-foreground">
                        {t("achievements.titleForEvent", { event: current.eventTitle })}
                      </p>
                    )}
                  </>
                )}
                {current.points > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-sm font-semibold text-amber-800 dark:border-amber-300/30 dark:text-amber-200">
                    +{current.points} {t("common.points")}
                  </span>
                )}
                {current.kind === "join" && current.levelUp && (
                  <p className="text-sm font-medium text-amber-700 dark:text-amber-300">
                    {t("achievements.levelUp", { level: current.level })}
                  </p>
                )}
              </div>
            </DialogPrimitive.Description>

            <Button variant="gold" size="lg" className="mt-6 w-full" onClick={dismissAchievement}>
              <Sparkles className="h-4 w-4" />
              {t("achievements.continue")}
            </Button>

            <span
              aria-hidden="true"
              className="achievement-progress absolute inset-x-0 bottom-0 h-1 origin-left bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400"
              style={{ animationDuration: `${CELEBRATION_DURATION_MS}ms` }}
            />
          </DialogPrimitive.Content>
        )}
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
