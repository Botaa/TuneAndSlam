import { describe, expect, it } from "vitest";
import { SONGS } from "./songs";
import { EMPTY_SAVED, SavedTunings } from "./storage";
import { resolveTunerLink, tuneForSongHref } from "./tuner-link";

const saved: SavedTunings = { selectedId: "custom-test", custom: [{ id: "custom-test", name: "My tuning", notes: ["E2", "A2", "D3", "G3", "B3", "E4"] }] };
describe("tune-for-song links", () => {
  it("round-trips every catalogue song and overrides a previously selected custom tuning", () => {
    for (const song of SONGS) {
      const url = new URL(tuneForSongHref(song), "https://example.test");
      expect(url.pathname).toBe("/tuner/");
      const resolved = resolveTunerLink(url.search, saved);
      expect(resolved.song).toBe(song);
      expect(resolved.saved.selectedId).toBe(song.tuningId);
      expect(resolved.saved.custom).toEqual(saved.custom);
      expect(resolved.message).toBe("");
    }
    expect(saved.selectedId).toBe("custom-test");
  });
  it("supports standalone preset links and leaves ordinary visits on the saved selection", () => {
    expect(resolveTunerLink("?tuning=drop-d", saved).saved.selectedId).toBe("drop-d");
    expect(resolveTunerLink("", saved).saved).toEqual(saved);
    expect(resolveTunerLink("?tuning=not-a-preset", saved).saved).toEqual(saved);
    expect(resolveTunerLink("?tuning=not-a-preset", saved).message).not.toBe("");
  });
  it("uses authoritative song tuning even when the link is stale or modified", () => {
    const result = resolveTunerLink("?song=foo-fighters/everlong&tuning=standard", saved);
    expect(result.saved.selectedId).toBe("drop-d");
    expect(result.message).not.toBe("");
    expect(resolveTunerLink("?song=foo-fighters/everlong", saved).saved.selectedId).toBe("drop-d");
  });
  it("rejects unknown/malformed song identities without inventing song context", () => {
    for (const song of ["", "everlong", "nirvana/everlong", "foo-fighters/everlong/extra", "%ZZ", "https://evil.test/"]) {
      const result = resolveTunerLink(`?${new URLSearchParams({song})}`, saved);
      expect(result.song).toBeUndefined();
      expect(result.saved).toEqual(saved);
      expect(result.message).not.toBe("");
    }
    expect(resolveTunerLink("?song=missing/song&tuning=open-g", saved).saved.selectedId).toBe("open-g");
  });
  it("keeps explicit tuning routes authoritative and works without saved storage", () => {
    const route = resolveTunerLink("?song=foo-fighters/everlong&tuning=drop-d", saved, "standard");
    expect(route.saved.selectedId).toBe("standard");
    expect(route.song).toBeUndefined();
    expect(resolveTunerLink("?song=nirvana/come-as-you-are", EMPTY_SAVED).saved.selectedId).toBe("d-standard");
  });
  it("keeps capo information separate from the open-string tuning", () => {
    const result = resolveTunerLink("?song=oasis/wonderwall", saved);
    expect(result.song?.capo).toBe(2);
    expect(result.saved.selectedId).toBe("standard");
  });
});
