import { PRESETS } from "./tunings";

export type Artist = { slug: string; name: string };
export type Song = {
  slug: string; artistSlug: string; title: string; tuningId: string;
  bpm: number | null; key: string | null; capo: number | null;
  difficulty: "Beginner" | "Intermediate" | "Advanced" | null;
  version: string; note: string;
  sources: { title: string; url: string; fields: string[] }[];
  checkedAt: string;
};
export const ARTISTS: Artist[] = [
  { slug: "foo-fighters", name: "Foo Fighters" },
  { slug: "nirvana", name: "Nirvana" },
  { slug: "soundgarden", name: "Soundgarden" },
  { slug: "rage-against-the-machine", name: "Rage Against the Machine" },
  { slug: "the-rolling-stones", name: "The Rolling Stones" },
  { slug: "led-zeppelin", name: "Led Zeppelin" },
  { slug: "oasis", name: "Oasis" },
];
const alternate = { title: "Fender — Alternate guitar tunings", url: "https://www.fender.com/articles/setup/alternate-guitar-tuning", fields: ["Tuning"] };
const rock = { title: "Fender — Tune Like a Rock Star", url: "https://www.fender.com/articles/setup/tune-like-a-rock-star", fields: ["Tuning"] };
const defaults = { bpm: null, key: null, capo: null, difficulty: null, checkedAt: "2026-10-21" };
export const SONGS: Song[] = [
  { ...defaults, slug: "everlong", artistSlug: "foo-fighters", title: "Everlong", tuningId: "drop-d", version: "Guitar tuning reference", note: "The cited Fender guide identifies Drop D for this song. Other performance details are still awaiting verification.", sources: [alternate] },
  { ...defaults, slug: "come-as-you-are", artistSlug: "nirvana", title: "Come As You Are", tuningId: "d-standard", version: "Fender Play rhythm guitar lesson", note: "This lesson lowers all six strings by a whole step. Match the arrangement you are learning; live versions may differ.", sources: [{ title: "Fender Play — Come As You Are", url: "https://www.fender.com/play/lessons/song-come-as-you-are-play-along", fields: ["Tuning"] }] },
  { ...defaults, slug: "outshined", artistSlug: "soundgarden", title: "Outshined", tuningId: "drop-d", version: "Guitar tuning reference", note: "Drop D is listed in the cited tuning guide. Tempo, capo and key have not yet been checked for a specific arrangement.", sources: [alternate] },
  { ...defaults, slug: "black-hole-sun", artistSlug: "soundgarden", title: "Black Hole Sun", tuningId: "drop-d", version: "Guitar tuning reference", note: "The source lists Drop D. Use the linked reference as a starting point and check the version you plan to play.", sources: [rock] },
  { ...defaults, slug: "killing-in-the-name", artistSlug: "rage-against-the-machine", title: "Killing in the Name", tuningId: "drop-d", version: "Guitar tuning reference", note: "The cited guide lists this song as a Drop D example. This entry does not include a transcription.", sources: [alternate] },
  { ...defaults, slug: "start-me-up", artistSlug: "the-rolling-stones", title: "Start Me Up", tuningId: "open-g", version: "Open G tuning reference", note: "The source identifies Open G. The six-string preset is shown here; an individual guitar part may omit the lowest string.", sources: [rock] },
  { ...defaults, slug: "brown-sugar", artistSlug: "the-rolling-stones", title: "Brown Sugar", tuningId: "open-g", version: "Open G tuning reference", note: "Open G is supported by the cited guide. The preset lists six strings; check your lesson for string usage and capo placement.", sources: [rock] },
  { ...defaults, slug: "moby-dick", artistSlug: "led-zeppelin", title: "Moby Dick", tuningId: "drop-d", version: "Guitar tuning reference", note: "The source identifies Drop D for the guitar part. Other fields remain unverified.", sources: [rock] },
  { ...defaults, slug: "wonderwall", artistSlug: "oasis", title: "Wonderwall", tuningId: "standard", bpm: 86, capo: 2, version: "Learn Guitar in London teaching arrangement", note: "The linked teaching arrangement specifies standard tuning, capo at fret 2 and 86 BPM. These values describe that arrangement, not every performance.", sources: [{ title: "Learn Guitar in London — Wonderwall arrangement (PDF)", url: "https://www.learnguitarinlondon.com/wp-content/uploads/2025/06/Wonderwall-Oasis-TAB.pdf", fields: ["Tuning", "Tempo", "Capo"] }] },
];

export const artistFor = (song: Song) => ARTISTS.find(a => a.slug === song.artistSlug)!;
export const tuningFor = (song: Song) => PRESETS.find(t => t.id === song.tuningId)!;
export const songPath = (song: Song) => `/songs/${song.artistSlug}/${song.slug}/`;
export const findSong = (artist: string, slug: string) => SONGS.find(s => s.artistSlug === artist && s.slug === slug);
export function normalizeSearch(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
export function searchSongs(query: string, tuningId = "", artistSlug = ""): Song[] {
  const terms = normalizeSearch(query).split(/\s+/).filter(Boolean);
  return SONGS.filter(song => {
    if (tuningId && song.tuningId !== tuningId || artistSlug && song.artistSlug !== artistSlug) return false;
    const text = normalizeSearch(`${song.title} ${artistFor(song).name} ${tuningFor(song).name}`);
    return terms.every(term => text.includes(term));
  }).sort((a, b) => a.title.localeCompare(b.title, "en"));
}
