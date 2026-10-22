import { describe, expect, it } from "vitest";
import { chordAt, trainerPosition } from "./chord-trainer";
import { BeatScheduler } from "../audio/metronome";

describe("chord practice", () => {
  it("loops progressions and retains repeated steps", () => {
    expect([0,1,2,3,4].map(i => chordAt(["G","G","D"], i, "progression", 0))).toEqual(["G","G","D","G","G"]);
  });
  it("keeps random previews deterministic, selected and free of immediate repeats", () => {
    for (const set of [["G"], ["G","D"], ["G","D","Em"], ["G","D","Em","C"]]) {
      for (const seed of [0, 1, 456789]) {
        const notes = Array.from({length:100}, (_, i) => chordAt(set,i,"random",seed));
        notes.forEach((note,i) => {
          expect(set).toContain(note);
          expect(chordAt(set,i,"random",seed)).toBe(note);
          if (set.length > 1 && i > 0) expect(note).not.toBe(notes[i-1]);
        });
      }
    }
  });
  it("switches exactly at the requested beat, including across 4/4 bars", () => {
    for (const span of [1,2,3,4,6,8]) {
      expect(trainerPosition(span-1,span)).toEqual({chord:0,beat:span-1,remaining:1});
      expect(trainerPosition(span,span)).toEqual({chord:1,beat:0,remaining:span});
    }
  });
  it("keeps the chord position aligned after skipped audio beats", () => {
    const clock = new BeatScheduler(0);
    clock.schedule(0,120);
    const event = clock.schedule(10,120)[0];
    expect(event.ordinal).toBe(20);
    expect(trainerPosition(event.ordinal,3)).toEqual({chord:6,beat:2,remaining:1});
  });
});
