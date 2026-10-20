import { describe, expect, it } from "vitest";
import { EMPTY_SAVED, MAX_CUSTOM_TUNINGS, parseSavedTunings, saveTunings, STORAGE_KEY } from "./storage";
import { PRESETS } from "./tunings";

const custom = { id: "custom-test", name: "My tuning", notes: [...PRESETS[0].notes] };
describe("local tuning persistence", () => {
  it("roundtrips custom tunings and the selected tuning", () => {
    const store = new Map<string, string>();
    const state = { custom: [custom], selectedId: custom.id };
    saveTunings({ setItem: (key, value) => { store.set(key, value); } }, state);
    expect(parseSavedTunings(store.get(STORAGE_KEY)!)).toEqual(state);
  });
  it("defaults on first visit and falls back when a selected tuning is missing", () => {
    expect(parseSavedTunings(null)).toEqual(EMPTY_SAVED);
    expect(parseSavedTunings(JSON.stringify({ version: 1, custom: [], selectedId: custom.id })).selectedId).toBe("standard");
  });
  it("rejects malformed, unsupported and invalid data instead of trusting storage", () => {
    for (const value of [
      "{", "null", "[]",
      JSON.stringify({ version: 2, custom: [] }),
      JSON.stringify({ version: 1, custom: [{ ...custom, notes: [123] }] }),
      JSON.stringify({ version: 1, custom: [{ ...custom, id: "standard" }] }),
      JSON.stringify({ version: 1, custom: [custom, custom] }),
      JSON.stringify({ version: 1, custom: Array(MAX_CUSTOM_TUNINGS + 1).fill(custom) }),
    ]) expect(() => parseSavedTunings(value)).toThrow();
  });
  it("propagates quota errors so the UI does not claim a durable save", () => {
    expect(() => saveTunings({ setItem: () => { throw new Error("Quota exceeded"); } },
      { custom: [custom], selectedId: custom.id })).toThrow("Quota exceeded");
  });
});
