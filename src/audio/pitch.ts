import { preparePitchInput } from "./pitch-input";

// Approximately -94 dBFS: let very faint phone/guitar signals reach YIN.
// Periodicity confidence, not loudness alone, decides whether a pitch is valid.
export const MIN_SIGNAL_RMS = 0.00002;

export function signalRms(samples: Float32Array): number {
  if (!samples.length) return 0;
  let energy = 0;
  let mean = 0;
  for (const sample of samples) mean += sample / samples.length;
  for (const sample of samples) energy += (sample - mean) ** 2;
  return Math.sqrt(energy / samples.length);
}

// YIN cumulative mean normalized difference. No audio leaves the device.
export function detectPitch(samples: Float32Array, sampleRate: number): number | null {
  if (!Number.isFinite(sampleRate) || sampleRate < 8000 || samples.length < 1024) return null;
  if (signalRms(samples) < MIN_SIGNAL_RMS) return null;
  const prepared = preparePitchInput(samples, sampleRate);
  samples = prepared.samples;
  sampleRate = prepared.sampleRate;
  if (signalRms(samples) < MIN_SIGNAL_RMS) return null;
  const size = Math.floor(samples.length / 2);
  const minLag = Math.max(2, Math.floor(sampleRate / 1400));
  const maxLag = Math.min(size - 1, Math.ceil(sampleRate / 35));
  const difference = new Float32Array(maxLag + 1);
  let running = 0;
  for (let lag = 1; lag <= maxLag; lag++) {
    let sum = 0;
    for (let i = 0; i < size; i++) sum += (samples[i] - samples[i + lag]) ** 2;
    running += sum;
    difference[lag] = running === 0 ? 1 : sum * lag / running;
  }
  for (let lag = minLag; lag < maxLag; lag++) {
    if (difference[lag] >= 0.2) continue;
    while (lag + 1 < maxLag && difference[lag + 1] < difference[lag]) lag++;
    const left = difference[lag - 1];
    const middle = difference[lag];
    const right = difference[lag + 1];
    const divisor = 2 * (2 * middle - right - left);
    const refined = lag + (divisor === 0 ? 0 : (right - left) / divisor);
    return sampleRate / refined;
  }
  return null;
}

export class PitchSmoother {
  private values: number[] = [];
  private output: number | null = null;
  private lastAccepted = -Infinity;
  private candidate: number | null = null;
  private candidateFrames = 0;
  tracking = false;

  reset() {
    this.values = [];
    this.output = null;
    this.lastAccepted = -Infinity;
    this.candidate = null;
    this.candidateFrames = 0;
    this.tracking = false;
  }

  push(value: number | null, now = performance.now()): number | null {
    // Bridge brief dropouts, but release a decayed note after 220 ms.
    if (now - this.lastAccepted > 220 && this.output !== null) this.reset();
    this.tracking = false;
    if (value === null || !Number.isFinite(value) || value <= 0) {
      this.candidate = null;
      this.candidateFrames = 0;
      if (this.output === null) this.values = [];
      return this.output;
    }
    const distance = this.output === null ? 0 : Math.abs(1200 * Math.log2(value / this.output));
    if (distance > 70) {
      // A weakening fundamental can briefly jump to a harmonic. Require a
      // consistent new pitch before changing strings, rather than flickering.
      if (this.candidate !== null && Math.abs(1200 * Math.log2(value / this.candidate)) < 35) this.candidateFrames++;
      else this.candidateFrames = 1;
      this.candidate = value;
      if (this.candidateFrames < 3) return this.output;
      this.values = [];
      this.output = null;
    }
    this.candidate = null;
    this.candidateFrames = 0;
    this.values.push(Math.log2(value));
    if (this.values.length > 3) this.values.shift();
    if (this.values.length < 2) return this.output;
    const sorted = [...this.values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    const median = sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
    // Smooth in cents, not Hz, so low and high strings move equally smoothly.
    const elapsed = Math.max(1, now - this.lastAccepted);
    const weight = 1 - Math.exp(-elapsed / (distance > 15 ? 90 : 160));
    this.output = 2 ** (this.output === null ? median : Math.log2(this.output) + weight * (median - Math.log2(this.output)));
    this.lastAccepted = now;
    this.tracking = true;
    return this.output;
  }
}
