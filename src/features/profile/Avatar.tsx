import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { STAT_META, STAGE_ORDER, highestStat } from "@/lib/scoring";
import { stageName } from "@/i18n/catalog";
import type { StatCode, StatTotals } from "@/types/db";
import { cn } from "@/lib/utils";
import { avatarSpriteSrc } from "@/features/profile/avatarPath";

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

const LEGACY_STAGE_ALIAS: Record<string, string> = {
  apprentice: "novice",
  veteran: "adept",
};

export function avatarStageValue(stage: string | null | undefined): number {
  const normalized = LEGACY_STAGE_ALIAS[stage ?? ""] ?? stage;
  const index = STAGE_ORDER.findIndex((value) => value === normalized);
  return index < 0 ? 0 : index;
}

export interface AvatarProps {
  seed: string | null | undefined;
  stage: string | null | undefined;
  focus?: StatCode | null;
  stats?: Partial<StatTotals> | null;
  className?: string;
  label?: string;
}

export function Avatar({ seed, stage, focus, stats, className, label }: AvatarProps) {
  const { t } = useTranslation();
  const gradientId = useId().replace(/:/g, "");
  const stageValue = avatarStageValue(stage);
  const resolvedFocus = focus ?? highestStat(stats);
  const meta = STAT_META[resolvedFocus];
  const seedValue = seed || "wanderer";

  const art = useMemo(() => {
    const random = mulberry32(hashString(`${seedValue}|${stageValue}|${resolvedFocus}`));
    const wobble = (amount: number) => (random() * 2 - 1) * amount;
    const scale = 0.86 + stageValue * 0.035;
    const bulk = resolvedFocus === "str" ? 1 + stageValue * 0.06 : 0.94 + stageValue * 0.02;
    const bodyWidth = 46 * bulk + wobble(3);
    const bodyHeight = 62 + stageValue * 4;
    const headRadius = 18 + (resolvedFocus === "int" ? 1.4 : 0) + wobble(1);
    const shoulderShift = wobble(2.4);
    return {
      scale,
      bulk,
      bodyWidth,
      bodyHeight,
      headRadius,
      shoulderShift,
      auraCount: stageValue === 0 ? 1 : 3,
    };
  }, [seedValue, stageValue, resolvedFocus]);

  const { scale, bulk, bodyWidth, bodyHeight, headRadius, shoulderShift, auraCount } = art;
  const bodyTop = 112 - bodyHeight * 0.04;
  const headY = 92 - stageValue * 0.4;
  const spriteSrc = avatarSpriteSrc(stats, seedValue, stageValue);

  if (spriteSrc) {
    return (
      <img
        src={spriteSrc}
        alt={label ?? t("avatar.spriteLabel", { stage: stageName(stage), tier: `T${stageValue}` })}
        width={1024}
        height={1024}
        draggable={false}
        loading="lazy"
        decoding="async"
        className={cn("h-full w-full object-contain", className)}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 200 250"
      role="img"
      aria-label={label ?? t("avatar.label", { stage: stageName(stage) })}
      className={cn("h-full w-full", className)}
    >
      <defs>
        <radialGradient id={`aura-${gradientId}`} cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor={meta.color} stopOpacity="0.46" />
          <stop offset="100%" stopColor={meta.color} stopOpacity="0" />
        </radialGradient>
      </defs>

      {Array.from({ length: auraCount }).map((_, index) => (
        <circle
          key={`aura-${index}`}
          cx="100"
          cy="126"
          r={68 + index * 13}
          fill="none"
          stroke={meta.color}
          strokeWidth="1"
          opacity={0.2 - index * 0.05}
        />
      ))}
      <circle cx="100" cy="128" r="86" fill={`url(#aura-${gradientId})`} opacity="0.6" />
      <ellipse cx="100" cy="226" rx={46 + stageValue * 2} ry="7" fill="#000" opacity="0.35" />

      <g transform={`translate(100 222) scale(${scale}) translate(-100 -222)`}>
        {stageValue >= 1 && (
          <path
            d={`M${100 - bodyWidth * 0.72} 150 L${100 - bodyWidth * 1.03} 214 L${
              100 - bodyWidth * 0.36
            } 214 L100 170 L${100 + bodyWidth * 0.36} 214 L${100 + bodyWidth * 1.03} 214 L${
              100 + bodyWidth * 0.72
            } 150 Z`}
            fill="#141c38"
            stroke={meta.color}
            strokeOpacity="0.55"
            strokeWidth="1"
          />
        )}

        <rect
          x={100 - bodyWidth * 0.34}
          y="176"
          width={bodyWidth * 0.24}
          height="34"
          rx="7"
          fill="#141c38"
          stroke="#2a3560"
          strokeWidth="1"
        />
        <rect
          x={100 + bodyWidth * 0.1}
          y="176"
          width={bodyWidth * 0.24}
          height="34"
          rx="7"
          fill="#141c38"
          stroke="#2a3560"
          strokeWidth="1"
        />

        <rect
          x={100 - bodyWidth / 2 + shoulderShift}
          y={bodyTop}
          width={bodyWidth}
          height={bodyHeight}
          rx={bodyWidth * 0.32}
          fill="#182144"
          stroke={meta.color}
          strokeWidth="1.6"
          strokeOpacity="0.8"
        />
        <path
          d={`M${100 - bodyWidth * 0.26} 124 H${100 + bodyWidth * 0.26} L${
            100 + bodyWidth * 0.16
          } 152 H${100 - bodyWidth * 0.16} Z`}
          fill={meta.color}
          opacity="0.17"
        />
        <circle cx="100" cy="126" r={3 + stageValue * 0.5} fill={meta.color} opacity="0.9" />

        {(() => {
          const armWidth = 10 + bulk * 2;
          return (
            <>
              <rect
                x={100 - bodyWidth / 2 - armWidth * 0.72}
                y="120"
                width={armWidth}
                height={48 + stageValue * 2}
                rx={armWidth / 2}
                fill="#182144"
                stroke={meta.color}
                strokeWidth="1.2"
                strokeOpacity="0.5"
                transform={`rotate(8 ${100 - bodyWidth / 2} 124)`}
              />
              <rect
                x={100 + bodyWidth / 2 - armWidth * 0.28}
                y="120"
                width={armWidth}
                height={48 + stageValue * 2}
                rx={armWidth / 2}
                fill="#182144"
                stroke={meta.color}
                strokeWidth="1.2"
                strokeOpacity="0.5"
                transform={`rotate(-8 ${100 + bodyWidth / 2} 124)`}
              />
            </>
          );
        })()}

        {resolvedFocus === "str" && stageValue >= 1 && (
          <>
            <path
              d={`M${100 - bodyWidth / 2 - 4} 118 q 14 -10 26 2 l -6 12 q -10 -6 -18 0 z`}
              fill={meta.color}
              opacity="0.78"
            />
            <path
              d={`M${100 + bodyWidth / 2 + 4} 118 q -14 -10 -26 2 l 6 12 q 10 -6 18 0 z`}
              fill={meta.color}
              opacity="0.78"
            />
          </>
        )}

        <circle
          cx="100"
          cy={headY}
          r={headRadius}
          fill="#1b2548"
          stroke={meta.color}
          strokeWidth="1.6"
          strokeOpacity="0.85"
        />
        <path
          d={`M${100 - headRadius} 88 q ${headRadius} -${headRadius + 5} ${headRadius * 2} 0`}
          fill={meta.color}
          opacity="0.3"
        />
        <circle cx={100 - 7} cy={headY} r="2" fill="#dff6ff" />
        <circle cx={100 + 7} cy={headY} r="2" fill="#dff6ff" />

        {resolvedFocus === "dex" && (
          <path
            d={`M${100 - headRadius - 2} 108 q -18 10 -26 26 q 16 2 24 -10 z`}
            fill={meta.color}
            opacity="0.72"
          />
        )}
        {resolvedFocus === "int" && (
          <g transform={`translate(${100 + bodyWidth / 2 + 16} 136) rotate(-12)`}>
            <rect x="-9" y="-11" width="18" height="22" rx="2" fill="#1b2548" stroke={meta.color} strokeWidth="1.4" />
            <line x1="0" y1="-11" x2="0" y2="11" stroke={meta.color} strokeWidth="1" />
          </g>
        )}
        {resolvedFocus === "cha" && (
          <>
            <ellipse
              cx="100"
              cy={66 - stageValue * 0.4}
              rx={headRadius + 6}
              ry="4"
              fill="none"
              stroke={meta.color}
              strokeWidth="2.2"
              opacity="0.9"
            />
            <circle cx={100 - headRadius - 14} cy="72" r="2" fill={meta.color} />
            <circle cx={100 + headRadius + 12} cy="80" r="1.6" fill={meta.color} />
          </>
        )}
        {stageValue >= 2 && (
          <>
            <path d="M84 74 l5 -10 l5 10 l6 -8 l2 12 z" fill={meta.color} opacity="0.95" />
            <circle cx={100 - bodyWidth / 2 - 10} cy="140" r="2" fill={meta.color} opacity="0.85" />
            <circle cx={100 + bodyWidth / 2 + 12} cy="156" r="2.4" fill={meta.color} opacity="0.85" />
            <circle
              cx="100"
              cy="128"
              r="96"
              fill="none"
              stroke={meta.color}
              strokeWidth="1.2"
              strokeDasharray="4 10"
              opacity="0.45"
            />
          </>
        )}
      </g>
    </svg>
  );
}
