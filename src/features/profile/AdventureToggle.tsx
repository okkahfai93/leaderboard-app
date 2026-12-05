import { useState } from "react";
import { useTranslation } from "react-i18next";
import { EyeOff, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/AuthProvider";
import { invalidateAll, setAdventureMode } from "@/lib/api";
import { cn } from "@/lib/utils";

export function AdventureToggle({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { t } = useTranslation();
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
      toast.success(next ? t("profileMode.enabledToast") : t("profileMode.disabledToast"), {
        description: next ? t("profileMode.enabledToastBody") : t("profileMode.disabledToastBody"),
      });
    } catch (cause) {
      toast.error(t("profileMode.changeError"), {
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
        "group flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 p-3 text-left transition-colors hover:bg-muted/60 disabled:opacity-60",
        className,
      )}
    >
      <span className="flex min-w-0 items-center gap-3">
        <span
          className={cn(
            "grid h-9 w-9 shrink-0 place-items-center rounded-xl border",
            enabled
              ? "border-amber-400/40 bg-amber-400/10 text-amber-700 dark:border-amber-300/30 dark:text-amber-300"
              : "border-border bg-muted/60 text-muted-foreground",
          )}
        >
          {enabled ? <Sparkles className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 text-sm font-semibold">
            {enabled ? t("profileMode.adventureOn") : t("profileMode.adventureOff")}
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
          </span>
          <span className="block text-xs text-muted-foreground">
            {enabled ? t("profileMode.visible") : t("profileMode.hidden")}
          </span>
        </span>
      </span>
      <span
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full border transition-colors",
          enabled ? "border-amber-400/50 bg-amber-400/40 dark:border-amber-300/40 dark:bg-amber-400/30" : "border-border bg-muted",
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
      {!compact && <span className="sr-only">{t("profileMode.toggle")}</span>}
    </button>
  );
}
