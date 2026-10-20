import { describe, expect, it } from "vitest";
import { centsOff, frequencyToMidi, midiToFrequency, midiToNote, nearestString, noteToMidi } from "./music";
import { PRESETS, validateTuning } from "./tunings";

describe("music math and tuning targets", () => {
  it("uses concert pitch and preserves octave boundaries", () => {
    expect(midiToFrequency(69)).toBe(440);
    expect(frequencyToMidi(440)).toBe(69);
    expect(noteToMidi("E2")).toBe(40);
    expect(midiToFrequency(40)).toBeCloseTo(82.4069, 3);
    expect(noteToMidi("B#3")).toBe(noteToMidi("C4"));
    expect(noteToMidi("Cb4")).toBe(noteToMidi("B3"));
    expect(midiToNote(60)).toBe("C4");
  });
  it("accepts enharmonic names, including Unicode accidentals", () => {
    expect(noteToMidi("Eb2")).toBe(noteToMidi("D#2"));
    expect(noteToMidi("B♭3")).toBe(noteToMidi("A♯3"));
    expect(() => noteToMidi("H2")).toThrow();
    expect(() => noteToMidi("E")).toThrow();
  });
  it("calculates signed cents", () => {
    expect(centsOff(440 * 2 ** (12 / 1200), 440)).toBeCloseTo(12);
    expect(centsOff(440 * 2 ** (-20 / 1200), 440)).toBeCloseTo(-20);
  });
  it("ships the six exact roadmap tunings in physical string order", () => {
    expect(PRESETS.map((t) => t.notes.join(" "))).toEqual([
      "E2 A2 D3 G3 B3 E4", "D2 A2 D3 G3 B3 E4", "Eb2 Ab2 Db3 Gb3 Bb3 Eb4",
      "D2 G2 C3 F3 A3 D4", "C2 G2 C3 F3 A3 D4", "D2 G2 D3 G3 B3 D4",
    ]);
    for (const tuning of PRESETS) {
      expect(validateTuning(tuning.name, tuning.notes)).toBeNull();
      tuning.notes.forEach((note, index) => {
        const slightlySharp = midiToFrequency(noteToMidi(note)) * 2 ** (8 / 1200);
        expect(nearestString(slightlySharp, tuning.notes)).toBe(index);
      });
    }
  });
  it("validates custom notes without sorting or rejecting reentrant tunings", () => {
    expect(validateTuning("Reentrant", ["E4", "A2", "D3", "G3", "B3", "E4"])).toBeNull();
    expect(validateTuning("", PRESETS[0].notes)).toBeTruthy();
    expect(validateTuning("x".repeat(41), PRESETS[0].notes)).toBeTruthy();
    expect(validateTuning("Missing string", ["E2"])).toBeTruthy();
    expect(validateTuning("Invalid", ["E0", ...PRESETS[0].notes.slice(1)])).toContain("String 6");
    expect(validateTuning("Invalid", ["H2", ...PRESETS[0].notes.slice(1)])).toContain("String 6");
  });
});
