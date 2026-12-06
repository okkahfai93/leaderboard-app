import { beforeEach, describe, expect, it } from "vitest";
import { useAchievementCelebrationStore } from "@/stores/achievementCelebration";

const firstCelebration = {
  kind: "join" as const,
  eventTitle: "Community Game Night",
  points: 10,
  levelUp: false,
  level: 2,
};

const titleCelebration = {
  kind: "title" as const,
  profileTitleId: "profile-title-1",
  titleName: "Helper",
  titleKind: "common" as const,
  eventTitle: "Community Game Night",
  points: 2,
};

const store = useAchievementCelebrationStore;

beforeEach(() => {
  window.localStorage.clear();
  store.setState({ current: null, queue: [] });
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

  it("supports title celebrations in the same queue", () => {
    store.getState().celebrateAchievement(titleCelebration);

    expect(store.getState().current).toMatchObject(titleCelebration);
    expect(store.getState().queue).toEqual([]);
  });

  it("clears current and queued celebrations", () => {
    store.getState().celebrateAchievement(firstCelebration);
    store.getState().celebrateAchievement(titleCelebration);

    store.getState().clearAchievements();

    expect(store.getState().current).toBeNull();
    expect(store.getState().queue).toEqual([]);
  });
});
