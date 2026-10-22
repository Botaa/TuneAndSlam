import SongSearch from "@/components/song-search";
export const metadata = { title: "Song library — TuneAndSlam", description: "Find guitar songs by title, artist and tuning. Explore sourced tuning references and arrangement details.", alternates: { canonical: "https://tuneandslam.com/songs/" } };
export default function SongsPage() {
  return <main id="main" className="shell"><section className="intro"><p className="eyebrow">FIND YOUR NEXT SONG</p><h1>Pick a song.<br /><span>Make it yours.</span></h1><p>Explore guitar tunings and arrangement details, with sources you can check.</p></section>
    <SongSearch /><p className="catalog-note">A growing collection of nine songs. “Unverified” means we have not confirmed that detail. Arrangements and live versions can differ.</p>
    <a className="text-button" href="/artists/">Browse all artists →</a>
  </main>;
}
