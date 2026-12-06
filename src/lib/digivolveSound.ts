import { getAudioContext } from "@/lib/webAudio";

const RISING_NOTES = [
  { frequency: 329.63, offset: 0, duration: 0.2 },
  { frequency: 440, offset: 0.16, duration: 0.2 },
  { frequency: 554.37, offset: 0.32, duration: 0.2 },
  { frequency: 659.25, offset: 0.48, duration: 0.2 },
  { frequency: 880, offset: 0.64, duration: 0.24 },
  { frequency: 1108.73, offset: 0.82, duration: 0.3 },
];

const FINAL_CHORD = [523.25, 659.25, 783.99, 1046.5];

export function playDigivolveSound(): void {
  try {
    const context = getAudioContext();
    if (!context) return;

    if (context.state === "suspended") {
      void context.resume().catch(() => {
        // Playback may be blocked without a user gesture; stay silent.
      });
    }

    const start = context.currentTime + 0.02;

    const createNote = (frequency: number, offset: number, duration: number, volume: number) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const noteStart = start + offset;
      const noteEnd = noteStart + duration;

      oscillator.type = "triangle";
      oscillator.frequency.value = frequency;

      gain.gain.setValueAtTime(0.0001, noteStart);
      gain.gain.exponentialRampToValueAtTime(volume, noteStart + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteEnd);

      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(noteStart);
      oscillator.stop(noteEnd + 0.05);
    };

    for (const note of RISING_NOTES) {
      createNote(note.frequency, note.offset, note.duration, 0.045);
    }

    for (const frequency of FINAL_CHORD) {
      createNote(frequency, 2.1, 1.1, 0.035);
    }

    const sweep = context.createOscillator();
    const sweepGain = context.createGain();
    sweep.type = "sawtooth";
    sweep.frequency.setValueAtTime(110, start);
    sweep.frequency.exponentialRampToValueAtTime(880, start + 2.2);
    sweepGain.gain.setValueAtTime(0.0001, start);
    sweepGain.gain.exponentialRampToValueAtTime(0.025, start + 1.4);
    sweepGain.gain.exponentialRampToValueAtTime(0.0001, start + 2.3);
    sweep.connect(sweepGain);
    sweepGain.connect(context.destination);
    sweep.start(start);
    sweep.stop(start + 2.35);
  } catch {
    // Audio is decorative; never fail the preview because of it.
  }
}
