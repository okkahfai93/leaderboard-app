import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <Link to="/leaderboard" className={cn("group inline-flex items-center gap-2.5", className)}>
      <span className="relative grid h-9 w-9 place-items-center rounded-xl border border-amber-300/30 bg-amber-400/10">
        <Sparkles className="h-5 w-5 text-amber-300 transition-transform group-hover:rotate-12" />
        <span className="absolute inset-0 rounded-xl bg-amber-400/10 blur-md" aria-hidden />
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block font-display text-base font-semibold tracking-wide text-foreground">
            Community Quest
          </span>
          <span className="block text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
            Seasonal adventures
          </span>
        </span>
      )}
    </Link>
  );
}
