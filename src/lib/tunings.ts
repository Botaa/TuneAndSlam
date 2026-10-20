import { noteToMidi } from "./music";

export type Tuning = { id: string; name: string; notes: string[] };

// Physical string order: sixth (thickest) to first (thinnest), including custom tunings.
export const PRESETS: Tuning[] = [
  { id: "standard", name: "Standard", notes: ["E2", "A2", "D3", "G3", "B3", "E4"] },
  { id: "drop-d", name: "Drop D", notes: ["D2", "A2", "D3", "G3", "B3", "E4"] },
  { id: "half-step-down", name: "Half Step Down", notes: ["Eb2", "Ab2", "Db3", "Gb3", "Bb3", "Eb4"] },
  { id: "d-standard", name: "D Standard", notes: ["D2", "G2", "C3", "F3", "A3", "D4"] },
  { id: "drop-c", name: "Drop C", notes: ["C2", "G2", "C3", "F3", "A3", "D4"] },
  { id: "open-g", name: "Open G", notes: ["D2", "G2", "D3", "G3", "B3", "D4"] },
];

export function validateTuning(name: string, notes: string[]): string | null {
  if (!name.trim() || name.trim().length > 40) return "Enter a name between 1 and 40 characters.";
  if (notes.length !== 6) return "Enter exactly six notes, from string 6 to string 1.";
  for (let i = 0; i < notes.length; i++) {
    try {
      const midi = noteToMidi(notes[i]);
      if (midi < 28 || midi > 88) return `String ${6 - i}: choose a note from E1 to E6.`;
    } catch {
      return `String ${6 - i}: use a note and octave, such as E2, F#3 or Bb2.`;
    }
  }
  return null;
}

export function normalizeNote(note: string): string {
  return note.trim().replace(/^[a-g]/, (letter) => letter.toUpperCase()).replace("♯", "#").replace("♭", "b");
}
