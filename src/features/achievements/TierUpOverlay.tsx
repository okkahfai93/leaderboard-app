import { useEffect } from "react";
import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { Avatar } from "@/features/profile/Avatar";
import { playTierUpSound } from "@/lib/tierUpSound";
import { STAGE_ORDER } from "@/lib/scoring";
import { stageName } from "@/i18n/catalog";
import { cn } from "@/lib/utils";
import type { StatTotals } from "@/types/db";

export const TIER_UP_DURATION_MS = 4800;

type Stage = (typeof STAGE_ORDER)[number];

function stageIndex(stage: string): number {
  const index = STAGE_ORDER.indexOf(stage as Stage);
  return index < 0 ? 0 : index;
}

export interface TierUpOverlayProps {
  fromStage: string;
  toStage: string;
  fromStats?: Partial<StatTotals> | null;
  toStats?: Partial<StatTotals> | null;
  seed?: string | null;
  onDone: () => void;
}

export function TierUpOverlay({
  fromStage,
  toStage,
  fromStats,
  toStats,
  seed,
  onDone,
}: TierUpOverlayProps) {
  const { t } = useTranslation();
  const fromIndex = stageIndex(fromStage);
  const toIndex = stageIndex(toStage);
  const currentLabel = stageName(fromStage);
  const nextLabel = stageName(toStage);

  useEffect(() => {
    playTierUpSound();
    const timer = window.setTimeout(onDone, TIER_UP_DURATION_MS);
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDone();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleKey);
    };
  }, [onDone]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("achievements.tierUp.ariaLabel")}
      onClick={onDone}
      className="tier-overlay fixed inset-0 z-[110] flex cursor-pointer flex-col items-center justify-center overflow-hidden px-4 text-center"
    >
      <div aria-hidden="true" className="tier-grid pointer-events-none absolute inset-0" />

      <p className="relative z-10 mb-3 whitespace-nowrap font-display text-xs font-semibold uppercase tracking-[0.55em] text-sky-200/80 sm:text-sm">
        {t("achievements.tierUp.eyebrow")}
      </p>

      <div
        className="relative z-10 grid place-items-center"
        style={{
          width: "min(58vw, 17rem, 42vh)",
          height: "min(58vw, 17rem, 42vh)",
        }}
      >
        <span aria-hidden="true" className="tier-aura absolute inset-[8%] rounded-full" />
        <span aria-hidden="true" className="tier-ring absolute inset-[4%] rounded-full" />

        <div className="tier-avatar-from absolute inset-[6%]">
          <Avatar seed={seed} stage={fromStage} stats={fromStats} />
        </div>
        <div className="tier-avatar-to absolute inset-[6%]">
          <Avatar seed={seed} stage={toStage} stats={toStats} />
        </div>

        <span aria-hidden="true" className="tier-beam absolute inset-x-[36%] bottom-0 top-0" />
        <span aria-hidden="true" className="tier-burst pointer-events-none absolute inset-[14%] rounded-full" />
      </div>

      <div className="relative z-10 mt-4 flex h-20 w-full max-w-md items-start justify-center px-2">
        <div className="tier-copy-intro absolute inset-x-0 top-0">
          <p className="whitespace-nowrap text-sm font-medium uppercase tracking-[0.35em] text-sky-100/80">
            {t("achievements.tierUp.requirementsMet")}
          </p>
          <p className="mt-2 whitespace-nowrap text-xs text-sky-100/50">
            {currentLabel} → {nextLabel}
          </p>
        </div>
        <div className="tier-copy-outro absolute inset-x-0 top-0">
          <p className="whitespace-nowrap font-display text-3xl font-semibold uppercase tracking-[0.2em] text-amber-200 sm:text-4xl">
            {t("achievements.tierUp.heading")}
          </p>
          <p className="mt-2 whitespace-nowrap text-sm font-medium uppercase tracking-[0.35em] text-amber-100/70">
            {t("achievements.tierUp.unlocked", { stage: nextLabel })}
          </p>
        </div>
      </div>

      <div className="relative z-10 mt-4 w-[min(84vw,22rem)]">
        <div className="relative flex items-start justify-between">
          <span
            aria-hidden="true"
            className="tier-track-line absolute left-[12%] right-[12%] top-[7px] h-0.5 rounded-full bg-white/10"
          />
          <span
            aria-hidden="true"
            className="tier-track-fill absolute left-[12%] right-[12%] top-[7px] h-0.5 origin-left rounded-full bg-gradient-to-r from-amber-300 to-teal-300"
            style={
              {
                "--track-start": fromIndex / (STAGE_ORDER.length - 1),
                "--track-end": toIndex / (STAGE_ORDER.length - 1),
              } as CSSProperties
            }
          />
          {STAGE_ORDER.map((stage, index) => {
            const isCurrent = index === fromIndex;
            const isNext = index === toIndex;
            const isPast = index < fromIndex;
            return (
              <div key={stage} className="flex w-12 flex-col items-center gap-2">
                <span
                  aria-hidden="true"
                  className={cn(
                    "tier-track-node relative h-3.5 w-3.5 rounded-full border",
                    isCurrent && "tier-track-node-current border-amber-300 bg-amber-300",
                    isNext && "tier-track-node-next border-teal-300/70 bg-background",
                    isPast && "border-amber-300/40 bg-amber-300/50",
                    !isCurrent && !isNext && !isPast && "border-white/25 bg-white/5",
                  )}
                />
                <span
                  className={cn(
                    "text-[9px] font-semibold uppercase tracking-[0.1em]",
                    isCurrent
                      ? "text-amber-200"
                      : isNext
                        ? "text-teal-200"
                        : "text-white/40",
                  )}
                >
                  {stageName(stage)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <span
        aria-hidden="true"
        className="tier-progress absolute inset-x-0 bottom-0 h-1 origin-left bg-gradient-to-r from-amber-300 via-teal-300 to-sky-400"
        style={{ animationDuration: `${TIER_UP_DURATION_MS}ms` }}
      />

      <p className="absolute bottom-6 z-10 text-[11px] uppercase tracking-[0.3em] text-white/40">
        {t("achievements.tierUp.skip")}
      </p>
    </div>
  );
}
