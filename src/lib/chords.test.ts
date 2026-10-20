import { describe, expect, it } from "vitest";
import { CHORDS, chordMidi, stringNote } from "./chords";
import { noteToMidi } from "./music";

describe("chord library musical correctness", () => {
  it("each fingering contains exactly its declared major or minor triad", () => {
    for (const chord of CHORDS) {
      const pitches = [...new Set(chordMidi(chord).map((midi) => midi % 12))].sort((a, b) => a - b);
      expect(pitches, chord.name).toEqual([...chord.pitchClasses].sort((a, b) => a - b));
      expect(chord.notes.map((note) => noteToMidi(`${note}4`) % 12)).toEqual(chord.pitchClasses);
      const root = chord.pitchClasses[0];
      expect(chord.pitchClasses.map((pitch) => (pitch - root + 12) % 12))
        .toEqual([0, chord.quality === "Major" ? 4 : 3, 7]);
    }
  });
  it("has six physical strings, valid finger numbers and barre coverage", () => {
    expect(new Set(CHORDS.map((chord) => chord.slug)).size).toBe(CHORDS.length);
    for (const chord of CHORDS) {
      expect(chord.frets).toHaveLength(6);
      expect(chord.fingers).toHaveLength(6);
      chord.frets.forEach((fret, i) => {
        if (fret === null || fret === 0) expect(chord.fingers[i]).toBeNull();
        else {
          expect(fret).toBeGreaterThanOrEqual(1);
          expect(fret).toBeLessThanOrEqual(4);
          expect(chord.fingers[i]).toBeGreaterThanOrEqual(1);
          expect(chord.fingers[i]).toBeLessThanOrEqual(4);
        }
      });
      if (chord.barre) {
        for (let i = chord.barre.from; i <= chord.barre.to; i++) expect(chord.frets[i]).toBeGreaterThanOrEqual(chord.barre.fret);
      }
    }
  });
  it("excludes muted strings from playback and preserves standard string order", () => {
    const c = CHORDS.find((chord) => chord.slug === "c-major")!;
    expect(chordMidi(c)).toEqual([48, 52, 55, 60, 64]);
    expect(stringNote(c, 0)).toBe("Muted");
    expect(stringNote(c, 1)).toBe("C3");
    const em = CHORDS.find((chord) => chord.slug === "e-minor")!;
    expect(em.frets).toEqual([0, 2, 2, 0, 0, 0]);
    expect(chordMidi(em)).toEqual([40, 47, 52, 55, 59, 64]);
  });
});
