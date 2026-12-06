import { useCallback, useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { playDigivolveSound } from "@/lib/digivolveSound";

const PREVIEW_DURATION_MS = 5200;

const RING_LAYERS = [
  { inset: 0, duration: 4.4, direction: "normal" as const, opacity: 0.55, color: "#5eead4" },
  { inset: "10%", duration: 3.2, direction: "reverse" as const, opacity: 0.7, color: "#c084fc" },
  { inset: "22%", duration: 2.4, direction: "normal" as const, opacity: 0.9, color: "#fbbf24" },
];

const PARTICLES = Array.from({ length: 24 }, (_, index) => ({
  angle: (index / 24) * 360,
  delay: (index % 6) * 0.16,
  size: 3 + (index % 4) * 2,
  color: index % 3 === 0 ? "#fbbf24" : index % 3 === 1 ? "#5eead4" : "#a78bfa",
}));

const DATA_STREAMS = Array.from({ length: 20 }, (_, index) => ({
  left: (index * 47 + 5) % 100,
  delay: (index % 10) * 0.18,
  duration: 0.9 + (index % 5) * 0.35,
  height: 60 + (index % 4) * 40,
  color: index % 2 === 0 ? "#5eead4" : "#a78bfa",
}));

function DigivolveOverlay({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    playDigivolveSound();
    const timer = window.setTimeout(onDone, PREVIEW_DURATION_MS);
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDone();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleKey);
    };
  }, [onDone]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Digivolve animation preview"
      onClick={onDone}
      className="digivolve-overlay fixed inset-0 z-[110] flex cursor-pointer flex-col items-center justify-center overflow-hidden text-center"
    >
      <div aria-hidden="true" className="digivolve-scanline pointer-events-none absolute inset-0" />

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {DATA_STREAMS.map((stream, index) => (
          <span
            key={index}
            className="digivolve-data-stream"
            style={
              {
                left: `${stream.left}%`,
                height: stream.height,
                animationDelay: `${stream.delay}s`,
                animationDuration: `${stream.duration}s`,
                background: `linear-gradient(to bottom, transparent, ${stream.color}, transparent)`,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <p className="relative z-10 mb-4 font-display text-xs font-semibold uppercase tracking-[0.65em] text-teal-200/80 sm:text-sm">
        Digivolve
      </p>

      <div className="relative z-10 grid h-[min(78vw,22rem)] w-[min(78vw,22rem)] place-items-center">
        <span aria-hidden="true" className="digivolve-aura absolute inset-[18%] rounded-full" />

        {RING_LAYERS.map((ring, index) => (
          <span
            key={index}
            aria-hidden="true"
            className="digivolve-ring absolute"
            style={
              {
                inset: ring.inset,
                opacity: ring.opacity,
                borderColor: ring.color,
                boxShadow: `0 0 40px -14px ${ring.color}, inset 0 0 40px -18px ${ring.color}`,
                animationDuration: `${ring.duration}s`,
                animationDirection: ring.direction,
              } as CSSProperties
            }
          />
        ))}

        {PARTICLES.map((particle, index) => (
          <span
            key={index}
            aria-hidden="true"
            className="digivolve-particle"
            style={
              {
                width: particle.size,
                height: particle.size,
                backgroundColor: particle.color,
                boxShadow: `0 0 12px ${particle.color}`,
                "--angle": `${particle.angle}deg`,
                animationDelay: `${particle.delay}s`,
              } as CSSProperties
            }
          />
        ))}

        <span aria-hidden="true" className="digivolve-core absolute inset-[30%] rounded-full" />

        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          className="digivolve-egg absolute h-24 w-24 text-teal-100"
        >
          <ellipse
            cx="50"
            cy="52"
            rx="26"
            ry="34"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeDasharray="7 6"
          />
          <path
            d="M40 40c6-5 14-6 21-2M37 58c5 9 15 14 25 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.7"
          />
        </svg>

        <span aria-hidden="true" className="digivolve-reveal absolute grid place-items-center">
          <span className="digivolve-reveal-glow absolute inset-[-40%] rounded-full" />
          <Flame className="relative h-28 w-28 text-amber-200 drop-shadow-[0_0_28px_rgba(251,191,36,0.9)]" />
        </span>

        <span aria-hidden="true" className="digivolve-flash pointer-events-none absolute inset-0 rounded-full" />
      </div>

      <div className="relative z-10 mt-8 h-16">
        <div className="digivolve-copy-intro absolute inset-x-0">
          <p className="text-sm font-medium uppercase tracking-[0.35em] text-teal-100/80">
            Data loading
          </p>
          <p className="mt-2 text-xs text-teal-100/50">Synchronizing evolution sequence...</p>
        </div>
        <div className="digivolve-copy-outro absolute inset-x-0">
          <p className="font-display text-2xl font-semibold uppercase tracking-[0.2em] text-amber-200 sm:text-3xl">
            Evolution complete
          </p>
          <p className="mt-2 text-sm font-medium uppercase tracking-[0.35em] text-amber-100/70">
            Champion level
          </p>
        </div>
      </div>

      <span
        aria-hidden="true"
        className="digivolve-progress absolute inset-x-0 bottom-0 h-1 origin-left bg-gradient-to-r from-teal-300 via-amber-300 to-fuchsia-400"
        style={{ animationDuration: `${PREVIEW_DURATION_MS}ms` }}
      />

      <p className="absolute bottom-6 z-10 text-[11px] uppercase tracking-[0.3em] text-white/40">
        Click anywhere to skip
      </p>
    </div>
  );
}

export function DigivolvePreview() {
  const [active, setActive] = useState(false);
  const close = useCallback(() => setActive(false), []);

  if (!import.meta.env.DEV) return null;

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setActive(true)}
        className="border-fuchsia-400/40 bg-background/80 text-fuchsia-700 backdrop-blur dark:border-fuchsia-300/20 dark:text-fuchsia-200"
      >
        <Flame className="h-4 w-4" />
        Digivolve
      </Button>
      {active && <DigivolveOverlay onDone={close} />}
    </>
  );
}
