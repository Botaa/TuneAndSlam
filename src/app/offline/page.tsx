export default function OfflinePage() {
  return <main id="main" className="shell"><section className="intro">
    <p className="eyebrow">KEEP PLAYING</p><h1>You’re <span>offline.</span></h1>
    <p>This page isn’t saved. Your core tools are ready below.</p>
  </section><nav className="offline-links" aria-label="Offline tools">
    <a className="secondary" href="/tuner/">Open tuner</a><a className="secondary" href="/metronome/">Open metronome</a><a className="secondary" href="/tunings/">Browse tunings</a><a className="secondary" href="/chords/">Browse chords</a><a className="secondary" href="/chord-trainer/">Practice chords</a><a className="secondary" href="/songs/">Browse songs</a>
  </nav></main>;
}
