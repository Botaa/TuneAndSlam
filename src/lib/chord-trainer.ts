export type TrainerMode = "progression" | "random";

/** Deterministic random choices let the preview and current chord agree.
 * Each pair uses disjoint halves of the set, avoiding consecutive repeats.
 */
export function chordAt(chords: string[], position: number, mode: TrainerMode, seed: number): string {
  if (!chords.length) throw new Error("Choose at least one chord");
  const step = Math.max(0, Math.floor(position));
  if (mode === "progression" || chords.length === 1) return chords[step % chords.length];
  // Rotate the set each session; alternate between two non-overlapping groups.
  const split = Math.ceil(chords.length / 2);
  const start = step % 2 === 0 ? 0 : split;
  const length = step % 2 === 0 ? split : chords.length - split;
  let hash = Math.imul(step + 1, 0x45d9f3b) ^ seed;
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  return chords[(start + ((hash ^ (hash >>> 16)) >>> 0) % length + (seed >>> 0) % chords.length) % chords.length];
}

export function trainerPosition(ordinal: number, beatsPerChord: number) {
  const beat = Math.max(0, Math.floor(ordinal));
  const span = Math.max(1, Math.floor(beatsPerChord));
  return { chord: Math.floor(beat / span), beat: beat % span, remaining: span - beat % span };
}
