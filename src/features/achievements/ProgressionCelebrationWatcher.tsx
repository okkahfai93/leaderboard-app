import { useEffect, useRef } from "react";
import { useAuth } from "@/features/auth/AuthProvider";
import { fetchPendingProgressionCelebrations } from "@/lib/api";
import { celebrateProgression } from "@/lib/progressionCelebration";
import { useAchievementCelebrationStore } from "@/stores/achievementCelebration";

export function ProgressionCelebrationWatcher() {
  const { session } = useAuth();
  const userId = session?.user?.id ?? null;
  const clearAchievements = useAchievementCelebrationStore((state) => state.clearAchievements);
  const announcedRef = useRef<{ userId: string; ids: Set<string> } | null>(null);

  useEffect(() => {
    if (!userId) {
      announcedRef.current = null;
      clearAchievements();
      return;
    }

    if (announcedRef.current?.userId !== userId) {
      announcedRef.current = { userId, ids: new Set() };
      clearAchievements();
    }

    let cancelled = false;
    const load = () => {
      fetchPendingProgressionCelebrations(userId)
        .then((items) => {
          if (cancelled) return;
          const announced = announcedRef.current;
          if (!announced || announced.userId !== userId) return;
          for (const item of items) {
            if (announced.ids.has(item.id)) continue;
            announced.ids.add(item.id);
            celebrateProgression(item);
          }
        })
        .catch(() => undefined);
    };

    load();
    const interval = window.setInterval(load, 60_000);
    const handleFocus = () => load();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") load();
    };
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [userId, clearAchievements]);

  return null;
}
