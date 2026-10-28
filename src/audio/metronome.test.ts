import { describe, expect, it } from "vitest";
import { BeatScheduler, clampBpm, TapTempo } from "./metronome";

describe("audio-clock beat scheduling", () => {
  it.each([1, 2, 3, 4, 5, 6, 7, 8])("repeats bars of %i quarter notes with unchanged beat timing", (beatsPerBar) => {
    const scheduler = new BeatScheduler(0, beatsPerBar);
    const beats = [];
    for (let tick = 0; tick < 340; tick++) beats.push(...scheduler.schedule(tick * 0.025, 120));
    expect(beats.length).toBeGreaterThanOrEqual(beatsPerBar * 2);
    beats.forEach((beat, ordinal) => {
      expect(beat.index).toBe(ordinal % beatsPerBar);
      expect(beat.ordinal).toBe(ordinal);
      expect(beat.time).toBeCloseTo(0.05 + ordinal * 0.5, 8);
    });
  });
  it("schedules four quarter notes per bar without duplicate beats", () => {
    const scheduler = new BeatScheduler(0);
    const beats = [];
    for (let tick = 0; tick < 100; tick++) beats.push(...scheduler.schedule(tick * 0.025, 120));
    expect(beats.map((beat) => beat.index)).toEqual([0, 1, 2, 3, 0, 1]);
    beats.forEach((beat, i) => expect(beat.time).toBeCloseTo(0.05 + i * 0.5, 8));
  });
  it("does not accumulate timer jitter into beat timing", () => {
    const scheduler = new BeatScheduler(20);
    const beats = [20, 20.023, 20.061, 20.28, 20.49, 20.54, 20.99].flatMap((now) => scheduler.schedule(now, 120));
    expect(beats.map((beat) => beat.time)).toEqual([20.05, 20.55, 21.05]);
  });
  it("skips missed beats after a stall instead of emitting a burst", () => {
    const scheduler = new BeatScheduler(0);
    scheduler.schedule(0, 120);
    const beats = scheduler.schedule(10, 120);
    expect(beats).toHaveLength(1);
    expect(beats[0].time).toBeCloseTo(10.05);
    expect(beats[0].index).toBe(0);
  });
  it("applies tempo changes to upcoming intervals while preserving bar position", () => {
    const scheduler = new BeatScheduler(0);
    expect(scheduler.schedule(0, 120)[0].index).toBe(0);
    expect(scheduler.schedule(0.5, 240)[0]).toEqual({ time: 0.55, index: 1, ordinal: 1 });
    expect(scheduler.schedule(0.75, 240)[0]).toEqual({ time: 0.8, index: 2, ordinal: 2 });
  });
  it("bounds tempo and supports both endpoints", () => {
    expect(clampBpm(NaN)).toBe(120);
    expect(clampBpm(0)).toBe(40);
    expect(clampBpm(400)).toBe(240);
    for (const bpm of [40, 240]) {
      const scheduler = new BeatScheduler(0);
      scheduler.schedule(0, bpm);
      expect(scheduler.schedule(60 / bpm, bpm)[0].time).toBeCloseTo(0.05 + 60 / bpm);
    }
  });
});

describe("tap tempo", () => {
  it("averages recent intervals and resets after a long pause", () => {
    const tap = new TapTempo();
    expect(tap.tap(0)).toBeNull();
    expect(tap.tap(500)).toBe(120);
    expect(tap.tap(1010)).toBe(119);
    expect(tap.tap(1500)).toBe(120);
    expect(tap.tap(4000)).toBeNull();
    expect(tap.tap(5000)).toBe(60);
  });
  it("ignores accidental double taps and clamps out-of-range tempos", () => {
    const tap = new TapTempo();
    tap.tap(0);
    expect(tap.tap(50)).toBeNull();
    expect(tap.tap(500)).toBe(120);
    const fast = new TapTempo();
    fast.tap(0);
    expect(fast.tap(200)).toBe(240);
    const slow = new TapTempo();
    slow.tap(0);
    expect(slow.tap(1800)).toBe(40);
  });
});
