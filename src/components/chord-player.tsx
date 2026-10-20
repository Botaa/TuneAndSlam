"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { midiToFrequency } from "@/lib/music";

export default function ChordPlayer({ notes, name }: { notes: number[]; name: string }) {
  const active = useRef<AudioContext | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [status, setStatus] = useState<"stopped" | "starting" | "playing">("stopped");
  const [error, setError] = useState("");
  const release = useCallback(() => {
    clearTimeout(timer.current);
    const context = active.current;
    active.current = null;
    if (context) {
      context.onstatechange = null;
      if (context.state !== "closed") void context.close().catch(() => {});
    }
  }, []);
  const stop = useCallback(() => { release(); setStatus("stopped"); }, [release]);
  useEffect(() => {
    const hide = () => { if (document.hidden) stop(); };
    document.addEventListener("visibilitychange", hide);
    return () => { document.removeEventListener("visibilitychange", hide); release(); };
  }, [release, stop]);

  const play = async () => {
    release();
    setError("");
    setStatus("starting");
    let context: AudioContext | undefined;
    try {
      context = new AudioContext();
      active.current = context;
      await context.resume();
      if (active.current !== context) return;
      if (context.state !== "running") throw new Error("Audio interrupted");
      context.onstatechange = () => { if (context?.state !== "running") stop(); };
      const now = context.currentTime + 0.03;
      notes.forEach((midi, index) => {
        const oscillator = context!.createOscillator();
        const gain = context!.createGain();
        const start = now + index * 0.055;
        oscillator.type = "triangle";
        oscillator.frequency.value = midiToFrequency(midi);
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.35 / notes.length, start + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.8);
        oscillator.connect(gain);
        gain.connect(context!.destination);
        oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
        oscillator.start(start);
        oscillator.stop(start + 1.85);
      });
      setStatus("playing");
      timer.current = setTimeout(stop, (0.03 + (notes.length - 1) * 0.055 + 1.9) * 1000);
    } catch {
      if (context && active.current !== context) return;
      stop();
      setError("Audio could not start. Check your sound settings and try again.");
    }
  };
  return <div className="chord-player">
    <button className="primary" onClick={status === "stopped" ? play : stop}>
      {status === "stopped" ? `Play ${name}` : status === "starting" ? "Cancel" : "Stop playback"}
    </button>
    <p className="muted">Synthesized reference strum · standard tuning · A4 = 440 Hz</p>
    {error && <p className="error" role="alert">{error}</p>}
  </div>;
}
