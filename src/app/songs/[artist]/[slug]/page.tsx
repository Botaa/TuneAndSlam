import { notFound } from "next/navigation";
import { artistFor, findSong, SONGS, songPath, tuningFor } from "@/lib/songs";
import SongCard from "@/components/song-card";
import { tuneForSongHref } from "@/lib/tuner-link";
import FavoriteButton from "@/components/favorite-button";
import SongTabs from "@/components/song-tabs";
type Props = { params: Promise<{ artist: string; slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return SONGS.map(s => ({artist:s.artistSlug,slug:s.slug})); }
export async function generateMetadata({ params }: Props) {
  const {artist,slug} = await params; const song = findSong(artist,slug); if (!song) notFound();
  return {title:`${song.title} — ${artistFor(song).name} guitar tuning | TuneAndSlam`, description:`${song.title} by ${artistFor(song).name}: ${tuningFor(song).name} tuning, arrangement details and source references.`, alternates:{canonical:`https://tuneandslam.com${songPath(song)}`}};
}
export default async function SongPage({params}:Props) {
  const {artist,slug}=await params; const song=findSong(artist,slug); if(!song) notFound();
  const performer=artistFor(song), tuning=tuningFor(song);
  const related=SONGS.filter(s=>s!==song && s.artistSlug===artist);
  const structured={"@context":"https://schema.org","@type":"MusicComposition",name:song.title, url:`https://tuneandslam.com${songPath(song)}`};
  return <main id="main" className="shell">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(structured).replace(/</g,"\\u003c")}} />
    <section className="intro"><a className="eyebrow" href="/songs/">← SONG LIBRARY</a><h1>{song.title}<span>.</span></h1><p><a className="artist-link" href={`/artists/${performer.slug}/`}>{performer.name}</a> · {song.version}</p></section>
    <div className="song-detail"><section className="panel"><p className="eyebrow">GUITAR TUNING</p><h2>{tuning.name}</h2><p className="muted">Open strings, thickest (6) to thinnest (1), before adding a capo.</p>
      <ol className="song-strings" aria-label="Open-string tuning">{tuning.notes.map((note,i)=><li key={i}><span>String {6-i}</span><strong>{note}</strong></li>)}</ol>
      <div className="song-tune-actions"><a className="primary" href={tuneForSongHref(song)}>Tune my guitar</a>
        <a className="song-action" href={`/tunings/${tuning.id}/`}>Explore {tuning.name} tuning →</a>
        <FavoriteButton kind="song" target={`${song.artistSlug}/${song.slug}`} /></div>
      <dl className="song-facts"><div><dt>Tempo</dt><dd>{song.bpm===null?"Unverified":`${song.bpm} BPM (source arrangement)`}</dd></div><div><dt>Key</dt><dd>{song.key??"Unverified"}</dd></div><div><dt>Capo</dt><dd>{song.capo===null?"Unverified":song.capo===0?"None":`Fret ${song.capo}`}</dd></div><div><dt>Difficulty</dt><dd>{song.difficulty??"Not rated"}</dd></div></dl>
    </section><section className="panel song-evidence"><p className="eyebrow">BEFORE YOU PLAY</p><h2>About this entry</h2><p>{song.note}</p><p className="muted">Verification: tuning checked against the linked source. Missing fields are not confirmed. Last source review: {song.checkedAt}.</p><h3>Sources</h3><ul>{song.sources.map(source=><li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} ↗</a><p className="muted">Supports: {source.fields.join(", ")}</p></li>)}</ul><p className="muted">Source links need internet access. No lyrics, tabs or recordings are included in this entry.</p></section></div>
    <SongTabs song={`${artist}/${slug}`} tuning={tuning.id} capo={song.capo ?? 0} />
    {related.length>0&&<section className="song-related"><h2>More from {performer.name}</h2><div className="song-grid">{related.map(s=><SongCard key={s.slug} song={s}/>)}</div></section>}
  </main>;
}
