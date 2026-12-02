import { useState } from "react";
import { EyeOff, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/AuthProvider";
import { invalidateAll, setAdventureMode } from "@/lib/api";
import { cn } from "@/lib/utils";

export function AdventureToggle({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { profile, refreshProfile } = useAuth();
  const [busy, setBusy] = useState(false);
  if (!profile) return null;
  const enabled = profile.adventure_mode;

  async function toggle() {
    if (!profile || busy) return;
    const next = !profile.adventure_mode;
    setBusy(true);
    try {
      await setAdventureMode(next);
      await refreshProfile();
      await invalidateAll();
      toast.success(next ? "Adventure Mode on" : "Adventure Mode off", {
        description: next
          ? "Stats, level, and your avatar are visible again."
          : "Your points still count. Progress is still tracking behind the scenes.",
      });
    } catch (cause) {
      toast.error("Could not change display mode", {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={toggle}
      disabled={busy}
      className={cn(
        "group flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-left transition-colors hover:bg-white/[0.05] disabled:opacity-60",
        className,
      )}
    >
      <span className="flex min-w-0 items-center gap-3">
        <span
          className={cn(
            "grid h-9 w-9 shrink-0 place-items-center rounded-xl border",
            enabled
              ? "border-amber-300/30 bg-amber-400/10 text-amber-300"
              : "border-white/10 bg-white/5 text-muted-foreground",
          )}
        >
          {enabled ? <Sparkles className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 text-sm font-semibold">
            Adventure Mode {enabled ? "on" : "off"}
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
          </span>
          <span className="block text-xs text-muted-foreground">
            {enabled
              ? "Stats, level, and avatar visible."
              : "Points still count. Progress is still tracking."}
          </span>
        </span>
      </span>
      <span
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full border transition-colors",
          enabled ? "border-amber-300/40 bg-amber-400/30" : "border-white/10 bg-white/10",
        )}
        aria-hidden
      >
        <span
          className={cn(
            "absolute top-0.5 h-4.5 w-4.5 rounded-full bg-white shadow transition-transform",
            enabled ? "translate-x-5" : "translate-x-0.5",
          )}
          style={{ height: "1.125rem", width: "1.125rem" }}
        />
      </span>
      {!compact && <span className="sr-only">Toggle Adventure Mode</span>}
    </button>
  );
}
