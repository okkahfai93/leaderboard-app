import { create } from "zustand";
import { LATEST_RELEASE_ID } from "@/content/releaseNotes";

export const WHATS_NEW_SEEN_STORAGE_KEY = "community-quest-whats-new-seen";

function readSeenId(): string | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(WHATS_NEW_SEEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

type WhatsNewState = {
  seenId: string | null;
  markSeen: (id: string) => void;
};

export const useWhatsNewStore = create<WhatsNewState>((set) => ({
  seenId: readSeenId(),
  markSeen: (id) =>
    set(() => {
      try {
        if (typeof window !== "undefined") {
          window.localStorage.setItem(WHATS_NEW_SEEN_STORAGE_KEY, id);
        }
      } catch {
        // Storage is optional; the in-memory state still clears the marker.
      }
      return { seenId: id };
    }),
}));

export function useWhatsNewUnread(): boolean {
  const seenId = useWhatsNewStore((state) => state.seenId);
  return seenId !== LATEST_RELEASE_ID;
}
