import { describe, expect, it } from "vitest";
import { centsOff, midiToFrequency, noteToMidi } from "../lib/music";
import { PRESETS } from "../lib/tunings";
import { detectPitch, PitchSmoother, signalRms } from "./pitch";

describe("local pitch detection", () => {
  for (const sampleRate of [44100, 48000]) {
    it(`detects all preset notes at ${sampleRate} Hz with harmonics and DC offset`, () => {
      const notes = new Set(PRESETS.flatMap((preset) => preset.notes));
      for (const note of notes) {
        const frequency = midiToFrequency(noteToMidi(note));
        const samples = Float32Array.from({ length: 4096 }, (_, i) => {
          const phase = 2 * Math.PI * frequency * i / sampleRate;
          return 0.3 * Math.sin(phase) + 0.15 * Math.sin(2 * phase) + 0.08 * Math.sin(3 * phase) + 0.03;
        });
        const detected = detectPitch(samples, sampleRate);
        expect(detected, note).not.toBeNull();
        expect(Math.abs(centsOff(detected!, frequency)), note).toBeLessThan(3);
      }
    });
  }
  it("ignores silence, DC and deterministic broadband noise", () => {
    expect(detectPitch(new Float32Array(4096), 48000)).toBeNull();
    expect(detectPitch(new Float32Array(4096).fill(0.1), 48000)).toBeNull();
    let seed = 47;
    const noise = Float32Array.from({ length: 4096 }, () => {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return seed / 2 ** 32 - 0.5;
    });
    expect(detectPitch(noise, 48000)).toBeNull();
    const quietNoise = noise.map((value) => value * 0.002);
    expect(signalRms(quietNoise)).toBeGreaterThan(0.0002);
    expect(detectPitch(quietNoise, 48000)).toBeNull();
  });
  it("detects quiet decaying guitar-like signals below the old amplitude gate", () => {
    for (const sampleRate of [44100, 48000]) {
      for (const note of ["C2", "E2", "A2", "D3", "G3", "B3", "E4"]) {
        const hz = midiToFrequency(noteToMidi(note));
        const samples = Float32Array.from({ length: 4096 }, (_, i) => {
          const phase = 2 * Math.PI * hz * i / sampleRate;
          return 0.003 * Math.exp(-i / sampleRate * 2) *
            (Math.sin(phase) + 0.4 * Math.sin(phase * 2) + 0.2 * Math.sin(phase * 3));
        });
        expect(signalRms(samples)).toBeLessThan(0.008);
        const detected = detectPitch(samples, sampleRate);
        expect(detected, note).not.toBeNull();
        expect(Math.abs(centsOff(detected!, hz)), note).toBeLessThan(3);
      }
    }
  });
  it("measures AC input level and still rejects very quiet input", () => {
    expect(signalRms(new Float32Array(4096).fill(0.3))).toBeCloseTo(0);
    expect(signalRms(new Float32Array())).toBe(0);
    const samples = Float32Array.from({ length: 4096 }, (_, i) => 0.000001 * Math.sin(2 * Math.PI * 110 * i / 48000));
    expect(detectPitch(samples, 48000)).toBeNull();
  });
  it("detects faint decaying notes with low background noise below the previous 0.001 gate", () => {
    for (const sampleRate of [44100, 48000]) {
      for (const note of new Set(PRESETS.flatMap((preset) => preset.notes))) {
        let seed = 47;
        const hz = midiToFrequency(noteToMidi(note));
        const samples = Float32Array.from({ length: 4096 }, (_, i) => {
          seed = (1664525 * seed + 1013904223) >>> 0;
          const phase = 2 * Math.PI * hz * i / sampleRate;
          return 0.00045 * Math.exp(-i / sampleRate * 2) *
            (Math.sin(phase) + 0.4 * Math.sin(2 * phase) + 0.2 * Math.sin(3 * phase)) +
            0.0001 * (seed / 2 ** 32 - 0.5);
        });
        expect(signalRms(samples)).toBeLessThan(0.001);
        expect(signalRms(samples)).toBeGreaterThan(0.0002);
        const detected = detectPitch(samples, sampleRate);
        expect(detected, note).not.toBeNull();
        // A noisy single frame must remain within the tuner's ±5-cent tolerance.
        expect(Math.abs(centsOff(detected!, hz)), note).toBeLessThan(5);
      }
    }
  });
  it("waits for stable readings and discards old notes on silence or a string change", () => {
    const smoother = new PitchSmoother();
    expect(smoother.push(110)).toBeNull();
    expect(smoother.push(110.2)).toBeCloseTo(110.1);
    expect(smoother.push(109.9)).toBe(110);
    expect(smoother.push(220)).toBeNull();
    expect(smoother.push(null)).toBeNull();
    expect(smoother.push(110)).toBeNull();
  });
  it("bridges a single rejected frame but clears stale pitches after sustained silence", () => {
    const smoother = new PitchSmoother();
    expect(smoother.push(110)).toBeNull();
    expect(smoother.push(null)).toBeNull();
    expect(smoother.push(110.2)).toBeCloseTo(110.1);
    expect(smoother.push(null)).toBeNull();
    expect(smoother.push(null)).toBeNull();
    expect(smoother.push(110)).toBeNull();
    expect(smoother.push(220)).toBeNull();
    expect(smoother.push(220.2)).toBeCloseTo(220.1);
  });
  it("finds decaying guitar fundamentals under stronger high-frequency noise", () => {
    for (const sampleRate of [44100, 48000, 96000]) {
      for (const note of ["C2", "E2", "A2", "D3", "G3", "B3", "E4"]) {
        const hz = midiToFrequency(noteToMidi(note));
        let seed = 47;
        const samples = Float32Array.from({ length: sampleRate === 96000 ? 16384 : 8192 }, (_, i) => {
          seed = (1664525 * seed + 1013904223) >>> 0;
          const time = i / sampleRate;
          const phase = 2 * Math.PI * hz * time;
          return 0.001 * Math.exp(-time * 5) * (Math.sin(phase) + 0.7 * Math.sin(phase * 2) + 0.4 * Math.sin(phase * 3)) +
            0.002 * Math.sin(2 * Math.PI * 6500 * time) + 0.0005 * (seed / 2 ** 32 - 0.5);
        });
        const result = detectPitch(samples, sampleRate);
        expect(result, `${note} at ${sampleRate}`).not.toBeNull();
        expect(Math.abs(centsOff(result!, hz)), note).toBeLessThan(5);
      }
    }
  });
  it("rejects isolated hiss and handles supported range endpoints", () => {
    const hiss = Float32Array.from({ length: 8192 }, (_, i) => 0.01 * Math.sin(2 * Math.PI * 6500 * i / 48000));
    expect(detectPitch(hiss, 48000)).toBeNull();
    for (const note of ["E1", "E6"]) {
      const hz = midiToFrequency(noteToMidi(note));
      const signal = Float32Array.from({ length: 8192 }, (_, i) => 0.05 * Math.sin(2 * Math.PI * hz * i / 48000));
      const result = detectPitch(signal, 48000);
      expect(result).not.toBeNull();
      expect(Math.abs(centsOff(result!, hz))).toBeLessThan(5);
    }
    expect(detectPitch(new Float32Array(12), 48000)).toBeNull();
  });
  it("accepts ten-times fainter guitar signals without accepting equally quiet broadband noise", () => {
    for (const sampleRate of [44100, 48000]) {
      for (const note of new Set(PRESETS.flatMap((preset) => preset.notes))) {
        const hz = midiToFrequency(noteToMidi(note));
        let seed = 47;
        const samples = Float32Array.from({ length: 4096 }, (_, i) => {
          seed = (1664525 * seed + 1013904223) >>> 0;
          const phase = 2 * Math.PI * hz * i / sampleRate;
          return 0.000045 * Math.exp(-i / sampleRate * 2) *
            (Math.sin(phase) + 0.4 * Math.sin(2 * phase) + 0.2 * Math.sin(3 * phase)) +
            0.00001 * (seed / 2 ** 32 - 0.5);
        });
        expect(signalRms(samples)).toBeLessThan(0.0002);
        expect(signalRms(samples)).toBeGreaterThan(0.00002);
        const detected = detectPitch(samples, sampleRate);
        expect(detected, note).not.toBeNull();
        expect(Math.abs(centsOff(detected!, hz)), note).toBeLessThan(5);
      }
      let seed = 47;
      const noise = Float32Array.from({ length: 4096 }, () => {
        seed = (1664525 * seed + 1013904223) >>> 0;
        return 0.0002 * (seed / 2 ** 32 - 0.5);
      });
      expect(signalRms(noise)).toBeGreaterThan(0.00002);
      expect(detectPitch(noise, sampleRate)).toBeNull();
    }
  });
});
