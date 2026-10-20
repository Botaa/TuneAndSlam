import { notFound } from "next/navigation";
import { CHORDS, chordMidi, stringNote } from "@/lib/chords";
import ChordDiagram from "@/components/chord-diagram";
import ChordPlayer from "@/components/chord-player";

export const dynamicParams = false;
export function generateStaticParams() { return CHORDS.map((chord) => ({ slug: chord.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const chord = CHORDS.find((item) => item.slug === slug);
  if (!chord) notFound();
  return { title: `${chord.name} guitar chord — TuneAndSlam`,
    description: `Learn ${chord.name} (${chord.symbol}): ${chord.notes.join(", ")}. Guitar fingering diagram, string notes and audio playback.` };
}
export default async function ChordPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const chord = CHORDS.find((item) => item.slug === slug);
  if (!chord) notFound();
  return <main id="main" className="shell">
    <section className="intro"><a className="eyebrow" href="/chords/">← CHORD LIBRARY</a>
      <h1>{chord.name}<span>.</span></h1><p>{chord.symbol} · {chord.quality} triad · Notes: {chord.notes.join(" · ")}</p>
    </section>
    <div className="chord-detail">
      <section className="panel" aria-label="Fingering diagram"><ChordDiagram chord={chord} />
        <p className="chord-guide">○ Open string · × Don’t play<br />1 Index · 2 Middle · 3 Ring · 4 Little finger</p>
        {chord.barre && <p className="notice">Barre: lay your index finger across all six strings at fret 1.</p>}
      </section>
      <section className="panel">
        <h2>Place your fingers</h2><p className="muted">Standard tuning, strings 6 → 1.</p>
        <table className="chord-table"><caption className="sr-only">String-by-string fingering for {chord.name}</caption>
          <thead><tr><th>String</th><th>Fret</th><th>Finger</th><th>Note</th></tr></thead>
          <tbody>{chord.frets.map((fret, index) => <tr key={index}>
            <th scope="row">{6 - index} · {["E", "A", "D", "G", "B", "E"][index]}</th>
            <td>{fret === null ? "×" : fret === 0 ? "Open" : fret}</td>
            <td>{chord.fingers[index] ?? "—"}</td><td>{stringNote(chord, index)}</td>
          </tr>)}</tbody>
        </table>
        <p className="fret-code" aria-label="Frets from string 6 to 1">{chord.frets.map((fret) => fret ?? "×").join("  ")}</p>
        <ChordPlayer notes={chordMidi(chord)} name={chord.name} />
        <p className="local-note">Press just behind each fret and check each string separately. Skip strings marked ×.</p>
      </section>
    </div>
    <nav className="offline-links chord-links" aria-label="Practice tools">
      <a href="/chords/">All chords</a><a href="/tunings/standard/">Tune to Standard</a><a href="/metronome/">Open metronome</a>
    </nav>
  </main>;
}
