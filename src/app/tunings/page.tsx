import { PRESETS } from "@/lib/tunings";

export const metadata = { title: "Guitar tunings — TuneAndSlam" };
export default function TuningsPage() {
  return <main id="main" className="shell">
    <section className="intro"><p className="eyebrow">SIX STRINGS. NEW POSSIBILITIES.</p><h1>Find your <span>tuning.</span></h1>
      <p>Open-string notes from string 6 to string 1. Pick a tuning and start playing.</p></section>
    <div className="tuning-grid">{PRESETS.map((tuning) => <a className="panel tuning-card" href={`/tunings/${tuning.id}/`} key={tuning.id}>
      <h2>{tuning.name}</h2><p>{tuning.notes.join(" · ")}</p><span className="accent">Open tuner →</span>
    </a>)}</div>
    <p className="local-note">Create and save your own six-string tunings in the <a href="/tuner/#tunings">tuner’s library</a>.</p>
  </main>;
}
