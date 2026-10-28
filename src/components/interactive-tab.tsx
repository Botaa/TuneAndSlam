"use client";
import { useEffect, useRef, useState } from 'react';
import type { AlphaTabApi } from '@coderline/alphatab';
import { ALPHATAB_ROOT, alphaTabScriptUrl, loadAlphaTab } from '@/lib/load-alphatab';
import { buildAlphaTex, loopRange, validateTabFile } from '@/lib/interactive-tabs';

type Props = { body?: string; tuning?: string; capo?: number; active?: boolean };
export default function InteractiveTab({ body, tuning = 'standard', capo = 0, active = true }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const api = useRef<AlphaTabApi | null>(null);
  const [opened, setOpened] = useState(!!body);
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState(false);
  const [scoreReady, setScoreReady] = useState(false);
  const [selection, setSelection] = useState(false);
  const [currentBar, setCurrentBar] = useState(1);
  const [title, setTitle] = useState('Practice tab');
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
    let timeline: { start: number; duration: number }[] = [];
    const timeout = window.setTimeout(() => {
      if (!disposed) setError('Loading took too long. You can retry the player or choose another file.');
    }, 30000);
    setScoreReady(false); setSelection(false); setCurrentBar(1);
    setReady(false); setPlaying(false); setError(''); setSpeed(1); setLoop(false); setPosition(0); setBars([]); setTracks([]); setTrack(0);
    const hidden = () => { if (document.hidden) instance?.pause(); };
    const leave = () => instance?.stop();
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('pagehide', leave);
    void loadAlphaTab().then(library => {
      if (disposed || !host.current) return;
      instance = new library.AlphaTabApi(host.current, {
        core: { scriptFile: alphaTabScriptUrl(window.location.href), fontDirectory: `${ALPHATAB_ROOT}font/` },
        display: { staveProfile: library.StaveProfile.Tab, scale: 1.05, resources: {
          mainGlyphColor: '#e4e4e7', secondaryGlyphColor: '#a1a1aa', staffLineColor: '#616167',
          barSeparatorColor: '#77777f', barNumberColor: '#a6a6b0', scoreInfoColor: '#e4e4e7',
        } },
        player: { enablePlayer: true, soundFont: `${ALPHATAB_ROOT}soundfont/sonivox.sf2`, scrollElement: viewport.current!, enableCursor: true, enableUserInteraction: true },
      });
      api.current = instance;
      instance.error.on(() => { if (!disposed) { clearTimeout(timeout); instance?.stop(); setReady(false); setError('The score or audio could not load. Check the notation/file, then retry.'); } });
      instance.scoreLoaded.on(score => {
        if (disposed) return;
        setTracks(score.tracks.map(t => ({ index: t.index, name: t.name || `Track ${t.index + 1}` })));
        setTitle(score.title || file?.name || 'Practice tab');
      });
      instance.renderFinished.on(() => { if (!disposed) setScoreReady(true); });
      instance.midiLoaded.on(() => {
        if (disposed || !instance) return;
        timeline = instance.tickCache?.masterBars.map(bar => ({ start: bar.start, duration: bar.end - bar.start })) ?? [];
        setBars(timeline); setFirst(1); setLast(timeline.length);
      });
      instance.playerReady.on(() => {
        if (disposed || !instance) return;
        clearTimeout(timeout); setReady(true); setError('');
      });
      instance.playbackRangeChanged.on(event => { if (!disposed) setSelection(!!event.playbackRange); });
      instance.playerStateChanged.on(event => { if (!disposed) setPlaying(event.state === library.synth.PlayerState.Playing); });
      instance.playerPositionChanged.on(event => {
        if (disposed) return;
        setPosition(Math.floor(event.currentTime / 1000));
        const index = timeline.findIndex(bar => event.currentTick >= bar.start && event.currentTick < bar.start + bar.duration);
        if (index >= 0) setCurrentBar(index + 1);
      });
      const score = file
        ? library.importer.ScoreLoader.loadScoreFromBytes(file.bytes)
        : library.importer.ScoreLoader.loadAlphaTex(buildAlphaTex(body ?? '', tuning, capo));
      if (!score.masterBars.length || score.masterBars.length > 500 || score.tracks.length > 16) throw new Error('Use a score with 1–500 bars and up to 16 tracks.');
      instance.renderScore(score, [0]);
    }).catch(e => { if (!disposed) { clearTimeout(timeout); instance?.destroy(); instance = null; api.current = null; setError(e instanceof Error ? e.message : 'Could not open the player.'); } });
    return () => {
      disposed = true;
      clearTimeout(timeout);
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
  function loopSelection() {
    const player = api.current;
    if (!player?.playbackRange) return;
    player.pause(); player.isLooping = true; player.tickPosition = player.playbackRange.startTick;
    setLoop(true); setError('');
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
    {file && <p>{file.name} {body && <button type="button" onClick={() => { fileGeneration.current++; setFile(null); }}>Return to original tab</button>}</p>}
    {error && <p className="error" role="alert">{error} {opened && <button type="button" onClick={() => setAttempt(n => n + 1)}>Retry player</button>}</p>}
    {opened && <>
      <div className="tab-player-heading"><div><p className="eyebrow">TAB & PLAYBACK</p><h3>{title}</h3></div><span>{bars.length ? `Bar ${currentBar} / ${bars.length}` : 'Preparing score'}</span></div>
      {!ready && !error && <p role="status">{scoreReady ? 'Notation ready. Loading instrument sounds…' : 'Loading notation…'}</p>}
      <div className="tab-player-toolbar"><div className="tab-playback-controls">
        <button type="button" className="primary" disabled={!ready || !active} onClick={() => { try { if (playing) api.current?.pause(); else api.current?.play(); } catch { setError('Audio could not start. Tap Play again.'); } }}>{playing ? 'Pause' : 'Play'}</button>
        <button type="button" disabled={!ready} onClick={() => api.current?.stop()}>Stop</button>
        <label>Speed<select disabled={!ready} value={speed} onChange={e => { const value = Number(e.target.value); setSpeed(value); if (api.current) api.current.playbackSpeed = value; }}>{[.25,.5,.6,.7,.75,.8,.9,1,1.1,1.25,1.5,2].map(value => <option key={value} value={value}>{Math.round(value * 100)}%</option>)}</select></label>
        <span>{Math.floor(position / 60)}:{String(position % 60).padStart(2, '0')}</span>
        {tracks.length > 1 && <label>Visible track<select value={track} disabled={!scoreReady} onChange={e => { const index = Number(e.target.value); setTrack(index); const selected = api.current?.score?.tracks[index]; if (selected) api.current?.renderTracks([selected]); }}>{tracks.map(t => <option key={t.index} value={t.index}>{t.name}</option>)}</select></label>}
      </div>
      <div className="tab-loop-controls">
        <label>Loop start · bar<input type="number" disabled={!bars.length} min={1} max={bars.length || 1} value={first} onChange={e => setFirst(Number(e.target.value))} /></label>
        <button type="button" disabled={!ready} onClick={() => { setFirst(currentBar); setLast(end => Math.max(end, currentBar)); }}>Start here</button>
        <label>Loop end · bar<input type="number" disabled={!bars.length} min={first} max={bars.length || 1} value={last} onChange={e => setLast(Number(e.target.value))} /></label>
        <button type="button" disabled={!ready} onClick={() => { setLast(currentBar); setFirst(start => Math.min(start, currentBar)); }}>End here</button>
        <button type="button" aria-pressed={loop} disabled={!ready || !bars.length} onClick={applyLoop}>Loop selected bars</button>
        <button type="button" disabled={!ready || !selection} onClick={loopSelection}>Loop note selection</button>
        <button type="button" disabled={!ready} onClick={() => { if (api.current) { api.current.isLooping = false; api.current.playbackRange = null; } setLoop(false); }}>Clear loop</button>
      </div></div>
      <p className="muted" role="status">{loop ? 'Loop enabled — press Play to repeat the highlighted section. ' : 'Choose start and end bars, then enable the loop. '}Click a note to seek or drag across notes for a precise selection. Repeats count as separate playback bars. All tracks remain audible.</p>
    </>}
    <div className="tab-score-viewport" ref={viewport} hidden={!opened}><div ref={host} /></div>
  </section>;
}
