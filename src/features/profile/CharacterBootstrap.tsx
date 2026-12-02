import { useEffect, useRef } from "react";
import { useAuth } from "@/features/auth/AuthProvider";
import { ensureCharacter, swrKeys, useCurrentSeason } from "@/lib/api";
import { mutate } from "swr";

export function CharacterBootstrap() {
  const { session, profile } = useAuth();
  const { data: season } = useCurrentSeason();
  const attempted = useRef<string | null>(null);

  useEffect(() => {
    if (!session?.user || !profile || !season || season.status !== "active") return;
    const key = `${session.user.id}:${season.id}`;
    if (attempted.current === key) return;
    attempted.current = key;
    ensureCharacter(season.id)
      .then(() =>
        Promise.all([
          mutate(swrKeys.character(profile.id, season.id)),
          mutate(swrKeys.leaderboard(season.id)),
        ]),
      )
      .catch(() => {
        // The character is also created lazily by the first award. A failed
        // bootstrap should not block the member from browsing.
      });
  }, [session?.user, profile, season]);

  return null;
}
