import { findSong, Song } from "./songs";
import { SavedTunings } from "./storage";
import { PRESETS } from "./tunings";

export function tuneForSongHref(song: Song): string {
  const query = new URLSearchParams({ song: `${song.artistSlug}/${song.slug}`, tuning: song.tuningId });
  return `/tuner/?${query.toString()}`;
}

/** Song data is authoritative; arbitrary query values cannot invent a preset.
 * Route presets take precedence, followed by a valid song, then a query preset.
 * Loading a link only changes this visit, preserving the saved selection.
 */
export function resolveTunerLink(search: string, saved: SavedTunings, routeTuningId?: string) {
  const query = new URLSearchParams(search);
  const songKey = query.get("song");
  const parts = songKey?.split("/");
  const requestedSong = parts?.length === 2 ? findSong(parts[0], parts[1]) : undefined;
  const route = PRESETS.find(p => p.id === routeTuningId);
  const preset = PRESETS.find(p => p.id === query.get("tuning"));
  const song = route ? undefined : requestedSong;
  const selectedId = route?.id ?? song?.tuningId ?? preset?.id ?? saved.selectedId;
  let message = "";
  if (!route && songKey !== null && !song) message = "This song link was not found. Check the song library; a valid tuning from the link or your saved tuning is selected.";
  else if (!route && !song && query.has("tuning") && !preset) message = "This tuning link is not recognized. Your saved tuning is selected.";
  else if (song && query.has("tuning") && query.get("tuning") !== song.tuningId) message = "The link's tuning did not match the song. The catalogue's tuning is selected.";
  return { saved: { ...saved, selectedId }, song, message };
}
