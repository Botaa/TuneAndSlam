import type { Metadata, Viewport } from "next";
import PwaStatus from "@/components/pwa-status";
import { AccountProvider } from "@/components/account-provider";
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
      <nav aria-label="Main navigation"><a href="/tuner/">Tuner</a><a href="/metronome/">Metronome</a><a href="/tunings/">Tunings</a><a href="/chords/">Chords</a><a href="/chord-trainer/">Practice</a><a href="/chord-listening/">Listen</a><a href="/songs/">Songs</a><a href="/account/">Account</a></nav>
      <span className="tagline">Tune. Learn. Play.</span>
    </header>
    <AccountProvider>{children}</AccountProvider>
    <PwaStatus />
    <footer className="shell footer"><span>Tune<span className="accent">&</span>Slam</span><a href="/help/">Help & troubleshooting</a><span>v2.0.0 · Tune. Learn. Play.</span></footer>
  </body></html>;
}
