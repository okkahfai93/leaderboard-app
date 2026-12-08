import { create } from "zustand";
import type { StatTotals, TitleKind } from "@/types/db";

export type AchievementCelebrationInput =
  | {
      kind: "join";
      eventTitle: string;
      points: number;
      levelUp: boolean;
      level: number;
    }
  | {
      kind: "title";
      profileTitleId: string;
      titleName: string;
      titleKind: TitleKind;
      eventTitle: string | null;
      points: number;
      preview?: boolean;
    }
  | {
      kind: "tier";
      celebrationId: string;
      fromStage: string;
      toStage: string;
      fromStats: StatTotals;
      toStats: StatTotals;
      seed: string | null;
    };

export type AchievementCelebrationItem = AchievementCelebrationInput & { id: string };

type AchievementCelebrationState = {
  current: AchievementCelebrationItem | null;
  queue: AchievementCelebrationItem[];
  celebrateAchievement: (input: AchievementCelebrationInput) => void;
  dismissAchievement: () => void;
  clearAchievements: () => void;
};

let nextId = 0;

function createCelebrationItem(input: AchievementCelebrationInput): AchievementCelebrationItem {
  nextId += 1;
  return { ...input, id: `achievement-${nextId}` };
}

export const useAchievementCelebrationStore = create<AchievementCelebrationState>((set) => ({
  current: null,
  queue: [],
  celebrateAchievement: (input) =>
    set((state) => {
      if (input.kind === "tier") {
        const alreadyQueued =
          (state.current?.kind === "tier" &&
            state.current.celebrationId === input.celebrationId) ||
          state.queue.some(
            (item) =>
              item.kind === "tier" && item.celebrationId === input.celebrationId,
          );
        if (alreadyQueued) return state;
      }
      const item = createCelebrationItem(input);
      if (!state.current) return { current: item };
      return { queue: [...state.queue, item] };
    }),
  dismissAchievement: () =>
    set((state) => {
      if (state.queue.length === 0) return { current: null };
      const [next, ...rest] = state.queue;
      return { current: next, queue: rest };
    }),
  clearAchievements: () => set({ current: null, queue: [] }),
}));

export function celebrateAchievement(input: AchievementCelebrationInput): void {
  useAchievementCelebrationStore.getState().celebrateAchievement(input);
}
