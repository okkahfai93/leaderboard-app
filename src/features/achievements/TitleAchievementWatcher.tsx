import { useEffect, useRef } from "react";
import { useAuth } from "@/features/auth/AuthProvider";
import { fetchPendingTitleCelebrations } from "@/lib/api";
import {
  celebrateAchievement,
  useAchievementCelebrationStore,
} from "@/stores/achievementCelebration";

export function TitleAchievementWatcher() {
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
    fetchPendingTitleCelebrations(userId)
      .then((items) => {
        if (cancelled) return;
        const announced = announcedRef.current;
        if (!announced || announced.userId !== userId) return;
        for (const item of items) {
          if (announced.ids.has(item.profile_title_id)) continue;
          announced.ids.add(item.profile_title_id);
          celebrateAchievement({
            kind: "title",
            profileTitleId: item.profile_title_id,
            titleName: item.title_name,
            titleKind: item.title_kind,
            eventTitle: item.event_title,
            points: item.bonus_points,
          });
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [userId, clearAchievements]);

  return null;
}
