/** Four low-pass stages suppress hiss before reducing the sample rate for YIN.
 * No browser speech suppression or amplification of background noise is used.
 * Each analyser window is independent; discard the filter's startup transient.
 */
export function preparePitchInput(input: Float32Array, sampleRate: number) {
  const step = Math.max(1, Math.floor(sampleRate / 24000));
  const cutoff = Math.min(1800, sampleRate * 0.2);
  const omega = 2 * Math.PI * cutoff / sampleRate;
  const cosine = Math.cos(omega);
  const alpha = Math.sin(omega) / Math.SQRT2;
  const a0 = 1 + alpha;
  const b0 = (1 - cosine) / 2 / a0;
  const b1 = (1 - cosine) / a0;
  const a1 = -2 * cosine / a0;
  const a2 = (1 - alpha) / a0;
  let mean = 0;
  for (const value of input) mean += value / input.length;
  const skip = Math.ceil(sampleRate * 0.008);
  const output = new Float32Array(Math.max(0, Math.ceil((input.length - skip) / step)));
  const states = Array.from({ length: 4 }, () => ({ z1: 0, z2: 0 }));
  let at = 0;
  for (let i = 0; i < input.length; i++) {
    let value = input[i] - mean;
    for (const state of states) {
      const next = b0 * value + state.z1;
      state.z1 = b1 * value - a1 * next + state.z2;
      state.z2 = b0 * value - a2 * next;
      value = next;
    }
    if (i >= skip && (i - skip) % step === 0) output[at++] = value;
  }
  return { samples: output, sampleRate: sampleRate / step };
}
