import { STAT_KEYS } from "@/lib/scoring";
import type { StatCode, StatTotals } from "@/types/db";
import { t0AvatarSources } from "@/features/profile/t0-avatars";
import { t1AvatarSources } from "@/features/profile/t1-avatars";
import { t2AvatarSources } from "@/features/profile/t2-avatars";
import { t3AvatarSources } from "@/features/profile/t3-avatars";

type AvatarSourceMap = Readonly<Record<string, string>>;

export type CoveredAvatarPath = keyof typeof t0AvatarSources;

export const T0_AVATAR_SRC = t0AvatarSources;

const TIER_AVATAR_SRC: readonly AvatarSourceMap[] = [
  t0AvatarSources,
  t1AvatarSources,
  t2AvatarSources,
  t3AvatarSources,
];

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number) {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededStatOrder(seed: string): StatCode[] {
  const random = mulberry32(hashString(seed || "wanderer"));
  const order = [...STAT_KEYS];
  for (let index = order.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [order[index], order[swapIndex]] = [order[swapIndex], order[index]];
  }
  return order;
}

function spriteForPath(map: AvatarSourceMap | undefined, path: string): string | undefined {
  if (!map || !Object.prototype.hasOwnProperty.call(map, path)) return undefined;
  return map[path];
}

export function avatarPath(
  stats: Partial<StatTotals> | null | undefined,
  seed: string | null | undefined,
): string {
  const tieOrder = seededStatOrder(seed || "wanderer");
  const rank = new Map(tieOrder.map((stat, index) => [stat, index]));
  return tieOrder
    .slice()
    .sort((left, right) => {
      const difference = Number(stats?.[right] ?? 0) - Number(stats?.[left] ?? 0);
      if (difference !== 0) return difference;
      return (rank.get(left) ?? 0) - (rank.get(right) ?? 0);
    })
    .slice(0, 2)
    .join("-");
}

export function t0AvatarSrc(
  stats: Partial<StatTotals> | null | undefined,
  seed: string | null | undefined,
): string | undefined {
  return avatarSpriteSrc(stats, seed, 0);
}

export function avatarSpriteSrc(
  stats: Partial<StatTotals> | null | undefined,
  seed: string | null | undefined,
  stageValue: number,
): string | undefined {
  if (!stats) return undefined;
  const map = TIER_AVATAR_SRC[stageValue];
  if (!map) return undefined;
  return spriteForPath(map, avatarPath(stats, seed));
}
