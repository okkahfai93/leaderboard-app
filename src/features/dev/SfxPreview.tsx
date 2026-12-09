import type { LucideIcon } from "lucide-react";
import { Flame, Music, Play, Sparkles, TrendingUp, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { playAchievementChime } from "@/lib/achievementSound";
import { playDigivolveSound } from "@/lib/digivolveSound";
import { playTierUpSound } from "@/lib/tierUpSound";

interface SfxItem {
  id: string;
  label: string;
  icon: LucideIcon;
  play: () => void;
}

const SFX_ITEMS: SfxItem[] = [
  { id: "achievement", label: "Achievement chime", icon: Sparkles, play: playAchievementChime },
  { id: "tier-up", label: "Tier up", icon: TrendingUp, play: playTierUpSound },
  { id: "digivolve", label: "Digivolve", icon: Flame, play: playDigivolveSound },
];

export function SfxPreview() {
  if (!import.meta.env.DEV) return null;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="border-emerald-400/40 bg-background/80 text-emerald-700 backdrop-blur dark:border-emerald-300/20 dark:text-emerald-200"
        >
          <Volume2 className="h-4 w-4" />
          SFX
        </Button>
      </PopoverTrigger>
      <PopoverContent side="top" align="start" className="w-64 p-2">
        <p className="flex items-center gap-1.5 px-2 py-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <Music className="h-3.5 w-3.5" />
          Sound effects
        </p>
        <div className="mt-1 flex flex-col">
          {SFX_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <Button
                key={item.id}
                type="button"
                variant="ghost"
                size="sm"
                className="w-full justify-start gap-2"
                onClick={item.play}
              >
                <Icon className="h-4 w-4 text-muted-foreground" />
                <span className="flex-1 text-left">{item.label}</span>
                <Play className="h-3.5 w-3.5 text-muted-foreground/60" />
              </Button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
