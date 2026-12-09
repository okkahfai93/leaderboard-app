import tierUpSfxUrl from "@/assets/sfx/tier-up.mp3";

const VOLUME = 0.7;

let audio: HTMLAudioElement | null = null;

export function playTierUpSound(): void {
  try {
    if (!audio) {
      audio = new Audio(tierUpSfxUrl);
      audio.preload = "auto";
      audio.volume = VOLUME;
    }

    audio.currentTime = 0;
    void audio.play().catch(() => {
      // Playback may be blocked without a user gesture; stay silent.
    });
  } catch {
    // Audio is decorative; never fail the celebration because of it.
  }
}
