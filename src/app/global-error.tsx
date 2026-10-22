"use client";

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return <html lang="en"><body style={{background:"#101113",color:"#f2f1f4",fontFamily:"Arial, sans-serif",padding:32}}>
    <main><h1>TuneAndSlam could not load</h1><p>Try again or reload the page. Your saved tunings have not been cleared.</p>
      <button onClick={retry}>Try again</button><p><a style={{color:"#ff827c"}} href="/">Reload TuneAndSlam</a></p>
    </main></body></html>;
}
