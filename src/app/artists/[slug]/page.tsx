import { notFound } from "next/navigation";
import { ARTISTS, SONGS } from "@/lib/songs";
import SongCard from "@/components/song-card";
export const dynamicParams=false;
export function generateStaticParams(){return ARTISTS.map(a=>({slug:a.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const artist=ARTISTS.find(a=>a.slug===slug);if(!artist)notFound();return {title:`${artist.name} songs & guitar tunings — TuneAndSlam`,description:`Explore ${artist.name} songs, guitar tuning references and arrangement details.`,alternates:{canonical:`https://tuneandslam.com/artists/${slug}/`}};}
export default async function ArtistPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const artist=ARTISTS.find(a=>a.slug===slug);if(!artist)notFound();const songs=SONGS.filter(s=>s.artistSlug===slug);return <main id="main" className="shell"><section className="intro"><a className="eyebrow" href="/artists/">← ALL ARTISTS</a><h1>{artist.name}<span>.</span></h1><p>{songs.length} {songs.length===1?"song":"songs"} in this collection. Guitar tunings with linked sources.</p></section><div className="song-grid">{songs.map(s=><SongCard key={s.slug} song={s}/>)}</div></main>;}
