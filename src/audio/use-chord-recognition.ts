"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChordMatch, ChordMatchSmoother, recognizeChord } from "./chord-recognition";
import { signalRms } from "./pitch";

type Status = "off" | "requesting" | "listening" | "error";

export function useChordRecognition() {
  const [status, setStatus] = useState<Status>("off");
  const [error, setError] = useState("");
  const [match, setMatch] = useState<ChordMatch | null>(null);
  const [eventId, setEventId] = useState(0);
  const [level, setLevel] = useState(0);
  const [inputInfo, setInputInfo] = useState("");
  const generation = useRef(0);
  const stableSlug = useRef<string | null>(null);
  const resources = useRef<{ stream?: MediaStream; context?: AudioContext; timer?: ReturnType<typeof setTimeout> }>({});

  const release = useCallback(() => {
    generation.current++;
    const current = resources.current;
    resources.current = {};
    clearTimeout(current.timer);
    current.stream?.getTracks().forEach(track => { track.onended = null; track.stop(); });
    if (current.context) {
      current.context.onstatechange = null;
      if (current.context.state !== "closed") void current.context.close().catch(() => {});
    }
  }, []);

  const stop = useCallback(() => {
    release(); stableSlug.current = null; setMatch(null); setLevel(0); setStatus("off");
  }, [release]);

  useEffect(() => {
    const hidden = () => { if (document.hidden) stop(); };
    document.addEventListener("visibilitychange", hidden);
    return () => { document.removeEventListener("visibilitychange", hidden); release(); };
  }, [release, stop]);

  const start = async () => {
    release(); stableSlug.current = null; setMatch(null); setLevel(0); setError(""); setInputInfo("");
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || !window.AudioContext) {
      setError("Chord listening needs HTTPS (or localhost), microphone access and Web Audio support."); setStatus("error"); return;
    }
    const request = generation.current;
    setStatus("requesting");
    try {
      const context = new AudioContext();
      resources.current.context = context;
      await context.resume();
      if (request !== generation.current) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (request !== generation.current) { stream.getTracks().forEach(track => track.stop()); return; }
      resources.current.stream = stream;
      const track = stream.getAudioTracks()[0];
      if (!track || track.readyState !== "live") throw new Error("No live audio track");
      const settings = track.getSettings();
      setInputInfo(`${track.label || "Default microphone"} · Noise suppression: ${String(settings.noiseSuppression ?? "not reported")} · Automatic gain: ${String(settings.autoGainControl ?? "not reported")} · ${context.sampleRate} Hz`);
      track.onended = () => { stop(); setError("The microphone disconnected. Start listening again after reconnecting it."); };
      const analyser = context.createAnalyser();
      analyser.fftSize = context.sampleRate > 48000 ? 16384 : 8192;
      context.createMediaStreamSource(stream).connect(analyser);
      const silent = context.createGain(); silent.gain.value = 0; analyser.connect(silent); silent.connect(context.destination);
      await context.resume();
      if (request !== generation.current) return;
      if (context.state !== "running") throw new Error("Audio processing is not running");
      context.onstatechange = () => { if (request === generation.current && context.state !== "running") { stop(); setError("Audio processing was interrupted. Start listening again."); } };
      const samples = new Float32Array(analyser.fftSize);
      const smoother = new ChordMatchSmoother();
      let misses = 0;
      setStatus("listening");
      const tick = () => {
        if (request !== generation.current) return;
        analyser.getFloatTimeDomainData(samples);
        setLevel(track.muted ? 0 : signalRms(samples));
        const candidate = track.muted ? null : recognizeChord(samples, context.sampleRate);
        const stable = smoother.push(candidate);
        if (!candidate) {
          if (++misses >= 2) { stableSlug.current = null; setMatch(null); }
        } else misses = 0;
        if (stable) {
          if (stableSlug.current !== stable.slug) { stableSlug.current = stable.slug; setEventId(value => value + 1); }
          setMatch(stable);
        }
        resources.current.timer = setTimeout(tick, 110);
      };
      tick();
    } catch (cause) {
      if (request !== generation.current) return;
      release(); setMatch(null); setLevel(0); setStatus("error");
      const name = cause instanceof DOMException ? cause.name : "";
      setError(name === "NotAllowedError" ? "Microphone permission was denied. Allow it in site settings and try again."
        : name === "NotFoundError" ? "No microphone was found. Connect one and try again."
        : "The microphone could not start. Close other audio apps and try again.");
    }
  };

  return { status, error, match, eventId, level, inputInfo, start, stop };
}
