import { getAudioContext } from "@/lib/webAudio";

const RISING_NOTES = [
  { frequency: 392, offset: 0, duration: 0.16 },
  { frequency: 523.25, offset: 0.14, duration: 0.16 },
  { frequency: 659.25, offset: 0.28, duration: 0.16 },
  { frequency: 783.99, offset: 0.42, duration: 0.2 },
  { frequency: 1046.5, offset: 0.6, duration: 0.28 },
];

const FINAL_CHORD = [392, 523.25, 659.25, 783.99];

export function playTierUpSound(): void {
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

      oscillator.type = "sawtooth";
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
      createNote(note.frequency, note.offset, note.duration, 0.03);
    }

    for (const frequency of FINAL_CHORD) {
      createNote(frequency, 2.05, 1.05, 0.028);
    }

    const hum = context.createOscillator();
    const humGain = context.createGain();
    hum.type = "sine";
    hum.frequency.setValueAtTime(98, start);
    hum.frequency.exponentialRampToValueAtTime(196, start + 2);
    humGain.gain.setValueAtTime(0.0001, start);
    humGain.gain.exponentialRampToValueAtTime(0.05, start + 1.2);
    humGain.gain.exponentialRampToValueAtTime(0.0001, start + 2.2);
    hum.connect(humGain);
    humGain.connect(context.destination);
    hum.start(start);
    hum.stop(start + 2.25);
  } catch {
    // Audio is decorative; never fail the preview because of it.
  }
}
