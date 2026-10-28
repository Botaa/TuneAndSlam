"use client";

import { useRef, useState } from "react";
import { clampBpm, MAX_BPM, MIN_BPM, TapTempo } from "@/audio/metronome";
import { useMetronome } from "@/audio/use-metronome";

export default function Metronome() {
  const [bpm, setBpm] = useState(120);
  const [beatsPerBar, setBeatsPerBar] = useState(4);
  const [input, setInput] = useState("120");
  const [tapMessage, setTapMessage] = useState("Tap at least twice to set your tempo.");
  const taps = useRef(new TapTempo());
  const audio = useMetronome(bpm, beatsPerBar);
  const changeTempo = (value: number) => {
    const next = clampBpm(value);
    setBpm(next);
    setInput(String(next));
  };
  const commitInput = () => changeTempo(input.trim() ? Number(input) : bpm);

  return <main id="main" className="shell">
    <section className="intro">
      <p className="eyebrow">FIND YOUR RHYTHM</p>
      <h1>Keep the <span>beat.</span></h1>
      <p>A steady pulse for your next riff. Set your pace and play.</p>
    </section>
    <section className="panel metronome-panel" aria-label="Metronome">
      <div className="section-line"><span className="eyebrow">{beatsPerBar}/4 TIME</span><span>Accented first beat</span></div>
      <label className="meter-control" htmlFor="time-signature">Time signature
        <select id="time-signature" value={beatsPerBar} disabled={audio.status !== "stopped"}
          aria-describedby="meter-help" onChange={(event) => setBeatsPerBar(Number(event.target.value))}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((beats) => <option key={beats} value={beats}>{beats}/4</option>)}
        </select>
      </label>
      <p id="meter-help" className="metronome-status">Quarter-note beats per bar. Stop playback to change the time signature.</p>
      <div className="tempo-controls">
        <button className="tempo-step" aria-label="Decrease tempo" disabled={bpm <= MIN_BPM} onClick={() => changeTempo(bpm - 1)}>−</button>
        <label className="tempo-value"><span className="sr-only">Tempo in BPM</span>
          <input type="number" min={MIN_BPM} max={MAX_BPM} step={1} inputMode="numeric"
            value={input} onChange={(event) => {
              setInput(event.target.value);
              const value = Number(event.target.value);
              if (event.target.value && Number.isInteger(value) && value >= MIN_BPM && value <= MAX_BPM) setBpm(value);
            }} onBlur={commitInput} onKeyDown={(event) => { if (event.key === "Enter") commitInput(); }} />
          <span aria-hidden="true">BPM</span>
        </label>
        <button className="tempo-step" aria-label="Increase tempo" disabled={bpm >= MAX_BPM} onClick={() => changeTempo(bpm + 1)}>+</button>
      </div>
      <label className="sr-only" htmlFor="tempo-slider">Tempo slider</label>
      <input id="tempo-slider" className="tempo-slider" type="range" min={MIN_BPM} max={MAX_BPM}
        value={bpm} onChange={(event) => changeTempo(Number(event.target.value))} />
      <div className="section-line"><span>40 BPM</span><span>240 BPM</span></div>
      <div className="beat-dots" aria-label={`${beatsPerBar} ${beatsPerBar === 1 ? "beat" : "beats"} per bar`}>
        {Array.from({ length: beatsPerBar }, (_, index) => <span key={index} className={`beat-dot ${index === 0 ? "accent-beat" : ""} ${audio.beat === index ? "current-beat" : ""}`}
          aria-label={`Beat ${index + 1}${index === 0 ? ", accented" : ""}${audio.beat === index ? ", current" : ""}`}>{index + 1}</span>)}
      </div>
      <p className="metronome-status" role="status">{audio.status === "playing" ? `Playing at ${bpm} BPM` : audio.status === "starting" ? "Starting audio…" : "Ready when you are"}</p>
      <button className="primary mic-button" onClick={audio.status === "stopped" ? audio.start : audio.stop}>
        {audio.status === "playing" ? "Stop metronome" : audio.status === "starting" ? "Cancel" : "Start metronome"}
      </button>
      <button className="secondary tap-button" onClick={() => {
        const value = taps.current.tap(performance.now());
        if (value !== null) { changeTempo(value); setTapMessage(`Tempo set to ${value} BPM. Keep tapping to refine it.`); }
        else setTapMessage("Tap again to set your tempo.");
      }}>Tap tempo</button>
      <p className="tap-message" aria-live="polite">{tapMessage}</p>
      {audio.error && <p className="error" role="alert">{audio.error}</p>}
      <p className="privacy">No microphone needed. Playback stops when you leave or hide this page.</p>
    </section>
    <section className="tips" aria-label="Practice tips">
      <div><span>01</span><h3>Start slow</h3><p>Choose a comfortable tempo and make every note count.</p></div>
      <div><span>02</span><h3>Feel the one</h3><p>The higher click marks the first quarter-note beat of each bar.</p></div>
      <div><span>03</span><h3>Build your pace</h3><p>Adjust the tempo while playing, or tap along to a rhythm.</p></div>
    </section>
  </main>;
}
