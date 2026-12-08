import { useCallback, useState } from "react";
import { TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TierUpOverlay } from "@/features/achievements/TierUpOverlay";
import { STAGE_ORDER } from "@/lib/scoring";
import type { StatTotals } from "@/types/db";

const PREVIEW_SEED = "str-dex-fighter-preview";

type Stage = (typeof STAGE_ORDER)[number];

const TIER_PAIRS: Array<{ from: Stage; to: Stage }> = STAGE_ORDER.slice(0, -1).map(
  (from, index) => ({
    from,
    to: STAGE_ORDER[index + 1],
  }),
);

const PREVIEW_STATS: Record<Stage, StatTotals> = {
  novice: { str: 3, dex: 2, int: 1, cha: 1 },
  adept: { str: 5, dex: 4, int: 3, cha: 2 },
  champion: { str: 8, dex: 7, int: 5, cha: 4 },
  awakened: { str: 10, dex: 9, int: 8, cha: 7 },
};

export function TierUpPreview() {
  const [active, setActive] = useState(false);
  const [pairIndex, setPairIndex] = useState(0);

  const close = useCallback(() => {
    setActive(false);
    setPairIndex((index) => (index + 1) % TIER_PAIRS.length);
  }, []);

  if (!import.meta.env.DEV) return null;

  const pair = TIER_PAIRS[pairIndex];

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
      {active && (
        <TierUpOverlay
          fromStage={pair.from}
          toStage={pair.to}
          fromStats={PREVIEW_STATS[pair.from]}
          toStats={PREVIEW_STATS[pair.to]}
          seed={PREVIEW_SEED}
          onDone={close}
        />
      )}
    </>
  );
}
