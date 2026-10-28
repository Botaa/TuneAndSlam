export const MIN_BPM = 40;
export const MAX_BPM = 240;
export const LOOKAHEAD = 0.1;

export function clampBpm(value: number): number {
  return Math.max(MIN_BPM, Math.min(MAX_BPM, Math.round(Number.isFinite(value) ? value : 120)));
}

export type Beat = { time: number; index: number; ordinal: number };

/** Times are AudioContext seconds. JS wakes the scheduler; it never times the sound. */
export class BeatScheduler {
  private nextTime: number;
  private index = 0;

  constructor(now: number, private readonly beatsPerBar = 4) {
    this.nextTime = now + 0.05;
  }

  schedule(now: number, bpm: number): Beat[] {
    const interval = 60 / clampBpm(bpm);
    // After a long stall, skip missed beats instead of playing a burst of clicks.
    if (this.nextTime < now) {
      const skipped = Math.ceil((now - this.nextTime) / interval);
      this.nextTime += skipped * interval;
      this.index += skipped;
    }
    const beats: Beat[] = [];
    while (this.nextTime < now + LOOKAHEAD) {
      beats.push({ time: this.nextTime, index: this.index % this.beatsPerBar, ordinal: this.index });
      this.nextTime += interval;
      this.index++;
    }
    return beats;
  }
}

export class TapTempo {
  private taps: number[] = [];

  tap(now: number): number | null {
    const last = this.taps.at(-1);
    // Long gaps start a new sequence; accidental double taps are ignored.
    if (last !== undefined && now - last > 2000) this.taps = [];
    else if (last !== undefined && now - last < 150) return null;
    this.taps.push(now);
    if (this.taps.length > 5) this.taps.shift();
    if (this.taps.length < 2) return null;
    const average = (now - this.taps[0]) / (this.taps.length - 1);
    return clampBpm(60000 / average);
  }
}
