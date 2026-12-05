import { create } from "zustand";
import {
  readAchievementSoundPreference,
  writeAchievementSoundPreference,
} from "@/lib/achievementSound";
import type { TitleKind } from "@/types/db";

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
    };

export type AchievementCelebrationItem = AchievementCelebrationInput & { id: string };

type AchievementCelebrationState = {
  current: AchievementCelebrationItem | null;
  queue: AchievementCelebrationItem[];
  soundEnabled: boolean;
  celebrateAchievement: (input: AchievementCelebrationInput) => void;
  dismissAchievement: () => void;
  clearAchievements: () => void;
  setSoundEnabled: (enabled: boolean) => void;
};

let nextId = 0;

function createCelebrationItem(input: AchievementCelebrationInput): AchievementCelebrationItem {
  nextId += 1;
  return { ...input, id: `achievement-${nextId}` };
}

export const useAchievementCelebrationStore = create<AchievementCelebrationState>((set) => ({
  current: null,
  queue: [],
  soundEnabled: readAchievementSoundPreference(),
  celebrateAchievement: (input) =>
    set((state) => {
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
  setSoundEnabled: (enabled) => {
    writeAchievementSoundPreference(enabled);
    set({ soundEnabled: enabled });
  },
}));

export function celebrateAchievement(input: AchievementCelebrationInput): void {
  useAchievementCelebrationStore.getState().celebrateAchievement(input);
}
