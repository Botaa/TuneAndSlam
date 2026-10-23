"use client";
import { useEffect, useRef, useState } from 'react';
import type { AlphaTabApi } from '@coderline/alphatab';
import { ALPHATAB_ROOT, loadAlphaTab } from '@/lib/load-alphatab';
import { buildAlphaTex, loopRange, validateTabFile } from '@/lib/interactive-tabs';

type Props = { body?: string; tuning?: string; capo?: number; active?: boolean };
export default function InteractiveTab({ body, tuning = 'standard', capo = 0, active = true }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const api = useRef<AlphaTabApi | null>(null);
  const [opened, setOpened] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState('');
  const [speed, setSpeed] = useState(1);
  const [bars, setBars] = useState<{ start: number; duration: number }[]>([]);
  const [first, setFirst] = useState(1), [last, setLast] = useState(1);
  const [loop, setLoop] = useState(false);
  const [position, setPosition] = useState(0);
  const [tracks, setTracks] = useState<{ index: number; name: string }[]>([]);
  const [track, setTrack] = useState(0);
  const [file, setFile] = useState<{ name: string; bytes: Uint8Array } | null>(null);
  const fileGeneration = useRef(0);
  useEffect(() => () => { fileGeneration.current++; }, []);
  useEffect(() => {
    if (!active) api.current?.pause();
  }, [active]);
  useEffect(() => {
    if (!opened || !host.current) return;
    let disposed = false;
    let instance: AlphaTabApi | null = null;
    setReady(false); setPlaying(false); setError(''); setSpeed(1); setLoop(false); setPosition(0); setBars([]); setTracks([]); setTrack(0);
    const hidden = () => { if (document.hidden) instance?.pause(); };
    const leave = () => instance?.stop();
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('pagehide', leave);
    void loadAlphaTab().then(library => {
      if (disposed || !host.current) return;
      instance = new library.AlphaTabApi(host.current, {
        core: { scriptFile: `${ALPHATAB_ROOT}alphaTab.min.js`, fontDirectory: `${ALPHATAB_ROOT}font/` },
        player: { enablePlayer: true, soundFont: `${ALPHATAB_ROOT}soundfont/sonivox.sf2`, scrollElement: viewport.current!, enableCursor: true, enableUserInteraction: true },
      });
      api.current = instance;
      instance.error.on(() => { if (!disposed) { instance?.stop(); setReady(false); setError('The score or audio could not load. Check the notation/file, then retry.'); } });
      instance.scoreLoaded.on(score => {
        if (disposed) return;
        setTracks(score.tracks.map(t => ({ index: t.index, name: t.name || `Track ${t.index + 1}` })));
      });
      instance.playerReady.on(() => {
        if (disposed || !instance) return;
        const timeline = instance.tickCache?.masterBars.map(bar => ({ start: bar.start, duration: bar.end - bar.start })) ?? [];
        setBars(timeline); setFirst(1); setLast(timeline.length); setReady(true);
      });
      instance.playerStateChanged.on(event => { if (!disposed) setPlaying(event.state === library.synth.PlayerState.Playing); });
      instance.playerPositionChanged.on(event => { if (!disposed) setPosition(Math.floor(event.currentTime / 1000)); });
      const score = file
        ? library.importer.ScoreLoader.loadScoreFromBytes(file.bytes)
        : library.importer.ScoreLoader.loadAlphaTex(buildAlphaTex(body ?? '', tuning, capo));
      if (!score.masterBars.length || score.masterBars.length > 500 || score.tracks.length > 16) throw new Error('Use a score with 1–500 bars and up to 16 tracks.');
      instance.renderScore(score, [0]);
    }).catch(e => { if (!disposed) { instance?.destroy(); instance = null; api.current = null; setError(e instanceof Error ? e.message : 'Could not open the player.'); } });
    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', hidden); window.removeEventListener('pagehide', leave);
      instance?.destroy(); if (api.current === instance) api.current = null;
    };
  }, [opened, attempt, body, tuning, capo, file]);
  function applyLoop() {
    try {
      const range = loopRange(bars, first, last);
      if (api.current) { api.current.pause(); api.current.playbackRange = range; api.current.isLooping = true; api.current.tickPosition = range.startTick; }
      setLoop(true); setError('');
    } catch (e) { setError((e as Error).message); }
  }
  return <section className="interactive-tab" aria-label="Interactive tab player">
    {!opened && body && <button type="button" onClick={() => setOpened(true)}>Open interactive tab & player</button>}
    <label>Open a local Guitar Pro / MusicXML file<input type="file" accept=".gp,.gp3,.gp4,.gp5,.gpx,.xml,.musicxml,.mxl" onChange={async event => {
      const selected = event.target.files?.[0]; event.target.value = ''; if (!selected) return;
      const generation = ++fileGeneration.current;
      api.current?.stop();
      try { validateTabFile(selected.name, selected.size); const bytes = new Uint8Array(await selected.arrayBuffer()); if (generation !== fileGeneration.current) return; setFile({ name: selected.name, bytes }); setOpened(true); }
      catch (e) { if (generation === fileGeneration.current) setError((e as Error).message); }
    }} /></label>
    <p className="muted">Local files stay on this device and are not submitted to the community. Maximum 5 MB. Imported scores use their own tuning and capo.</p>
    {file && <p>{file.name} {body && <button type="button" onClick={() => { fileGeneration.current++; setFile(null); }}>Return to community tab</button>}</p>}
    {error && <p className="error" role="alert">{error} {opened && <button type="button" onClick={() => setAttempt(n => n + 1)}>Retry player</button>}</p>}
    {opened && <>
      {!ready && !error && <p role="status">Loading notation and instrument sounds…</p>}
      <div className="tab-playback-controls">
        <button type="button" className="primary" disabled={!ready || !active} onClick={() => { try { if (playing) api.current?.pause(); else api.current?.play(); } catch { setError('Audio could not start. Tap Play again.'); } }}>{playing ? 'Pause' : 'Play'}</button>
        <button type="button" disabled={!ready} onClick={() => api.current?.stop()}>Stop</button>
        <label>Speed<select disabled={!ready} value={speed} onChange={e => { const value = Number(e.target.value); setSpeed(value); if (api.current) api.current.playbackSpeed = value; }}>{[.25,.5,.75,1,1.25,1.5].map(value => <option key={value} value={value}>{value * 100}%</option>)}</select></label>
        <span>{Math.floor(position / 60)}:{String(position % 60).padStart(2, '0')}</span>
        {tracks.length > 1 && <label>Visible track<select value={track} disabled={!ready} onChange={e => { const index = Number(e.target.value); setTrack(index); const selected = api.current?.score?.tracks[index]; if (selected) api.current?.renderTracks([selected]); }}>{tracks.map(t => <option key={t.index} value={t.index}>{t.name}</option>)}</select></label>}
      </div>
      <div className="tab-loop-controls"><label>From playback bar<input type="number" min={1} max={bars.length || 1} value={first} onChange={e => setFirst(Number(e.target.value))} /></label><label>To playback bar<input type="number" min={first} max={bars.length || 1} value={last} onChange={e => setLast(Number(e.target.value))} /></label><button type="button" disabled={!ready || !bars.length} onClick={applyLoop}>Loop selected bars</button><button type="button" disabled={!ready} onClick={() => { if (api.current) { api.current.isLooping = false; api.current.playbackRange = null; } setLoop(false); }}>Clear range / loop</button></div>
      <p className="muted">{loop ? 'Loop enabled. ' : ''}Click a note to seek; drag across notes to select a playback range. Repeats count as separate playback bars. Track selection changes the display; all tracks remain audible.</p>
    </>}
    <div className="tab-score-viewport" ref={viewport}><div ref={host} /></div>
  </section>;
}
