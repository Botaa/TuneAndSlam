"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { detectPitch, PitchSmoother, signalRms } from "./pitch";

type Status = "off" | "requesting" | "listening" | "error";

export function useMicrophone() {
  const [status, setStatus] = useState<Status>("off");
  const [error, setError] = useState("");
  const [frequency, setFrequency] = useState<number | null>(null);
  const [tracking, setTracking] = useState(false);
  const [level, setLevel] = useState(0);
  const [muted, setMuted] = useState(false);
  const [inputInfo, setInputInfo] = useState("");
  const [candidate, setCandidate] = useState<number | null>(null);
  const generation = useRef(0);
  const resources = useRef<{ stream?: MediaStream; context?: AudioContext; timer?: ReturnType<typeof setTimeout> }>({});

  const release = useCallback(() => {
    generation.current++;
    const current = resources.current;
    resources.current = {};
    clearTimeout(current.timer);
    current.stream?.getTracks().forEach((track) => {
      track.onended = null; track.onmute = null; track.onunmute = null; track.stop();
    });
    if (current.context) {
      current.context.onstatechange = null;
      if (current.context.state !== "closed") void current.context.close().catch(() => {});
    }
  }, []);

  const stop = useCallback(() => {
    release();
    setStatus("off");
    setFrequency(null);
    setTracking(false);
    setCandidate(null);
    setLevel(0);
    setMuted(false);
  }, [release]);

  useEffect(() => {
    const onHidden = () => { if (document.hidden) stop(); };
    document.addEventListener("visibilitychange", onHidden);
    return () => { document.removeEventListener("visibilitychange", onHidden); release(); };
  }, [release, stop]);

  const start = useCallback(async () => {
    release();
    setFrequency(null);
    setTracking(false);
    setCandidate(null);
    setLevel(0);
    setMuted(false);
    setInputInfo("");
    setError("");
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || !window.AudioContext) {
      setError("Microphone access needs HTTPS (or localhost) and a browser with Web Audio support.");
      setStatus("error");
      return;
    }
    const request = generation.current;
    setStatus("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      if (request !== generation.current) { stream.getTracks().forEach((track) => track.stop()); return; }
      resources.current.stream = stream;
      // Starting capture first lets Safari activate its audio session after the
      // permission prompt, while a later button press remains a fallback.
      const context = new AudioContext();
      resources.current.context = context;
      await context.resume();
      if (request !== generation.current) return;
      const track = stream.getAudioTracks()[0];
      if (!track || track.readyState !== "live") throw new Error("No live audio track");
      const settings = track.getSettings();
      setInputInfo(`${track.label || "Default microphone"} · Noise suppression: ${
        settings.noiseSuppression === undefined ? "not reported by browser" : settings.noiseSuppression ? "on" : "off"
      } · Echo cancellation: ${String(settings.echoCancellation ?? "not reported")} · Automatic gain: ${String(settings.autoGainControl ?? "not reported")} · ${context.sampleRate} Hz`);
      setMuted(track.muted);
      track.onmute = () => { setMuted(true); setFrequency(null); setTracking(false); setCandidate(null); setLevel(0); };
      track.onunmute = () => setMuted(false);
      track.onended = () => { stop(); setError("The microphone disconnected. Press Start microphone to reconnect."); };
      const analyser = context.createAnalyser();
      analyser.fftSize = context.sampleRate > 48000 ? 16384 : 8192;
      context.createMediaStreamSource(stream).connect(analyser);
      // Keep a complete rendering graph without playing microphone audio.
      const silentOutput = context.createGain();
      silentOutput.gain.value = 0;
      analyser.connect(silentOutput);
      silentOutput.connect(context.destination);
      // Opening capture can change the audio session after the first resume.
      await context.resume();
      if (request !== generation.current) return;
      if (context.state !== "running") throw new Error("Audio processing is not running");
      context.onstatechange = () => {
        if (request === generation.current && context.state !== "running") {
          stop();
          setError("Audio processing was interrupted. Press Start microphone again. If it persists, close other audio apps and reopen Safari.");
        }
      };
      const samples = new Float32Array(analyser.fftSize);
      const smoother = new PitchSmoother();
      setStatus("listening");
      const tick = () => {
        if (request !== generation.current) return;
        analyser.getFloatTimeDomainData(samples);
        setLevel(track.muted ? 0 : signalRms(samples));
        const pitch = track.muted ? null : detectPitch(samples, context.sampleRate);
        if (track.muted) smoother.reset();
        setCandidate(pitch);
        setFrequency(smoother.push(pitch));
        setTracking(smoother.tracking);
        resources.current.timer = setTimeout(tick, 65);
      };
      tick();
    } catch (cause) {
      if (request !== generation.current) return;
      release();
      setLevel(0);
      setFrequency(null);
      setCandidate(null);
      const name = cause instanceof DOMException ? cause.name : "";
      setError(name === "NotAllowedError" ? "Microphone permission was denied. Allow it in your browser’s site settings and try again."
        : name === "NotFoundError" ? "No microphone found. Connect one and try again."
        : "The microphone could not start. Close other apps using it, check your device settings and try again.");
      setStatus("error");
    }
  }, [release, stop]);

  return { status, error, frequency, tracking, level, muted, inputInfo, candidate, start, stop };
}
