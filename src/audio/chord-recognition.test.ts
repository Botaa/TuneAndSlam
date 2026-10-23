import { describe, expect, it } from "vitest";
import { CHORDS, chordMidi } from "../lib/chords";
import { midiToFrequency } from "../lib/music";
import { ChordMatchSmoother, EMPTY_PRACTICE_STATS, chordChroma, recognizeChord, recordPracticeAttempt, recordPracticeSkip } from "./chord-recognition";

function strum(slug: string, sampleRate = 48000) {
  const chord = CHORDS.find(item => item.slug === slug)!;
  const notes = chordMidi(chord);
  return Float32Array.from({ length: 8192 }, (_, i) => notes.reduce((sum, midi, index) => {
    const phase = 2 * Math.PI * midiToFrequency(midi) * i / sampleRate;
    const envelope = Math.exp(-i / sampleRate * (2.2 + index * 0.08));
    return sum + 0.12 / notes.length * envelope * (Math.sin(phase) + 0.22 * Math.sin(phase * 2));
  }, 0));
}

describe("local chord recognition", () => {
  it("recognizes every bundled open chord from a decaying guitar-like strum", () => {
    for (const chord of CHORDS) expect(recognizeChord(strum(chord.slug), 48000)?.slug, chord.name).toBe(chord.slug);
  });
  it("rejects silence, invalid input and broadband noise", () => {
    expect(chordChroma(new Float32Array(8192), 48000)).toBeNull();
    expect(recognizeChord(new Float32Array(100), 48000)).toBeNull();
    let seed = 9;
    const noise = Float32Array.from({ length: 8192 }, () => { seed = (1664525 * seed + 1013904223) >>> 0; return 0.02 * (seed / 2 ** 32 - 0.5); });
    expect(recognizeChord(noise, 48000)).toBeNull();
  });
  it("does not grade single notes or two-note fragments as chords", () => {
    for (const midis of [[40], [48, 52], [55, 59]]) {
      const samples = Float32Array.from({ length: 8192 }, (_, i) => midis.reduce((sum, midi) => sum + 0.08 * Math.sin(2 * Math.PI * midiToFrequency(midi) * i / 48000), 0));
      expect(recognizeChord(samples, 48000), midis.join(",")).toBeNull();
    }
  });
  it("requires three consistent windows and resets after silence", () => {
    const smoother = new ChordMatchSmoother();
    const match = { slug: "g-major", confidence: 0.8, targetEnergy: 0.8 };
    expect(smoother.push(match)).toBeNull();
    expect(smoother.push(match)).toBeNull();
    expect(smoother.push(match)?.slug).toBe("g-major");
    smoother.push(null); smoother.push(null);
    expect(smoother.push(match)).toBeNull();
  });
  it("tracks accuracy, streaks and skips without persistence", () => {
    let stats = recordPracticeAttempt(EMPTY_PRACTICE_STATS, true);
    stats = recordPracticeAttempt(stats, true);
    stats = recordPracticeAttempt(stats, false);
    stats = recordPracticeSkip(stats);
    expect(stats).toEqual({ attempts: 3, correct: 2, currentStreak: 0, bestStreak: 2, skipped: 1 });
  });
});
