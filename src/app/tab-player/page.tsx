import InteractiveTab from '@/components/interactive-tab';
import { ALPHATEX_MARKER, EXAMPLE_TEX } from '@/lib/interactive-tabs';
export const metadata = { title: 'Interactive tab player | TuneAndSlam', description: 'Practice a tab with playback, speed control and bar loops. Open Guitar Pro or MusicXML files locally.' };
export default function TabPlayerPage() {
  return <main id="main" className="shell"><section className="intro"><p className="eyebrow">PLAY & PRACTICE</p><h1>Tab player<span>.</span></h1><p>Open a Guitar Pro or MusicXML file from your device, or try the original practice example below.</p></section><section className="panel community-tabs"><h2>Practice example · Standard tuning · no capo</h2><InteractiveTab body={ALPHATEX_MARKER + EXAMPLE_TEX} /><p className="muted">Notation and playback powered by <a href="https://alphatab.net/" target="_blank" rel="noopener noreferrer">alphaTab</a>. Synthesized instrument sounds. <a href="/vendor/alphatab/1.8.4/LICENSE">License</a>.</p></section></main>;
}
