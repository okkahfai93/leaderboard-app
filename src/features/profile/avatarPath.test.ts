import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { T0_AVATAR_SRC, avatarPath, t0AvatarSrc } from "@/features/profile/avatarPath";

function publicPath(src: string) {
  return resolve(process.cwd(), "public", src.replace(/^\//, "").split("?")[0]);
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
    expect(t0AvatarSrc({ str: 5, dex: 3, int: 2, cha: 2 }, "seed-1")).toMatch(
      /^\/sprites\/avatars\/t0\/str-dex\.png\?v=[a-f0-9]{8}$/,
    );
    expect(t0AvatarSrc({ dex: 5, str: 3, int: 2, cha: 2 }, "seed-1")).toMatch(
      /^\/sprites\/avatars\/t0\/dex-str\.png\?v=[a-f0-9]{8}$/,
    );
    expect(t0AvatarSrc({ str: 5, int: 3, dex: 2, cha: 2 }, "seed-1")).toMatch(
      /^\/sprites\/avatars\/t0\/str-int\.png\?v=[a-f0-9]{8}$/,
    );
    expect(t0AvatarSrc({ int: 5, str: 3, dex: 2, cha: 2 }, "seed-1")).toMatch(
      /^\/sprites\/avatars\/t0\/int-str\.png\?v=[a-f0-9]{8}$/,
    );
    expect(t0AvatarSrc({ int: 5, dex: 3, str: 2, cha: 2 }, "seed-1")).toMatch(
      /^\/sprites\/avatars\/t0\/int-dex\.png\?v=[a-f0-9]{8}$/,
    );
    expect(t0AvatarSrc({ int: 5, cha: 3, str: 2, dex: 2 }, "seed-1")).toMatch(
      /^\/sprites\/avatars\/t0\/int-cha\.png\?v=[a-f0-9]{8}$/,
    );
    expect(t0AvatarSrc({ str: 5, cha: 3, dex: 2, int: 1 }, "seed-1")).toMatch(
      /^\/sprites\/avatars\/t0\/str-cha\.png\?v=[a-f0-9]{8}$/,
    );
    expect(t0AvatarSrc({ dex: 5, cha: 3, str: 2, int: 1 }, "seed-1")).toMatch(
      /^\/sprites\/avatars\/t0\/dex-cha\.png\?v=[a-f0-9]{8}$/,
    );
    expect(t0AvatarSrc({ dex: 5, int: 3, str: 2, cha: 1 }, "seed-1")).toMatch(
      /^\/sprites\/avatars\/t0\/dex-int\.png\?v=[a-f0-9]{8}$/,
    );
    expect(t0AvatarSrc({ cha: 5, dex: 3, str: 2, int: 1 }, "seed-1")).toMatch(
      /^\/sprites\/avatars\/t0\/cha-dex\.png\?v=[a-f0-9]{8}$/,
    );
    expect(t0AvatarSrc({ cha: 5, int: 3, dex: 2, str: 1 }, "seed-1")).toMatch(
      /^\/sprites\/avatars\/t0\/cha-int\.png\?v=[a-f0-9]{8}$/,
    );
    expect(t0AvatarSrc({ cha: 5, str: 3, dex: 2, int: 1 }, "seed-1")).toMatch(
      /^\/sprites\/avatars\/t0\/cha-str\.png\?v=[a-f0-9]{8}$/,
    );
  });

  it("returns undefined when stats are missing", () => {
    expect(t0AvatarSrc(null, "seed-1")).toBeUndefined();
    expect(t0AvatarSrc(undefined, "seed-1")).toBeUndefined();
  });

  it("has a delivered file for every mapped sprite", () => {
    for (const src of Object.values(T0_AVATAR_SRC)) {
      expect(existsSync(publicPath(src))).toBe(true);
    }
  });

  it("delivers every sprite at 1024x1024", () => {
    for (const src of Object.values(T0_AVATAR_SRC)) {
      const file = readFileSync(publicPath(src));
      expect(file.readUInt32BE(16)).toBe(1024);
      expect(file.readUInt32BE(20)).toBe(1024);
    }
  });
});
