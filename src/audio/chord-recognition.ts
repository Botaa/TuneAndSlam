import { CHORDS, Chord } from "../lib/chords";
import { midiToFrequency } from "../lib/music";
import { signalRms } from "./pitch";

export type ChordMatch = { slug: string; confidence: number; targetEnergy: number };
export type PracticeStats = { attempts: number; correct: number; currentStreak: number; bestStreak: number; skipped: number };
export const EMPTY_PRACTICE_STATS: PracticeStats = { attempts: 0, correct: 0, currentStreak: 0, bestStreak: 0, skipped: 0 };

function magnitudeAt(samples: Float32Array, sampleRate: number, frequency: number): number {
  const coefficient = 2 * Math.cos(2 * Math.PI * frequency / sampleRate);
  let previous = 0;
  let beforePrevious = 0;
  for (const sample of samples) {
    const current = sample + coefficient * previous - beforePrevious;
    beforePrevious = previous;
    previous = current;
  }
  return Math.sqrt(Math.max(0, previous ** 2 + beforePrevious ** 2 - coefficient * previous * beforePrevious)) / samples.length;
}

/** Builds a 12-bin pitch-class profile from the guitar range. Audio stays local. */
export function chordChroma(samples: Float32Array, sampleRate: number): number[] | null {
  if (!Number.isFinite(sampleRate) || sampleRate < 8000 || samples.length < 2048 || signalRms(samples) < 0.00005) return null;
  let mean = 0;
  for (const sample of samples) mean += sample / samples.length;
  const denominator = Math.max(1, samples.length - 1);
  const windowed = Float32Array.from(samples, (sample, index) => (sample - mean) * (0.5 - 0.5 * Math.cos(2 * Math.PI * index / denominator)));
  const chroma = Array(12).fill(0) as number[];
  for (let midi = 40; midi <= 76; midi++) chroma[midi % 12] += magnitudeAt(windowed, sampleRate, midiToFrequency(midi));
  const floor = [...chroma].sort((a, b) => a - b)[5] * 0.8;
  const cleaned = chroma.map(value => Math.max(0, value - floor));
  const total = cleaned.reduce((sum, value) => sum + value, 0);
  if (!Number.isFinite(total) || total <= 0) return null;
  return cleaned.map(value => value / total);
}

export function recognizeChord(samples: Float32Array, sampleRate: number, candidates: readonly Chord[] = CHORDS): ChordMatch | null {
  const chroma = chordChroma(samples, sampleRate);
  if (!chroma || !candidates.length) return null;
  const ranked = candidates.map(chord => {
    const bins = chord.pitchClasses.map(pitch => chroma[pitch]);
    const targetEnergy = bins.reduce((sum, value) => sum + value, 0);
    const balance = Math.min(...bins) / Math.max(...bins, 1e-9);
    return { slug: chord.slug, targetEnergy, score: targetEnergy * (0.85 + 0.15 * balance), coverage: Math.min(...bins) };
  }).sort((a, b) => b.score - a.score);
  const best = ranked[0];
  const margin = best.score - (ranked[1]?.score ?? 0);
  if (best.targetEnergy < 0.56 || best.coverage < 0.025 || margin < 0.025) return null;
  const confidence = Math.max(0, Math.min(1, (best.targetEnergy - 0.5) * 1.5 + margin * 4));
  return { slug: best.slug, confidence, targetEnergy: best.targetEnergy };
}

export class ChordMatchSmoother {
  private candidate: string | null = null;
  private count = 0;
  private misses = 0;
  push(match: ChordMatch | null): ChordMatch | null {
    if (!match) {
      if (++this.misses >= 2) { this.candidate = null; this.count = 0; }
      return null;
    }
    this.misses = 0;
    if (match.slug !== this.candidate) { this.candidate = match.slug; this.count = 1; }
    else this.count++;
    return this.count >= 3 ? match : null;
  }
}

export function recordPracticeAttempt(stats: PracticeStats, correct: boolean): PracticeStats {
  const streak = correct ? stats.currentStreak + 1 : 0;
  return { ...stats, attempts: stats.attempts + 1, correct: stats.correct + Number(correct), currentStreak: streak, bestStreak: Math.max(stats.bestStreak, streak) };
}

export function recordPracticeSkip(stats: PracticeStats): PracticeStats {
  return { ...stats, currentStreak: 0, skipped: stats.skipped + 1 };
}
