const CHIME = {
  waveform: "sine" as OscillatorType,
  volume: 0.06,
  notes: [
    { frequency: 523.25, offset: 0, duration: 0.26 },
    { frequency: 659.25, offset: 0.12, duration: 0.26 },
    { frequency: 783.99, offset: 0.24, duration: 0.32 },
    { frequency: 1046.5, offset: 0.38, duration: 0.5 },
  ],
};

const SOUND_PREFERENCE_KEY = "community-quest-achievement-sound";

let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (audioContext) return audioContext;

  const AudioContextConstructor =
    window.AudioContext ??
    (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioContextConstructor) return null;

  audioContext = new AudioContextConstructor();
  return audioContext;
}

export function playAchievementChime(): void {
  try {
    const context = getAudioContext();
    if (!context) return;

    if (context.state === "suspended") {
      void context.resume().catch(() => {
        // Playback may be blocked without a user gesture; stay silent.
      });
    }

    const start = context.currentTime;

    for (const note of CHIME.notes) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const noteStart = start + note.offset;
      const noteEnd = noteStart + note.duration;

      oscillator.type = CHIME.waveform;
      oscillator.frequency.value = note.frequency;

      gain.gain.setValueAtTime(0.0001, noteStart);
      gain.gain.exponentialRampToValueAtTime(CHIME.volume, noteStart + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteEnd);

      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(noteStart);
      oscillator.stop(noteEnd + 0.05);
    }
  } catch {
    // Audio is decorative; never fail the celebration because of it.
  }
}

export function readAchievementSoundPreference(): boolean {
  try {
    if (typeof window === "undefined") return true;
    return window.localStorage.getItem(SOUND_PREFERENCE_KEY) !== "0";
  } catch {
    return true;
  }
}

export function writeAchievementSoundPreference(enabled: boolean): void {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(SOUND_PREFERENCE_KEY, enabled ? "1" : "0");
  } catch {
    // Ignore storage failures; the in-memory preference still applies.
  }
}
