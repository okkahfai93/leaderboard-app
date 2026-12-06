import { useCallback, useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { TrendingUp } from "lucide-react";
import { Avatar } from "@/features/profile/Avatar";
import { Button } from "@/components/ui/button";
import { playTierUpSound } from "@/lib/tierUpSound";
import { STAGE_ORDER } from "@/lib/scoring";
import { stageName } from "@/i18n/catalog";
import { cn } from "@/lib/utils";
import type { StatTotals } from "@/types/db";

const PREVIEW_DURATION_MS = 4800;
const PREVIEW_SEED = "tier-preview-wanderer";

type Stage = (typeof STAGE_ORDER)[number];

const TIER_PAIRS: Array<{ from: Stage; to: Stage; fromIndex: number; toIndex: number }> = STAGE_ORDER
  .slice(0, -1)
  .map((from, index) => ({
    from,
    to: STAGE_ORDER[index + 1],
    fromIndex: index,
    toIndex: index + 1,
  }));

const PREVIEW_STATS: Record<Stage, StatTotals> = {
  novice: { str: 2, dex: 2, int: 2, cha: 2 },
  adept: { str: 4, dex: 4, int: 4, cha: 4 },
  champion: { str: 6, dex: 6, int: 6, cha: 5 },
  awakened: { str: 9, dex: 9, int: 9, cha: 8 },
};

function TierUpOverlay({
  pair,
  onDone,
}: {
  pair: { from: Stage; to: Stage; fromIndex: number; toIndex: number };
  onDone: () => void;
}) {
  const currentLabel = stageName(pair.from);
  const nextLabel = stageName(pair.to);

  useEffect(() => {
    playTierUpSound();
    const timer = window.setTimeout(onDone, PREVIEW_DURATION_MS);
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
      aria-label="Tier progression animation preview"
      onClick={onDone}
      className="tier-overlay fixed inset-0 z-[110] flex cursor-pointer flex-col items-center justify-center overflow-hidden px-4 text-center"
    >
      <div aria-hidden="true" className="tier-grid pointer-events-none absolute inset-0" />

      <p className="relative z-10 mb-3 font-display text-xs font-semibold uppercase tracking-[0.55em] text-sky-200/80 sm:text-sm">
        Stage progression
      </p>

      <div className="relative z-10 grid h-[min(58vw,17rem)] w-[min(58vw,17rem)] place-items-center">
        <span aria-hidden="true" className="tier-aura absolute inset-[8%] rounded-full" />
        <span aria-hidden="true" className="tier-ring absolute inset-[4%] rounded-full" />

        <div className="tier-avatar-from absolute inset-[6%]">
          <Avatar seed={PREVIEW_SEED} stage={pair.from} stats={PREVIEW_STATS[pair.from]} />
        </div>
        <div className="tier-avatar-to absolute inset-[6%]">
          <Avatar seed={PREVIEW_SEED} stage={pair.to} stats={PREVIEW_STATS[pair.to]} />
        </div>

        <span aria-hidden="true" className="tier-beam absolute inset-x-[36%] bottom-0 top-0" />
        <span aria-hidden="true" className="tier-burst pointer-events-none absolute inset-[14%] rounded-full" />
      </div>

      <div className="relative z-10 mt-5 h-16">
        <div className="tier-copy-intro absolute inset-x-0">
          <p className="text-sm font-medium uppercase tracking-[0.35em] text-sky-100/80">
            Requirements met
          </p>
          <p className="mt-2 text-xs text-sky-100/50">
            {currentLabel} → {nextLabel}
          </p>
        </div>
        <div className="tier-copy-outro absolute inset-x-0">
          <p className="font-display text-3xl font-semibold uppercase tracking-[0.2em] text-amber-200 sm:text-4xl">
            Tier up
          </p>
          <p className="mt-2 text-sm font-medium uppercase tracking-[0.35em] text-amber-100/70">
            {nextLabel} unlocked
          </p>
        </div>
      </div>

      <div className="relative z-10 mt-6 w-[min(84vw,22rem)]">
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
                "--track-start": pair.fromIndex / (STAGE_ORDER.length - 1),
                "--track-end": pair.toIndex / (STAGE_ORDER.length - 1),
              } as CSSProperties
            }
          />
          {STAGE_ORDER.map((stage, index) => {
            const isCurrent = index === pair.fromIndex;
            const isNext = index === pair.toIndex;
            const isPast = index < pair.fromIndex;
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
        style={{ animationDuration: `${PREVIEW_DURATION_MS}ms` }}
      />

      <p className="absolute bottom-6 z-10 text-[11px] uppercase tracking-[0.3em] text-white/40">
        Click anywhere to skip
      </p>
    </div>
  );
}

export function TierUpPreview() {
  const [active, setActive] = useState(false);
  const [pairIndex, setPairIndex] = useState(0);

  const close = useCallback(() => {
    setActive(false);
    setPairIndex((index) => (index + 1) % TIER_PAIRS.length);
  }, []);

  if (!import.meta.env.DEV) return null;

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setActive(true)}
        className="border-sky-400/40 bg-background/80 text-sky-700 backdrop-blur dark:border-sky-300/20 dark:text-sky-200"
      >
        <TrendingUp className="h-4 w-4" />
        Tier up
      </Button>
      {active && <TierUpOverlay pair={TIER_PAIRS[pairIndex]} onDone={close} />}
    </>
  );
}
