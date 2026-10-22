import { CHORDS } from "@/lib/chords";
import ChordDiagram from "@/components/chord-diagram";

export const metadata = {
  title: "Guitar chord library — TuneAndSlam",
  description: "Learn nine essential guitar chords with fingering diagrams, chord notes and offline audio reference playback.",
};

export default function ChordsPage() {
  return <main id="main" className="shell">
    <section className="intro"><p className="eyebrow">BUILD YOUR VOCABULARY</p>
      <h1>Make it <span>resonate.</span></h1>
      <p>Nine essential guitar chords. Clear fingerings, notes and a sound to follow.</p>
    </section>
    <p><a className="text-button" href="/chord-trainer/">Practice chord changes →</a></p>
    <p className="chord-guide">Standard tuning · Diagrams read from thickest string (6) on the left to thinnest (1) on the right. ○ Open · × Don’t play.</p>
    {(["Major", "Minor"] as const).map((quality) => <section key={quality} className="chord-group" aria-label={`${quality} chords`}>
      <h2>{quality} chords</h2>
      <div className="chord-grid">{CHORDS.filter((chord) => chord.quality === quality).map((chord) =>
        <a className="panel chord-card" key={chord.slug} href={`/chords/${chord.slug}/`}>
          <div className="section-line"><h3>{chord.name}</h3><span className="accent">{chord.symbol}</span></div>
          <ChordDiagram chord={chord} /><p>{chord.notes.join(" · ")}</p>
          <span className="accent">Learn & listen →</span>
        </a>)}</div>
    </section>)}
  </main>;
}
