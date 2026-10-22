"use client";
import { useState } from "react";
import { ARTISTS, searchSongs, SONGS } from "@/lib/songs";
import { PRESETS } from "@/lib/tunings";
import SongCard from "./song-card";

export default function SongSearch() {
  const [query, setQuery] = useState("");
  const [tuning, setTuning] = useState("");
  const [artist, setArtist] = useState("");
  const results = searchSongs(query, tuning, artist);
  return <>
    <section className="panel song-filters" aria-label="Find songs">
      <label className="song-query">Search songs<input type="search" placeholder="Song, artist or tuning…" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <label>Tuning<select value={tuning} onChange={e => setTuning(e.target.value)}><option value="">All tunings</option>{PRESETS.filter(t => SONGS.some(s => s.tuningId === t.id)).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
      <label>Artist<select value={artist} onChange={e => setArtist(e.target.value)}><option value="">All artists</option>{[...ARTISTS].sort((a,b) => a.name.localeCompare(b.name)).map(a => <option key={a.slug} value={a.slug}>{a.name}</option>)}</select></label>
      <button onClick={() => { setQuery(""); setTuning(""); setArtist(""); }} disabled={!query && !tuning && !artist}>Clear filters</button>
    </section>
    <p className="catalog-count" role="status">{results.length} {results.length === 1 ? "song" : "songs"} found</p>
    {results.length ? <div className="song-grid">{results.map(s => <SongCard key={s.artistSlug + s.slug} song={s} />)}</div> : <div className="panel"><h2>No songs found</h2><p className="muted">Try a shorter title, another artist, or clear the filters.</p></div>}
  </>;
}
