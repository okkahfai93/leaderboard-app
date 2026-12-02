import { beforeEach, describe, expect, it } from "vitest";
import { useAchievementCelebrationStore } from "@/stores/achievementCelebration";

const SOUND_PREFERENCE_KEY = "community-quest-achievement-sound";

const firstCelebration = {
  eventTitle: "Community Game Night",
  points: 10,
  levelUp: false,
  level: 2,
};

const store = useAchievementCelebrationStore;

beforeEach(() => {
  window.localStorage.clear();
  store.setState({ current: null, queue: [], soundEnabled: true });
});

describe("achievement celebration store", () => {
  it("makes the first celebration current", () => {
    store.getState().celebrateAchievement(firstCelebration);

    const { current, queue } = store.getState();
    expect(current).toMatchObject(firstCelebration);
    expect(current?.id).toBeTruthy();
    expect(queue).toEqual([]);
  });

  it("queues a second celebration while one is showing", () => {
    store.getState().celebrateAchievement(firstCelebration);
    store.getState().celebrateAchievement({ ...firstCelebration, eventTitle: "Board Game Night" });

    const { current, queue } = store.getState();
    expect(current?.eventTitle).toBe("Community Game Night");
    expect(queue).toHaveLength(1);
    expect(queue[0].eventTitle).toBe("Board Game Night");
  });

  it("advances to the queued celebration and empties when done", () => {
    store.getState().celebrateAchievement(firstCelebration);
    store.getState().celebrateAchievement({ ...firstCelebration, eventTitle: "Board Game Night" });

    store.getState().dismissAchievement();
    expect(store.getState().current?.eventTitle).toBe("Board Game Night");
    expect(store.getState().queue).toEqual([]);

    store.getState().dismissAchievement();
    expect(store.getState().current).toBeNull();
    expect(store.getState().queue).toEqual([]);
  });

  it("updates sound state and persists the preference", () => {
    store.getState().setSoundEnabled(false);
    expect(store.getState().soundEnabled).toBe(false);
    expect(window.localStorage.getItem(SOUND_PREFERENCE_KEY)).toBe("0");

    store.getState().setSoundEnabled(true);
    expect(store.getState().soundEnabled).toBe(true);
    expect(window.localStorage.getItem(SOUND_PREFERENCE_KEY)).toBe("1");
  });
});
