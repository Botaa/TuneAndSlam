"use client";

import { useEffect, useRef, useState } from "react";
import { useChordRecognition } from "@/audio/use-chord-recognition";
import { EMPTY_PRACTICE_STATS, recordPracticeAttempt, recordPracticeSkip } from "@/audio/chord-recognition";
import { CHORDS } from "@/lib/chords";
import { chordAt } from "@/lib/chord-trainer";
import ChordDiagram from "./chord-diagram";

const INITIAL = ["g-major", "d-major", "e-minor", "c-major"];

export default function ChordListeningPractice() {
  const audio = useChordRecognition();
  const [selected, setSelected] = useState(INITIAL);
  const [seed, setSeed] = useState(0);
  const [step, setStep] = useState(0);
  const [showShape, setShowShape] = useState(true);
  const [stats, setStats] = useState(EMPTY_PRACTICE_STATS);
  const [feedback, setFeedback] = useState("Start listening, then strum the shown chord once.");
  const handled = useRef(0);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const targetSlug = chordAt(selected, step, "random", seed);
  const target = CHORDS.find(chord => chord.slug === targetSlug)!;
  const detected = CHORDS.find(chord => chord.slug === audio.match?.slug);
  const active = audio.status === "listening" || audio.status === "requesting";

  useEffect(() => () => clearTimeout(advanceTimer.current), []);
  useEffect(() => {
    if (audio.status !== "listening" || !audio.match || audio.eventId === handled.current) return;
    handled.current = audio.eventId;
    const correct = audio.match.slug === targetSlug;
    setStats(value => recordPracticeAttempt(value, correct));
    if (!correct) { setFeedback(`I heard ${detected?.symbol ?? "another chord"}. Let it fade, then try ${target.symbol} again.`); return; }
    setFeedback(`${target.symbol} recognized — nice. Get ready for the next chord.`);
    clearTimeout(advanceTimer.current);
    advanceTimer.current = setTimeout(() => { setStep(value => value + 1); setFeedback("Strum the next chord once and let it ring."); }, 850);
  }, [audio.eventId, audio.match, audio.status, detected?.symbol, target.symbol, targetSlug]);

  const toggle = (slug: string) => {
    setSelected(value => value.includes(slug) ? value.length === 1 ? value : value.filter(item => item !== slug) : [...value, slug]);
    setStep(0); setSeed(value => value + 1);
  };
  const begin = () => {
    clearTimeout(advanceTimer.current); handled.current = audio.eventId; setStep(0);
    setSeed(Math.floor(Math.random() * 0x7fffffff)); setStats(EMPTY_PRACTICE_STATS);
    setFeedback("Listening. Strum the shown chord once, then let it fade before the next attempt.");
    void audio.start();
  };
  const stop = () => { clearTimeout(advanceTimer.current); audio.stop(); setFeedback("Session paused. Start listening for a new session."); };
  const skip = () => { clearTimeout(advanceTimer.current); setStats(value => recordPracticeSkip(value)); setStep(value => value + 1); setFeedback("Skipped. Strum the new target when ready."); };
  const accuracy = stats.attempts ? Math.round(stats.correct / stats.attempts * 100) : 0;

  return <main id="main" className="shell">
    <section className="intro"><p className="eyebrow">LISTEN · RECOGNIZE · REPEAT</p><h1>Make every chord <span>ring.</span></h1><p>Practice clean chord shapes with private, on-device microphone feedback.</p></section>
    <div className="recognition-grid">
      <section className="panel recognition-stage" aria-labelledby="target-chord">
        <p className="eyebrow">TARGET CHORD</p><h2 id="target-chord">{target.symbol}</h2><p>{target.name}</p>
        {showShape ? <ChordDiagram chord={target} /> : <div className="shape-hidden"><p>Shape hidden</p><button onClick={() => setShowShape(true)}>Reveal shape</button></div>}
        <p className="recognition-feedback" role="status" aria-live="polite">{feedback}</p>
        <meter min={0} max={0.08} low={0.00005} high={0.02} optimum={0.01} value={Math.min(0.08, audio.level)} aria-label="Microphone input level" />
        <p className="recognition-heard">{audio.match ? <>Heard <strong>{detected?.symbol ?? "unknown"}</strong> · {Math.round(audio.match.confidence * 100)}% match</> : audio.status === "listening" ? "Listening for a stable chord…" : "Microphone is off"}</p>
        <div className="recognition-actions"><button className="primary" onClick={active ? stop : begin}>{audio.status === "requesting" ? "Cancel" : active ? "Stop listening" : "Start listening"}</button><button disabled={!active} onClick={skip}>Skip chord</button></div>
        {audio.error && <p role="alert" className="error">{audio.error}</p>}
        {audio.inputInfo && <details><summary>Microphone details</summary><p className="muted">{audio.inputInfo}</p></details>}
        <p className="privacy">Audio is analyzed in this browser and is never uploaded or saved. Recognition is practice feedback, not a performance assessment.</p>
      </section>
      <section className="panel recognition-settings" aria-label="Session settings and results">
        <h2>Session</h2><div className="recognition-stats"><div><strong>{stats.correct}</strong><span>correct</span></div><div><strong>{accuracy}%</strong><span>accuracy</span></div><div><strong>{stats.currentStreak}</strong><span>streak</span></div><div><strong>{stats.bestStreak}</strong><span>best</span></div></div>
        <p className="muted">Attempts: {stats.attempts} · Skipped: {stats.skipped}. Results stay only in this page and reset with each new session.</p>
        <label className="shape-toggle"><input type="checkbox" checked={showShape} onChange={event => setShowShape(event.target.checked)} /> Show target chord shape</label>
        <fieldset disabled={active}><legend>Chords in this session</legend><div className="trainer-choices">{CHORDS.map(chord => <label key={chord.slug}><input type="checkbox" checked={selected.includes(chord.slug)} disabled={selected.length === 1 && selected[0] === chord.slug} onChange={() => toggle(chord.slug)} />{chord.symbol}</label>)}</div></fieldset>
        <h3>For a clearer result</h3><ul><li>Use standard tuning and strum all unmuted strings once.</li><li>Let the chord fade before the next attempt.</li><li>Keep the phone close to an unplugged electric guitar and reduce room noise.</li></ul>
        <a className="text-button" href="/chord-trainer/">Practice changes with a metronome →</a>
      </section>
    </div>
  </main>;
}
