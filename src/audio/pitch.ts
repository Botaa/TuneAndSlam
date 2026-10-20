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
  const size = Math.floor(samples.length / 2);
  if (signalRms(samples) < MIN_SIGNAL_RMS) return null;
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
    if (difference[lag] >= 0.12) continue;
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
  push(value: number | null): number | null {
    if (value === null) { this.values = []; return null; }
    const previous = this.values.at(-1);
    if (previous && Math.abs(1200 * Math.log2(value / previous)) > 70) this.values = [];
    this.values.push(value);
    if (this.values.length > 5) this.values.shift();
    if (this.values.length < 3) return null;
    return [...this.values].sort((a, b) => a - b)[Math.floor(this.values.length / 2)];
  }
}
