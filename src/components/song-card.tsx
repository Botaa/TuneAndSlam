import { artistFor, Song, songPath, tuningFor } from "@/lib/songs";

export default function SongCard({ song }: { song: Song }) {
  return <a className="panel song-card" href={songPath(song)}>
    <p className="eyebrow">{artistFor(song).name}</p><h2>{song.title}</h2>
    <div className="song-tags"><span>{tuningFor(song).name}</span><span>{song.bpm === null ? "Tempo unverified" : `${song.bpm} BPM`}</span></div>
    <p className="muted">{song.version}</p><span className="accent">View song →</span>
  </a>;
}
