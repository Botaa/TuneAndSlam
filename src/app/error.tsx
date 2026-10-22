"use client";

export default function AppError({ retry }: { error: unknown; retry: () => void }) {
  return <main id="main" className="shell"><section className="intro">
    <p className="eyebrow">LET’S GET YOU PLAYING AGAIN</p>
    <h1>Something went <span>wrong.</span></h1>
    <p>This page could not continue. Retry, or return to one of your guitar tools.</p>
  </section><button className="primary" onClick={retry}>Try again</button>
    <nav className="offline-links" aria-label="Recovery tools"><a href="/tuner/">Open tuner</a><a href="/songs/">Song library</a><a href="/help/">Help</a></nav>
  </main>;
}
