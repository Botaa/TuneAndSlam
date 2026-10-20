import { midiToNote } from "./music";

export type Chord = {
  slug: string;
  name: string;
  symbol: string;
  quality: "Major" | "Minor";
  pitchClasses: number[];
  notes: string[];
  frets: (number | null)[];
  fingers: (number | null)[];
  barre?: { fret: number; from: number; to: number; finger: number };
};
export const STANDARD_MIDI = [40, 45, 50, 55, 59, 64];
export const CHORDS: Chord[] = [
  { slug: "c-major", name: "C major", symbol: "C", quality: "Major", pitchClasses: [0, 4, 7], notes: ["C", "E", "G"], frets: [null, 3, 2, 0, 1, 0], fingers: [null, 3, 2, null, 1, null] },
  { slug: "d-major", name: "D major", symbol: "D", quality: "Major", pitchClasses: [2, 6, 9], notes: ["D", "F#", "A"], frets: [null, null, 0, 2, 3, 2], fingers: [null, null, null, 1, 3, 2] },
  { slug: "e-major", name: "E major", symbol: "E", quality: "Major", pitchClasses: [4, 8, 11], notes: ["E", "G#", "B"], frets: [0, 2, 2, 1, 0, 0], fingers: [null, 2, 3, 1, null, null] },
  { slug: "f-major", name: "F major", symbol: "F", quality: "Major", pitchClasses: [5, 9, 0], notes: ["F", "A", "C"], frets: [1, 3, 3, 2, 1, 1], fingers: [1, 3, 4, 2, 1, 1], barre: { fret: 1, from: 0, to: 5, finger: 1 } },
  { slug: "g-major", name: "G major", symbol: "G", quality: "Major", pitchClasses: [7, 11, 2], notes: ["G", "B", "D"], frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, null, null, null, 3] },
  { slug: "a-major", name: "A major", symbol: "A", quality: "Major", pitchClasses: [9, 1, 4], notes: ["A", "C#", "E"], frets: [null, 0, 2, 2, 2, 0], fingers: [null, null, 1, 2, 3, null] },
  { slug: "a-minor", name: "A minor", symbol: "Am", quality: "Minor", pitchClasses: [9, 0, 4], notes: ["A", "C", "E"], frets: [null, 0, 2, 2, 1, 0], fingers: [null, null, 2, 3, 1, null] },
  { slug: "d-minor", name: "D minor", symbol: "Dm", quality: "Minor", pitchClasses: [2, 5, 9], notes: ["D", "F", "A"], frets: [null, null, 0, 2, 3, 1], fingers: [null, null, null, 2, 3, 1] },
  { slug: "e-minor", name: "E minor", symbol: "Em", quality: "Minor", pitchClasses: [4, 7, 11], notes: ["E", "G", "B"], frets: [0, 2, 2, 0, 0, 0], fingers: [null, 2, 3, null, null, null] },
];

export function chordMidi(chord: Chord): number[] {
  return chord.frets.flatMap((fret, index) => fret === null ? [] : [STANDARD_MIDI[index] + fret]);
}
export function stringNote(chord: Chord, index: number): string {
  const fret = chord.frets[index];
  return fret === null ? "Muted" : midiToNote(STANDARD_MIDI[index] + fret);
}
