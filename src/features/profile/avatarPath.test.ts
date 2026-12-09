import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  T0_AVATAR_SRC,
  avatarPath,
  avatarSpriteSrc,
  t0AvatarSrc,
} from "@/features/profile/avatarPath";
import { t1AvatarSources } from "@/features/profile/t1-avatars";
import { t2AvatarSources } from "@/features/profile/t2-avatars";
import { t3AvatarSources } from "@/features/profile/t3-avatars";

function shippedPath(tier: string, key: string) {
  return resolve(process.cwd(), "src/assets/sprites/avatars", tier, `${key}.png`);
}

function expectSprite(src: string | undefined, tier: string, key: string) {
  expect(src).toBeDefined();
  expect(src).toContain(`/avatars/${tier}/${key}`);
  expect(src).not.toContain("?v=");
}

describe("avatarPath", () => {
  it("uses the strongest stat as primary and the second strongest as secondary", () => {
    expect(avatarPath({ str: 5, dex: 3, int: 2, cha: 2 }, "seed-1")).toBe("str-dex");
  });

  it("breaks a tied top two without skipping the tied stat", () => {
    const path = avatarPath({ str: 3, dex: 3, int: 1, cha: 1 }, "seed-1");
    expect(["str-dex", "dex-str"]).toContain(path);
  });

  it("keeps all-equal stats stable for a seed and distributes primaries across seeds", () => {
    const stats = { str: 1, dex: 1, int: 1, cha: 1 };
    const first = avatarPath(stats, "seed-1");
    expect(avatarPath(stats, "seed-1")).toBe(first);

    const primaries = new Set(
      Array.from({ length: 12 }, (_, index) => avatarPath(stats, `seed-${index}`).split("-")[0]),
    );
    expect(primaries.size).toBeGreaterThan(1);
  });
});

describe("t0AvatarSrc", () => {
  it("returns a sprite URL for every covered path", () => {
    expectSprite(t0AvatarSrc({ str: 5, dex: 3, int: 2, cha: 2 }, "seed-1"), "t0", "str-dex");
    expectSprite(t0AvatarSrc({ dex: 5, str: 3, int: 2, cha: 2 }, "seed-1"), "t0", "dex-str");
    expectSprite(t0AvatarSrc({ str: 5, int: 3, dex: 2, cha: 2 }, "seed-1"), "t0", "str-int");
    expectSprite(t0AvatarSrc({ int: 5, str: 3, dex: 2, cha: 2 }, "seed-1"), "t0", "int-str");
    expectSprite(t0AvatarSrc({ int: 5, dex: 3, str: 2, cha: 2 }, "seed-1"), "t0", "int-dex");
    expectSprite(t0AvatarSrc({ int: 5, cha: 3, str: 2, dex: 2 }, "seed-1"), "t0", "int-cha");
    expectSprite(t0AvatarSrc({ str: 5, cha: 3, dex: 2, int: 1 }, "seed-1"), "t0", "str-cha");
    expectSprite(t0AvatarSrc({ dex: 5, cha: 3, str: 2, int: 1 }, "seed-1"), "t0", "dex-cha");
    expectSprite(t0AvatarSrc({ dex: 5, int: 3, str: 2, cha: 1 }, "seed-1"), "t0", "dex-int");
    expectSprite(t0AvatarSrc({ cha: 5, dex: 3, str: 2, int: 1 }, "seed-1"), "t0", "cha-dex");
    expectSprite(t0AvatarSrc({ cha: 5, int: 3, dex: 2, str: 1 }, "seed-1"), "t0", "cha-int");
    expectSprite(t0AvatarSrc({ cha: 5, str: 3, dex: 2, int: 1 }, "seed-1"), "t0", "cha-str");
  });

  it("returns undefined when stats are missing", () => {
    expect(t0AvatarSrc(null, "seed-1")).toBeUndefined();
    expect(t0AvatarSrc(undefined, "seed-1")).toBeUndefined();
  });

  it("has a delivered file for every mapped sprite", () => {
    for (const key of Object.keys(T0_AVATAR_SRC)) {
      expect(existsSync(shippedPath("t0", key))).toBe(true);
    }
  });

  it("delivers every sprite at 512x512", () => {
    for (const key of Object.keys(T0_AVATAR_SRC)) {
      const file = readFileSync(shippedPath("t0", key));
      expect(file.readUInt32BE(16)).toBe(512);
      expect(file.readUInt32BE(20)).toBe(512);
    }
  });
});

describe("avatarSpriteSrc", () => {
  const coveredStats = { str: 5, dex: 3, int: 2, cha: 2 };

  it("returns the T1, T2 and T3 sprites for the fighter path", () => {
    expectSprite(avatarSpriteSrc(coveredStats, "seed-1", 1), "t1", "str-dex");
    expectSprite(avatarSpriteSrc(coveredStats, "seed-1", 2), "t2", "str-dex");
    expectSprite(avatarSpriteSrc(coveredStats, "seed-1", 3), "t3", "str-dex");
  });

  it("returns undefined for an uncovered tier or path", () => {
    expect(avatarSpriteSrc(coveredStats, "seed-1", 4)).toBeUndefined();
    expect(avatarSpriteSrc({ cha: 5, int: 3, dex: 2, str: 1 }, "seed-1", 2)).toBeUndefined();
    expect(avatarSpriteSrc(null, "seed-1", 2)).toBeUndefined();
  });

  it("delivers every tier sprite at 512x512", () => {
    const sourceMaps = [
      ["t1", t1AvatarSources],
      ["t2", t2AvatarSources],
      ["t3", t3AvatarSources],
    ] as const;

    for (const [tier, sourceMap] of sourceMaps) {
      for (const key of Object.keys(sourceMap)) {
        const file = readFileSync(shippedPath(tier, key));
        expect(file.readUInt32BE(16)).toBe(512);
        expect(file.readUInt32BE(20)).toBe(512);
      }
    }
  });
});
