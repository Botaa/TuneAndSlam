"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useMicrophone } from "@/audio/use-microphone";
import { MIN_SIGNAL_RMS } from "@/audio/pitch";
import { centsOff, frequencyToMidi, midiToFrequency, midiToNote, nearestString, noteToMidi } from "@/lib/music";
import { EMPTY_SAVED, MAX_CUSTOM_TUNINGS, parseSavedTunings, SavedTunings, saveTunings, STORAGE_KEY } from "@/lib/storage";
import { normalizeNote, PRESETS, Tuning, validateTuning } from "@/lib/tunings";
import { artistFor, Song, songPath, tuningFor } from "@/lib/songs";
import { resolveTunerLink } from "@/lib/tuner-link";
import FavoriteButton from "./favorite-button";

export default function Tuner({ initialTuningId }: { initialTuningId?: string }) {
  const [saved, setSaved] = useState<SavedTunings>({ ...EMPTY_SAVED, selectedId: initialTuningId ?? EMPTY_SAVED.selectedId });
  const [ready, setReady] = useState(false);
  const [storageMessage, setStorageMessage] = useState("");
  const [song, setSong] = useState<Song | undefined>(undefined);
  const [linkMessage, setLinkMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [mode, setMode] = useState<"guitar" | "chromatic">("guitar");
  const [manual, setManual] = useState<number | null>(null);
  const [completed, setCompleted] = useState<number[]>([]);
  const [draft, setDraft] = useState<Tuning | null>(null);
  const [formError, setFormError] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [session, setSession] = useState(0);
  const editorName = useRef<HTMLInputElement>(null);
  const mic = useMicrophone();
  const tunings = [...PRESETS, ...saved.custom];
  const tuning = tunings.find((item) => item.id === saved.selectedId) ?? PRESETS[0];

  useEffect(() => {
    let stored = EMPTY_SAVED;
    try {
      stored = parseSavedTunings(localStorage.getItem(STORAGE_KEY));
    }
    catch { setStorageMessage("Saved tunings could not be read. You can still tune. Saving a change will try to replace the stored data."); }
    const resolved = resolveTunerLink(window.location.search, stored, initialTuningId);
    setSaved(resolved.saved);
    setSong(resolved.song);
    setLinkMessage(resolved.message);
    setReady(true);
  }, [initialTuningId]);

  useEffect(() => { if (draft) editorName.current?.focus(); }, [draft?.id]); // Focus only when opening an editor.

  const persist = (next: SavedTunings, message = "") => {
    setSaved(next);
    setNotice(message);
    try {
      saveTunings(localStorage, next);
      setStorageMessage("");
    } catch {
      setStorageMessage("Changes work for this visit, but could not be saved on this device. Check browser storage settings before closing this page.");
    }
  };

  const resetProgress = () => { setSession((value) => value + 1); setCompleted([]); };
  const choose = (id: string) => {
    persist({ ...saved, selectedId: id });
    setManual(null);
    resetProgress();
    setDeleteId(null);
  };

  const frequency = mic.frequency;
  const stringIndex = manual ?? (frequency ? nearestString(frequency, tuning.notes) : null);
  const targetMidi = mode === "chromatic"
    ? (frequency ? Math.round(frequencyToMidi(frequency)) : null)
    : (stringIndex === null ? null : noteToMidi(tuning.notes[stringIndex]));
  const targetName = mode === "guitar" && stringIndex !== null
    ? tuning.notes[stringIndex] : targetMidi === null ? "—" : midiToNote(targetMidi);
  const targetFrequency = targetMidi === null ? null : midiToFrequency(targetMidi);
  const cents = frequency && targetFrequency ? centsOff(frequency, targetFrequency) : null;
  const inTune = cents !== null && Math.abs(cents) <= 5;
  const direction = cents === null ? "Pluck one open string" : inTune ? "In tune" : cents < 0 ? "Flat · tighten the string" : "Sharp · loosen the string";

  useEffect(() => {
    if (mode !== "guitar" || stringIndex === null || !inTune || mic.status !== "listening") return;
    const timer = setTimeout(() => {
      setCompleted((previous) => previous.includes(stringIndex) ? previous : [...previous, stringIndex]);
    }, 600);
    return () => clearTimeout(timer);
  }, [inTune, stringIndex, mode, mic.status, session]);

  const openEditor = (existing?: Tuning) => {
    setDraft(existing ? { ...existing, notes: [...existing.notes] } : { id: "", name: "", notes: [...tuning.notes] });
    setFormError("");
    setNotice("");
  };

  const submitTuning = (event: FormEvent) => {
    event.preventDefault();
    if (!draft) return;
    const problem = validateTuning(draft.name, draft.notes);
    if (problem) { setFormError(problem); return; }
    if (tunings.some((item) => item.id !== draft.id && item.name.toLowerCase() === draft.name.trim().toLowerCase())) {
      setFormError("A tuning with this name already exists. Choose another name.");
      return;
    }
    if (!draft.id && saved.custom.length >= MAX_CUSTOM_TUNINGS) {
      setFormError(`You can save up to ${MAX_CUSTOM_TUNINGS} custom tunings. Delete one to make room.`);
      return;
    }
    const item = { ...draft, id: draft.id || `custom-${crypto.randomUUID()}`, name: draft.name.trim(), notes: draft.notes.map(normalizeNote) };
    const custom = draft.id ? saved.custom.map((old) => old.id === item.id ? item : old) : [...saved.custom, item];
    persist({ custom, selectedId: item.id }, `${item.name} is ready to use.`);
    setManual(null);
    resetProgress();
    setDraft(null);
  };

  const removeTuning = (id: string) => {
    const isSelected = saved.selectedId === id;
    persist({ custom: saved.custom.filter((item) => item.id !== id), selectedId: isSelected ? "standard" : saved.selectedId }, "Custom tuning deleted.");
    if (isSelected) { setManual(null); resetProgress(); }
    if (draft?.id === id) setDraft(null);
    setDeleteId(null);
  };

  return (
    <main id="main" className="shell">
      <section className="intro">
        <p className="eyebrow">YOUR SOUND STARTS HERE</p>
        <h1>Find your <span>tune.</span></h1>
        <p>A precise guitar tuner. Six classic tunings. Your own possibilities.</p>
      </section>

      {linkMessage && <p className="error" role="status">{linkMessage}</p>}
      {song && <section className="panel song-tuner-context" aria-label="Tune for this song">
        <p className="eyebrow">TUNE FOR THIS SONG</p>
        <h2>{song.title} · {artistFor(song).name}</h2>
        <p>{song.version} · {tuningFor(song).name}</p>
        <p className="muted">Tune the open strings without a capo.
          {song.capo === null ? " Capo placement has not been verified for this entry." : song.capo > 0 ? ` Then place the capo at fret ${song.capo}.` : " This arrangement uses no capo."}</p>
        {(tuning.id !== song.tuningId || mode !== "guitar") && <p className="notice" role="status">
          You changed the song setup. <button className="text-button" onClick={() => { choose(song.tuningId); setMode("guitar"); }}>Restore {tuningFor(song).name} for this song</button>
        </p>}
        <a className="text-button" href={songPath(song)}>Back to song details →</a>
      </section>}

      <div className="workspace">
        <section className="panel tuner-panel" aria-label="Guitar tuner">
          <div className="panel-top">
            <div className="segmented" aria-label="Tuner mode">
              {(["guitar", "chromatic"] as const).map((value) => (
                <button key={value} aria-pressed={mode === value} onClick={() => { setMode(value); resetProgress(); }}>{value === "guitar" ? "Guitar" : "Chromatic"}</button>
              ))}
            </div>
            <span className={`mic-status ${mic.status === "listening" ? "live" : ""}`}>
              <span aria-hidden="true">●</span> {mic.status === "listening" ? "Listening" : mic.status === "requesting" ? "Waiting for mic" : "Mic off"}
            </span>
          </div>

          <div className={`readout ${inTune ? "in-tune" : ""}`}>
            <p className="eyebrow">{mode === "guitar" ? tuning.name : "CHROMATIC · A4 = 440 HZ"}</p>
            <div className="note">{targetName}</div>
            <p className="frequency">{frequency ? `${frequency.toFixed(2)} Hz` : "— Hz"}</p>
            <div className="meter" role="meter" aria-label="Pitch offset in cents" aria-valuemin={-50} aria-valuemax={50}
              aria-valuenow={cents === null ? 0 : Math.max(-50, Math.min(50, Math.round(cents)))}
              aria-valuetext={cents === null ? "No pitch detected" : `${Math.round(cents)} cents. ${direction}`}>
              <div className="meter-track"><span className="sweet-spot" /><span className="center-line" />
                {cents !== null && <span className="needle" style={{ left: `${50 + Math.max(-50, Math.min(50, cents))}%` }} />}
              </div>
              <div className="meter-labels"><span>−50</span><span>−25</span><span>0</span><span>+25</span><span>+50</span></div>
            </div>
            <p className="direction">{direction}</p>
            <p className="cents">{cents === null ? "Let each note ring clearly" : `${cents > 0 ? "+" : ""}${Math.round(cents)} cents`}
              {targetFrequency && <span> · target {targetFrequency.toFixed(2)} Hz</span>}</p>
          </div>

          {mode === "guitar" && <div className="strings-area">
            <div className="section-line">
              <span>6th → 1st string</span>
              <button className="text-button" aria-pressed={manual === null} onClick={() => setManual(null)}>
                {manual === null ? "✓ Auto select" : "Use auto select"}
              </button>
            </div>
            <div className="strings">
              {tuning.notes.map((note, index) => (
                <button key={index} className={`string ${stringIndex === index ? "selected" : ""}`}
                  aria-label={`String ${6 - index}: ${note}${completed.includes(index) ? ", tuned this session" : ""}`}
                  aria-pressed={manual === index} onClick={() => setManual(index)}>
                  <span className="string-number">{6 - index}</span><strong>{note}</strong>
                  <span className={completed.includes(index) ? "done" : "string-mark"}>{completed.includes(index) ? "✓" : "—"}</span>
                </button>
              ))}
            </div>
            <div className="section-line progress-line">
              <span aria-live="polite">{completed.length}/6 strings tuned this session</span>
              <button className="text-button" onClick={resetProgress}>Reset</button>
            </div>
          </div>}

          <button className="primary mic-button" disabled={!ready} onClick={mic.status === "requesting" || mic.status === "listening" ? mic.stop : mic.start}>
            {mic.status === "requesting" ? "Cancel microphone request" : mic.status === "listening" ? "Stop microphone" : "Start microphone"}
          </button>
          <div aria-live="polite">{mic.error && <p className="error">{mic.error}</p>}</div>
          {mic.status === "listening" && <div className="input-monitor">
            <label htmlFor="input-level">Microphone input</label>
            <meter id="input-level" min={0} max={100}
              value={Math.max(0, Math.min(100, (20 * Math.log10(Math.max(mic.level, 10 ** (-110 / 20))) + 110) / 1.1))} />
            <p>{mic.muted ? "The microphone is temporarily muted by your device. Close other audio apps and restart the microphone."
              : mic.level < 0.000001 ? "No input signal. Try speaking or plucking nearby. If the meter stays empty, restart the microphone and check Safari’s microphone permission."
              : mic.level < MIN_SIGNAL_RMS ? "Very quiet input. Move the phone closer to the guitar."
              : frequency ? "Pitch detected." : mic.candidate ? "Pitch heard. Hold the note while it settles." : "Sound received, but no clear pitch yet. Mute the other strings and pluck one string."}</p>
            <details><summary>Microphone details</summary><p>{mic.inputInfo}</p>
              <p>Input level: {mic.level > 0 ? `${(20 * Math.log10(mic.level)).toFixed(0)} dBFS` : "silent"}. Detected candidate: {mic.candidate ? `${mic.candidate.toFixed(1)} Hz` : "none"}.</p>
            </details>
          </div>}
          <p className="privacy">Audio stays on your device. No recording. No account.</p>
        </section>

        <aside className="panel presets-panel" id="tunings" aria-label="Tuning library">
          <p className="eyebrow">MAKE IT YOURS</p>
          <h2>Tuning library</h2>
          {PRESETS.some(p => p.id === tuning.id) && <FavoriteButton kind="tuning" target={tuning.id} />}
          <p className="muted">Pick your starting point.</p>
          <div className="preset-list">
            {PRESETS.map((item) => <button key={item.id} className={`preset ${tuning.id === item.id ? "active" : ""}`}
              disabled={!ready} aria-pressed={tuning.id === item.id} onClick={() => choose(item.id)}>
              <span><strong>{item.name}</strong><small>{item.notes.join(" · ")}</small></span>
              <span className="preset-check" aria-hidden="true">{tuning.id === item.id ? "●" : "○"}</span>
            </button>)}
          </div>
          <div className="custom-heading"><h3>Your tunings</h3><span>{saved.custom.length}</span></div>
          {saved.custom.length === 0 && <p className="muted custom-empty">Something different in mind?<br />Save a six-string tuning of your own.</p>}
          {saved.custom.map((item) => <div className="custom-item" key={item.id}>
            <button className={`preset ${tuning.id === item.id ? "active" : ""}`} aria-pressed={tuning.id === item.id} onClick={() => choose(item.id)}>
              <span><strong>{item.name}</strong><small>{item.notes.join(" · ")}</small></span>
              <span className="preset-check" aria-hidden="true">{tuning.id === item.id ? "●" : "○"}</span>
            </button>
            <div className="custom-actions">
              <button className="text-button" onClick={() => openEditor(item)} aria-label={`Edit ${item.name}`}>Edit</button>
              <button className="text-button" onClick={() => setDeleteId(item.id)} aria-label={`Delete ${item.name}`}>Delete</button>
            </div>
            {deleteId === item.id && <div className="delete-confirm">
              <p>Delete “{item.name}” from this device?</p>
              <button onClick={() => removeTuning(item.id)}>Delete tuning</button>
              <button onClick={() => setDeleteId(null)}>Keep it</button>
            </div>}
          </div>)}
          <button className="secondary add-button" disabled={!ready || saved.custom.length >= MAX_CUSTOM_TUNINGS} onClick={() => openEditor()}>+ Create custom tuning</button>
          <p className="local-note">Saved in this browser. Clearing site data removes your custom tunings.</p>
        </aside>
      </div>

      <div aria-live="polite">{notice && <p className="notice">{notice}</p>}</div>
      <div role="status">{storageMessage && <p className="error">{storageMessage}</p>}</div>

      {draft && <section className="panel editor" aria-labelledby="editor-title">
        <p className="eyebrow">YOUR GUITAR, YOUR RULES</p>
        <h2 id="editor-title">{draft.id ? "Edit tuning" : "Create a custom tuning"}</h2>
        <p className="muted">Enter each open-string note with its octave, from thickest to thinnest. Sharps (#) and flats (b) both work. Range: E1–E6.</p>
        <form onSubmit={submitTuning}>
          <label className="name-label">Tuning name
            <input ref={editorName} value={draft.name} maxLength={40} placeholder="e.g. My open tuning" required
              onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
          </label>
          <div className="note-inputs">
            {draft.notes.map((note, index) => <label key={index}>String {6 - index}
              <input aria-label={`String ${6 - index} note`} value={note} maxLength={5} required autoCapitalize="off" spellCheck={false}
                onChange={(event) => setDraft({ ...draft, notes: draft.notes.map((old, at) => at === index ? event.target.value : old) })} />
            </label>)}
          </div>
          {formError && <p className="error" role="alert">{formError}</p>}
          <div className="form-actions"><button className="primary" type="submit">Save & use tuning</button>
            <button className="secondary" type="button" onClick={() => setDraft(null)}>Cancel</button></div>
        </form>
      </section>}

      <section className="tips" aria-label="Tuning tips">
        <div><span>01</span><h3>Let it ring</h3><p>Pluck one open string at a time. Keep the other strings quiet.</p></div>
        <div><span>02</span><h3>Follow the needle</h3><p>Flat? Tighten gently. Sharp? Loosen, then tune up to the target.</p></div>
        <div><span>03</span><h3>Take control</h3><p>Tap a string to lock its target, especially when changing tunings.</p></div>
      </section>
    </main>
  );
}
