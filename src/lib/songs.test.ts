import { describe, it, expect } from "vitest";
import { ARTISTS, SONGS, findSong, normalizeSearch, searchSongs, songPath } from "./songs";
import { PRESETS } from "./tunings";
import sitemap from "../app/sitemap";

describe("song catalogue", () => {
  it("has unique stable routes and valid artist/tuning relations", () => {
    expect(new Set(ARTISTS.map(a=>a.slug)).size).toBe(ARTISTS.length);
    expect(new Set(SONGS.map(songPath)).size).toBe(SONGS.length);
    for(const song of SONGS) {
      expect(ARTISTS.some(a=>a.slug===song.artistSlug)).toBe(true);
      expect(PRESETS.some(t=>t.id===song.tuningId)).toBe(true);
      expect(song.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(findSong(song.artistSlug,song.slug)).toBe(song);
      expect(song.sources.length).toBeGreaterThan(0);
      expect(song.sources.some(s=>s.fields.includes("Tuning"))).toBe(true);
      for(const source of song.sources) expect(new URL(source.url).protocol).toBe("https:");
    }
    expect(findSong("nirvana","everlong")).toBeUndefined();
  });
  it("combines title, artist and tuning words regardless of case, punctuation or accents", () => {
    expect(searchSongs("  FÓO everlong ").map(s=>s.slug)).toEqual(["everlong"]);
    expect(searchSongs("come-as-you-are").map(s=>s.slug)).toEqual(["come-as-you-are"]);
    expect(normalizeSearch("D—Standard")).toBe("d standard");
    expect(searchSongs("Drop D").every(s=>s.tuningId==="drop-d")).toBe(true);
  });
  it("intersects filters and gives empty results instead of ignoring mismatches", () => {
    expect(searchSongs("","open-g","the-rolling-stones")).toHaveLength(2);
    expect(searchSongs("everlong","open-g")).toEqual([]);
    expect(searchSongs("","drop-d","nirvana")).toEqual([]);
    expect(searchSongs("no such song")).toEqual([]);
    expect(searchSongs("   ")).toHaveLength(SONGS.length);
  });
  it("keeps unknown fields null and requires evidence for published tempo/capo/key", () => {
    expect(findSong("foo-fighters","everlong")?.bpm).toBeNull();
    for(const song of SONGS) {
      for(const [field, label] of [["bpm","Tempo"],["capo","Capo"],["key","Key"]] as const) {
        if(song[field]!==null) expect(song.sources.some(s=>s.fields.includes(label))).toBe(true);
      }
      if(song.bpm!==null) expect(song.bpm).toBeGreaterThan(0);
      if(song.capo!==null) expect(song.capo).toBeGreaterThanOrEqual(0);
    }
  });
  it("includes every song and artist in the generated sitemap without duplicate URLs", () => {
    const urls=sitemap().map(s=>s.url);
    expect(new Set(urls).size).toBe(urls.length);
    SONGS.forEach(s=>expect(urls).toContain(`https://tuneandslam.com${songPath(s)}`));
    ARTISTS.forEach(a=>expect(urls).toContain(`https://tuneandslam.com/artists/${a.slug}/`));
  });
});
