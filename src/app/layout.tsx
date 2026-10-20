import type { Metadata, Viewport } from "next";
import PwaStatus from "@/components/pwa-status";
import "./globals.css";

export const metadata: Metadata = {
  title: "TuneAndSlam — Offline guitar tuner & metronome",
  description: "A free offline-capable guitar tuner and metronome with six presets and custom local tunings. Audio stays on your device.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon.svg", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "TuneAndSlam", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { themeColor: "#101113" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="site-header">
      <a className="brand" href="/" aria-label="TuneAndSlam home"><span className="brand-icon">T/S</span> Tune<span>&</span>Slam</a>
      <nav aria-label="Main navigation"><a href="/tuner/">Tuner</a><a href="/metronome/">Metronome</a><a href="/tunings/">Tunings</a><a href="/chords/">Chords</a></nav>
      <span className="tagline">Tune. Learn. Play.</span>
    </header>
    {children}
    <PwaStatus />
    <footer className="shell footer"><span>Tune<span className="accent">&</span>Slam</span><span>Made for the moments before the music.</span><span>v0.5 · Tune. Learn. Play.</span></footer>
  </body></html>;
}
