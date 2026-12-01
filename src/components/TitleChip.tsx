import { Award, Crown, Sparkles, Star } from "lucide-react";
import type { Title } from "@/types/db";
import { cn } from "@/lib/utils";

const KIND_LABEL: Record<Title["kind"], string> = {
  common: "Role title",
  event: "Event title",
  auto: "Achievement",
};

export function TitleChip({
  title,
  showKind = false,
  className,
}: {
  title: Pick<Title, "name" | "kind" | "bonus_points" | "is_cosmetic">;
  showKind?: boolean;
  className?: string;
}) {
  const Icon = title.kind === "common" ? Award : title.kind === "event" ? Crown : Sparkles;
  const tone =
    title.kind === "common"
      ? "border-amber-300/30 bg-amber-400/10 text-amber-100"
      : title.kind === "event"
        ? "border-cyan-300/30 bg-cyan-400/10 text-cyan-100"
        : "border-white/10 bg-white/[0.04] text-muted-foreground";

  return (
    <span
      className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium", tone, className)}
      title={showKind ? KIND_LABEL[title.kind] : undefined}
    >
      <Icon className="h-3.5 w-3.5" />
      {title.name}
      {title.bonus_points > 0 ? (
        <span className="font-mono text-[11px] opacity-80">+{title.bonus_points}</span>
      ) : (
        <span className="text-[10px] uppercase tracking-wide opacity-60">cosmetic</span>
      )}
    </span>
  );
}

export function TitleLegend({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-2 text-xs", className)}>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/10 px-2.5 py-1 text-amber-100">
        <Award className="h-3.5 w-3.5" /> Role title · fixed bonus
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/30 bg-cyan-400/10 px-2.5 py-1 text-cyan-100">
        <Crown className="h-3.5 w-3.5" /> Event title · 0–30 bonus
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-muted-foreground">
        <Star className="h-3.5 w-3.5" /> Achievement · cosmetic
      </span>
    </div>
  );
}
