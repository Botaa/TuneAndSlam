"use client";

import { useState } from "react";
import { CHORDS } from "@/lib/chords";
import { chordAt, trainerPosition, TrainerMode } from "@/lib/chord-trainer";
import { clampBpm } from "@/audio/metronome";
import { useMetronome } from "@/audio/use-metronome";
import ChordDiagram from "./chord-diagram";

const INITIAL = ["g-major", "d-major", "e-minor", "c-major"];
export default function ChordTrainer() {
  const [mode, setMode] = useState<TrainerMode>("progression");
  const [selected, setSelected] = useState(INITIAL);
  const [progression, setProgression] = useState(INITIAL);
  const [bpm, setBpm] = useState(80);
  const [tempoInput, setTempoInput] = useState("80");
  const [beats, setBeats] = useState(4);
  const [seed, setSeed] = useState(0);
  const audio = useMetronome(bpm, beats);
  const running = audio.status !== "stopped";
  const sequence = mode === "random" ? selected : progression;
  const position = trainerPosition(audio.ordinal ?? 0, beats);
  const current = CHORDS.find(c => c.slug === chordAt(sequence, position.chord, mode, seed))!;
  const next = CHORDS.find(c => c.slug === chordAt(sequence, position.chord + 1, mode, seed))!;
  const commitTempo = () => {
    const value = tempoInput.trim() ? clampBpm(Number(tempoInput)) : bpm;
    setBpm(value); setTempoInput(String(value));
  };
  return <main id="main" className="shell">
    <section className="intro"><p className="eyebrow">ONE CHANGE AT A TIME</p>
      <h1>Find your <span>flow.</span></h1>
      <p>Build smooth chord changes. Follow the beat, then move to the next shape.</p>
    </section>
    <div className="trainer-grid">
      <section className="panel trainer-stage" aria-label="Practice">
        <div className="section-line"><span className="eyebrow">{running ? "NOW PLAYING" : "FIRST CHORD"}</span><span>Standard tuning</span></div>
        <div className="trainer-current" aria-live="polite" aria-atomic="true"><h2>{current.symbol}</h2><p>{current.name}</p></div>
        <ChordDiagram chord={current} />
        <div className="trainer-next">Up next <strong>{next.symbol}</strong><span>{next.name}</span></div>
        <div className="trainer-beats" aria-label="Beat countdown">{Array.from({length: beats}, (_, i) =>
          <span key={i} className={`beat-dot ${i === 0 ? "accent-beat" : ""} ${audio.ordinal !== null && position.beat === i ? "current-beat" : ""}`} aria-label={`Beat ${i + 1}${audio.ordinal !== null && position.beat === i ? ", current" : ""}`}>{i + 1}</span>)}</div>
        <p className="metronome-status">{audio.ordinal !== null ? `${position.remaining} ${position.remaining === 1 ? "beat" : "beats"} until ${next.symbol}` : `${beats} beats per chord · ${bpm} BPM`}</p>
        <button className="primary mic-button" onClick={() => {
          if (running) audio.stop();
          else { commitTempo(); setSeed(Math.floor(Math.random() * 0x7fffffff)); void audio.start(); }
        }}>{audio.status === "starting" ? "Cancel" : running ? "Stop practice" : "Start practice"}</button>
        {audio.error && <p role="alert" className="error">{audio.error}</p>}
        <p className="privacy">Follow the shapes at your own pace. No microphone or automatic chord grading.</p>
      </section>
      <section className="panel trainer-settings" aria-label="Practice settings">
        <h2>Make it your practice</h2>
        <p className="muted">Stop to edit chords and switching interval. Tempo can change while playing.</p>
        <fieldset disabled={running}><legend>Practice mode</legend><div className="segmented">
          <button aria-pressed={mode === "progression"} onClick={() => setMode("progression")}>Progression</button>
          <button aria-pressed={mode === "random"} onClick={() => setMode("random")}>Random chords</button>
        </div></fieldset>
        {mode === "random" ? <fieldset disabled={running}><legend>Choose your chord set</legend>
          <div className="trainer-choices">{CHORDS.map(c => <label key={c.slug}><input type="checkbox" checked={selected.includes(c.slug)} disabled={selected.length === 1 && selected[0] === c.slug}
            onChange={() => setSelected(selected.includes(c.slug) ? selected.filter(s => s !== c.slug) : [...selected, c.slug])} />{c.symbol}</label>)}</div>
          <p className="muted">Choose at least one. With two or more, consecutive chords never repeat.</p>
        </fieldset> : <fieldset disabled={running}><legend>Your progression</legend>
          <ol className="trainer-sequence">{progression.map((slug, i) => <li key={i}>
            <label><span className="sr-only">Chord {i + 1}</span><select value={slug} onChange={e => setProgression(progression.map((s, j) => i === j ? e.target.value : s))}>{CHORDS.map(c => <option key={c.slug} value={c.slug}>{c.symbol} — {c.name}</option>)}</select></label>
            <button aria-label={`Remove chord ${i + 1}`} disabled={progression.length === 1} onClick={() => setProgression(progression.filter((_, j) => j !== i))}>×</button>
          </li>)}</ol>
          <button disabled={progression.length >= 8} onClick={() => setProgression([...progression, "c-major"])}>Add chord</button>
          <p className="muted">Loops in this order. Add up to eight steps, including repeated chords.</p>
        </fieldset>}
        <div className="trainer-timing"><label>Tempo (BPM)<input type="number" min="40" max="240" step="1" inputMode="numeric" value={tempoInput}
          onChange={e => { setTempoInput(e.target.value); const v = Number(e.target.value); if (Number.isInteger(v) && v >= 40 && v <= 240) setBpm(v); }} onBlur={commitTempo} onKeyDown={e => { if (e.key === "Enter") commitTempo(); }} /></label>
          <label>Beats per chord<select disabled={running} value={beats} onChange={e => setBeats(Number(e.target.value))}>{[1, 2, 3, 4, 6, 8].map(n => <option key={n} value={n}>{n} {n === 1 ? "beat" : "beats"}</option>)}</select></label></div>
        <p className="muted">The higher click marks each chord change. Leaving or hiding this page stops practice. Start again from the first chord.</p>
        <a className="text-button" href="/chords/">Explore chord fingerings →</a><br /><a className="text-button" href="/chord-listening/">Try microphone chord feedback →</a>
      </section>
    </div>
  </main>;
}
