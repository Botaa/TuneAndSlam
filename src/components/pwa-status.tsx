"use client";

import { useEffect, useState } from "react";

type InstallPrompt = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export default function PwaStatus() {
  const [offline, setOffline] = useState(false);
  const [state, setState] = useState("Preparing offline tools…");
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const [update, setUpdate] = useState(false);
  const [install, setInstall] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    let disposed = false;
    let controlled = Boolean(navigator.serviceWorker?.controller);
    const connection = () => setOffline(!navigator.onLine);
    connection();
    setInstalled(window.matchMedia("(display-mode: standalone)").matches);
    const prompt = (event: Event) => { event.preventDefault(); setInstall(event as InstallPrompt); };
    const didInstall = () => { setInstall(null); setInstalled(true); };
    const controller = () => {
      if (controlled) { window.location.reload(); return; }
      controlled = true;
      setState("Ready offline");
    };
    window.addEventListener("online", connection);
    window.addEventListener("offline", connection);
    window.addEventListener("beforeinstallprompt", prompt);
    window.addEventListener("appinstalled", didInstall);
    if (process.env.NODE_ENV !== "production") {
      setState("Offline caching is available in the production preview.");
    } else if (!("serviceWorker" in navigator) || !window.isSecureContext) {
      setState("Offline saving is unavailable in this browser. Use HTTPS or localhost.");
    } else {
      navigator.serviceWorker.addEventListener("controllerchange", controller);
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).then((reg) => {
        if (disposed) return;
        setRegistration(reg);
        setUpdate(Boolean(reg.waiting));
        if (reg.active) setState("Ready offline");
        const watch = (worker: ServiceWorker | null) => {
          if (!worker) return;
          worker.onstatechange = () => {
            if (disposed) return;
            if (worker.state === "installed") {
              if (navigator.serviceWorker.controller) setUpdate(true);
              else setState("Ready offline");
            } else if (worker.state === "redundant") {
              setState(reg.active ? "Ready offline · update could not be saved" : "Offline saving failed. Reconnect and reload to retry.");
            }
          };
        };
        reg.onupdatefound = () => watch(reg.installing);
        watch(reg.installing);
      }).catch(() => {
        if (!disposed) setState(navigator.serviceWorker.controller ? "Ready offline" : "Offline saving failed. Reconnect and reload to retry.");
      });
    }
    return () => {
      disposed = true;
      window.removeEventListener("online", connection);
      window.removeEventListener("offline", connection);
      window.removeEventListener("beforeinstallprompt", prompt);
      window.removeEventListener("appinstalled", didInstall);
      navigator.serviceWorker?.removeEventListener("controllerchange", controller);
    };
  }, []);

  return <section className="shell pwa-bar" aria-label="App installation and offline status">
    <p role="status"><span className="accent" aria-hidden="true">● </span>{offline ? "Offline · " : ""}{state}</p>
    {update && <button className="secondary" onClick={() => registration?.waiting?.postMessage({ type: "ACTIVATE_UPDATE" })}>Update & reload</button>}
    {update && <span className="muted">Reloads open app tabs and stops audio. Save any tuning edits first.</span>}
    {install && !installed && <button className="secondary" onClick={async () => {
      try { await install.prompt(); await install.userChoice; }
      catch { /* Browser may withdraw its install prompt; manual instructions remain available. */ }
      finally { setInstall(null); }
    }}>Install app</button>}
    {!installed && !install && <details><summary>Add to your device</summary>
      <p>Use your browser’s Install app option. On iPhone or iPad, open in Safari, tap Share, then Add to Home Screen.</p>
    </details>}
    {installed && <span className="muted">App installed</span>}
  </section>;
}
