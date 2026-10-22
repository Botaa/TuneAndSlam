"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Beat, BeatScheduler } from "./metronome";

export function useMetronome(bpm: number, accentEvery = 4) {
  const tempo = useRef(bpm);
  useEffect(() => { tempo.current = bpm; }, [bpm]);
  const [status, setStatus] = useState<"stopped" | "starting" | "playing">("stopped");
  const [beat, setBeat] = useState<number | null>(null);
  const [ordinal, setOrdinal] = useState<number | null>(null);
  const [error, setError] = useState("");
  const generation = useRef(0);
  const resources = useRef<{ context?: AudioContext; timer?: ReturnType<typeof setTimeout>; frame?: number }>({});

  const release = useCallback(() => {
    generation.current++;
    const current = resources.current;
    resources.current = {};
    clearTimeout(current.timer);
    if (current.frame !== undefined) cancelAnimationFrame(current.frame);
    if (current.context) {
      current.context.onstatechange = null;
      if (current.context.state !== "closed") void current.context.close().catch(() => {});
    }
  }, []);

  const stop = useCallback(() => {
    release();
    setStatus("stopped");
    setBeat(null);
    setOrdinal(null);
  }, [release]);

  useEffect(() => {
    const hide = () => { if (document.hidden) stop(); };
    document.addEventListener("visibilitychange", hide);
    return () => { document.removeEventListener("visibilitychange", hide); release(); };
  }, [release, stop]);

  const start = async () => {
    release();
    setBeat(null);
    setOrdinal(null);
    setError("");
    const request = generation.current;
    if (!window.AudioContext) {
      setError("This browser does not support Web Audio. Try a current browser.");
      setStatus("stopped");
      return;
    }
    setStatus("starting");
    try {
      const context = new AudioContext();
      resources.current.context = context;
      await context.resume();
      if (request !== generation.current) return;
      if (context.state !== "running") throw new Error("Audio did not start");
      context.onstatechange = () => {
        if (context.state !== "running" && request === generation.current) {
          stop();
          setError("Audio was interrupted. Press Start to resume.");
        }
      };
      const scheduler = new BeatScheduler(context.currentTime);
      const pending: Beat[] = [];
      const schedule = () => {
        if (request !== generation.current) return;
        for (const event of scheduler.schedule(context.currentTime, tempo.current)) {
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          const accented = event.ordinal % accentEvery === 0;
          oscillator.frequency.value = accented ? 1200 : 800;
          gain.gain.setValueAtTime(0, event.time);
          gain.gain.linearRampToValueAtTime(accented ? 0.3 : 0.2, event.time + 0.002);
          gain.gain.exponentialRampToValueAtTime(0.001, event.time + 0.045);
          oscillator.connect(gain);
          gain.connect(context.destination);
          oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
          oscillator.start(event.time);
          oscillator.stop(event.time + 0.05);
          pending.push(event);
        }
        resources.current.timer = setTimeout(schedule, 25);
      };
      const paint = () => {
        if (request !== generation.current) return;
        let latest: Beat | undefined;
        while (pending.length && pending[0].time <= context.currentTime) latest = pending.shift();
        if (latest) { setBeat(latest.index); setOrdinal(latest.ordinal); }
        resources.current.frame = requestAnimationFrame(paint);
      };
      schedule();
      paint();
      setStatus("playing");
    } catch {
      if (request !== generation.current) return;
      stop();
      setError("Audio could not start. Check your sound settings and try again.");
    }
  };

  return { status, beat, ordinal, error, start, stop };
}
