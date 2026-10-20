const SHARPS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const OFFSETS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function noteToMidi(note: string): number {
  const match = /^([A-Ga-g])([#b♯♭]?)(-?\d)$/.exec(note.trim());
  if (!match) throw new Error("Use a note and octave, such as E2, F#3 or Bb2.");
  const accidental = ["#", "♯"].includes(match[2]) ? 1 : ["b", "♭"].includes(match[2]) ? -1 : 0;
  return (Number(match[3]) + 1) * 12 + OFFSETS[match[1].toUpperCase()] + accidental;
}

export function midiToNote(midi: number): string {
  const rounded = Math.round(midi);
  return `${SHARPS[((rounded % 12) + 12) % 12]}${Math.floor(rounded / 12) - 1}`;
}

export function midiToFrequency(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

export function frequencyToMidi(frequency: number): number {
  return 69 + 12 * Math.log2(frequency / 440);
}

export function centsOff(frequency: number, target: number): number {
  return 1200 * Math.log2(frequency / target);
}

export function nearestString(frequency: number, notes: readonly string[]): number {
  const midi = frequencyToMidi(frequency);
  return notes.reduce((best, note, index) =>
    Math.abs(noteToMidi(note) - midi) < Math.abs(noteToMidi(notes[best]) - midi) ? index : best, 0);
}
