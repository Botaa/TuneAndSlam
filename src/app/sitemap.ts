import type { MetadataRoute } from "next";
import { SONGS, ARTISTS, songPath } from "../lib/songs";
import { CHORDS } from "../lib/chords";
import { PRESETS } from "../lib/tunings";
export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", "/tuner/", "/metronome/", "/tunings/", "/chords/", "/chord-trainer/", "/chord-listening/", "/songs/", "/artists/", "/help/", "/tab-guidelines/", "/tab-player/",
    ...SONGS.map(songPath), ...ARTISTS.map(a => `/artists/${a.slug}/`),
    ...CHORDS.map(c => `/chords/${c.slug}/`), ...PRESETS.map(t => `/tunings/${t.id}/`)];
  return paths.map(path => ({url:`https://tuneandslam.com${path}`}));
}
