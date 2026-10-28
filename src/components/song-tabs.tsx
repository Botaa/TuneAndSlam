"use client";
import { useEffect, useRef, useState } from "react";
import { useAccount } from "./account-provider";
import { PRESETS } from "@/lib/tunings";
import { TabDetail, TabDraft, TabSummary, tabRequest, validateComment, validateRating, validateTab, parseTabList, parseTabDetail } from "@/lib/tabs";
import InteractiveTab from './interactive-tab';
import { ALPHATEX_MARKER, EXAMPLE_TEX, buildAlphaTex, isInteractiveTab, tabNotes } from '@/lib/interactive-tabs';
import { loadAlphaTab } from '@/lib/load-alphatab';

export default function SongTabs({ song, tuning, capo }: { song: string; tuning: string; capo: number }) {
  const account = useAccount();
  const user = account.session?.user?.id ?? "guest";
  const [identity, setIdentity] = useState(user);
  useEffect(() => { if (account.status !== "loading") setIdentity(user); }, [account.status, user]);
  // Hide during revalidation, retain drafts for the same user, discard on account changes.
  return <div hidden={account.status === "loading" || identity !== user}><TabWorkspace key={identity} song={song} tuning={tuning} capo={capo} /></div>;
}
function TabWorkspace({ song, tuning, capo }: { song: string; tuning: string; capo: number }) {
  const account = useAccount();
  const [items, setItems] = useState<TabSummary[]>([]);
  const [detail, setDetail] = useState<TabDetail | null>(null);
  const [version, setVersion] = useState(0);
  const [draft, setDraft] = useState<TabDraft | null>(null);
  const [preview, setPreview] = useState<TabDraft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [report, setReport] = useState("");
  const [comment, setComment] = useState("");
  const [commentReport, setCommentReport] = useState<{ id: string; reason: string } | null>(null);
  const [reload, setReload] = useState(0);
  const lock = useRef(false);
  const life = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController(); life.current = controller;
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (account.status === "loading") return;
    const controller = new AbortController();
    setLoaded(false);
    tabRequest(`/tabs?song=${encodeURIComponent(song)}`, "GET", undefined, undefined, controller.signal)
      .then(result => { if (!controller.signal.aborted) { setItems(parseTabList(result)); setLoaded(true); } })
      .catch(e => { if (!controller.signal.aborted) { setError(e.message); setLoaded(true); } });
    return () => controller.abort();
  }, [song, account.status, reload]);
  useEffect(() => {
    if (!draft) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draft]);
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(""); setNotice("");
    try { await action(); } catch (e) { if (!life.current?.signal.aborted) setError(e instanceof Error ? e.message : "Could not save."); }
    finally { lock.current = false; if (!life.current?.signal.aborted) setBusy(false); }
  }
  const call = (path: string, method = "GET", body?: unknown) => tabRequest(path, method, account.session?.csrfToken, body, life.current?.signal);
  async function open(id: string) {
    const result = parseTabDetail(await call(`/tabs/${id}`));
    if (life.current?.signal.aborted) return;
    setDetail(result); setVersion(0); setReport(""); setComment(""); setCommentReport(null);
  }
  const current = detail?.versions[version];
  return <section className="panel community-tabs" id="tabs" aria-labelledby="tabs-heading">
    <p className="eyebrow">COMMUNITY</p><h2 id="tabs-heading">Guitar tabs</h2>
    <p>Arrangements shared by guitarists, with plain-text or interactive notation. New submissions and edits are reviewed before publication. <a href="/tab-guidelines/">Contribution & report guidelines →</a></p>
    <p><a href="/tab-player/">Open a local Guitar Pro / MusicXML file →</a></p>
    {error && <p role="alert" className="error">{error}</p>}{notice && <p role="status">{notice}</p>}
    {!draft && <button disabled={busy || account.status === "loading"} onClick={() => { setError(""); setReload(n => n + 1); }}>Refresh tabs</button>}
    {!loaded ? <p role="status">Loading tabs…</p> : items.length === 0 ? <p className="muted">No tabs available yet.</p> : <ul className="tab-list">{items.map(item => <li key={item.id}><button disabled={busy || !!draft} onClick={() => void run(() => open(item.id))}>{item.title} — {item.author}</button><span> · v{item.number} · {item.hidden ? "hidden" : item.status}</span></li>)}</ul>}
    {account.status === "signed-in" ? <button disabled={busy || !!draft} onClick={() => { setEditingId(null); setDraft({ song, title: "", tuning, capo, body: "", rightsConfirmed: false, expectedRevision: 0 }); }}>Add a tab</button> : <p><a href="/account/">Sign in to contribute or report a tab →</a></p>}
    {detail && current && !draft && <article className="tab-reader">
      <h3>{current.title}</h3><label>Version history <select value={version} disabled={busy} onChange={e => setVersion(Number(e.target.value))}>{detail.versions.map((v, i) => <option key={v.number} value={i}>v{v.number} · {v.status} · {v.createdAt.slice(0, 10)}</option>)}</select></label>
      <p>{PRESETS.find(p => p.id === current.tuning)?.name} · Capo {current.capo || "none"}</p>
      {!isInteractiveTab(current.body) && <pre tabIndex={0} aria-label="Tablature">{current.body}</pre>}
      {isInteractiveTab(current.body) ? <InteractiveTab key={`${detail.id}:${current.number}`} body={current.body} tuning={current.tuning} capo={current.capo} active={account.status !== 'loading'} /> : <p className="muted">This plain-text tab has no timing information. Its author can create an interactive revision using timed notes.</p>}
      {detail.canEdit && !detail.hidden && <button disabled={busy} onClick={() => { const latest = detail.versions[0]; setEditingId(detail.id); setDraft({ song, title: latest.title, tuning: latest.tuning, capo: latest.capo, body: latest.body, expectedRevision: latest.number, rightsConfirmed: false }); }}>Edit latest version</button>}
      {account.status === "signed-in" && !detail.hidden && current.status === "approved" && <form onSubmit={e => { e.preventDefault(); void run(async () => { await call(`/tabs/${detail.id}/reports`, "POST", { reason: report }); setReport(""); setNotice("Report sent to the moderation queue."); }); }}>
        <label>Report a problem or copyright concern<textarea required minLength={10} maxLength={1000} value={report} onChange={e => setReport(e.target.value)} /></label><button disabled={busy}>Send report</button>
      </form>}
      {!detail.hidden && current.status === "approved" && <section className="tab-community" aria-labelledby="tab-community-heading">
        <h3 id="tab-community-heading">Ratings & comments</h3>
        <p><strong>{detail.rating.average === null ? "Not rated yet" : `${detail.rating.average.toFixed(1)} / 5`}</strong>{detail.rating.count > 0 && ` from ${detail.rating.count} rating${detail.rating.count === 1 ? "" : "s"}`}</p>
        {detail.rating.canRate && <div className="tab-rating" aria-label="Your rating">{[1, 2, 3, 4, 5].map(value => <button type="button" key={value} aria-pressed={detail.rating.viewerRating === value} disabled={busy} onClick={() => { const problem = validateRating(value); if (problem) { setError(problem); return; } void run(async () => { await call(`/tabs/${detail.id}/rating`, "POST", { value }); await open(detail.id); setNotice("Rating saved."); }); }}>{value} ★</button>)}{detail.rating.viewerRating !== null && <button type="button" disabled={busy} onClick={() => void run(async () => { await call(`/tabs/${detail.id}/rating`, "DELETE"); await open(detail.id); setNotice("Rating removed."); })}>Clear rating</button>}</div>}
        {account.status === "signed-in" && detail.canEdit && <p className="muted">Authors cannot rate their own arrangement.</p>}
        <h4>Comments ({detail.commentCount})</h4>
        {detail.commentCount > detail.comments.length && <p className="muted">Showing the latest {detail.comments.length} comments.</p>}
        {detail.comments.length === 0 ? <p className="muted">No comments yet.</p> : <div className="tab-comments">{detail.comments.map(item => <article key={item.id}>
          <p><strong>{item.author}</strong> · <time dateTime={item.createdAt}>{item.createdAt.slice(0, 10)}</time></p><p className="tab-comment-body">{item.body}</p>
          {item.canDelete && <button type="button" disabled={busy} onClick={() => { if (window.confirm("Remove this comment?")) void run(async () => { await call(`/tabs/${detail.id}/comments/${item.id}`, "DELETE"); await open(detail.id); setNotice("Comment removed."); }); }}>Remove</button>}
          {account.status === "signed-in" && !item.canDelete && <button type="button" disabled={busy} onClick={() => setCommentReport(commentReport?.id === item.id ? null : { id: item.id, reason: "" })}>Report</button>}
          {commentReport?.id === item.id && <form onSubmit={e => { e.preventDefault(); const problem = commentReport.reason.trim().length < 10 ? "Describe the problem in at least 10 characters." : null; if (problem) { setError(problem); return; } void run(async () => { await call(`/comments/${item.id}/reports`, "POST", { reason: commentReport.reason }); setCommentReport(null); setNotice("Comment report sent to moderators."); }); }}><label>Why should moderators review this comment?<textarea required minLength={10} maxLength={1000} value={commentReport.reason} onChange={e => setCommentReport({ id: item.id, reason: e.target.value })} /></label><button disabled={busy}>Send comment report</button></form>}
        </article>)}</div>}
        {account.status === "signed-in" ? <form onSubmit={e => { e.preventDefault(); const problem = validateComment(comment); if (problem) { setError(problem); return; } void run(async () => { await call(`/tabs/${detail.id}/comments`, "POST", { body: comment }); await open(detail.id); setNotice("Comment posted."); }); }}><label>Add a comment<textarea required maxLength={1000} value={comment} onChange={e => setComment(e.target.value)} /></label><p className="muted">{comment.length}/1,000 characters</p><button className="primary" disabled={busy}>Post comment</button></form> : <p><a href="/account/">Sign in to rate or comment →</a></p>}
      </section>}
    </article>}
    {draft && <form className="tab-editor" onSubmit={e => { e.preventDefault(); const problem = validateTab(draft); if (problem) { setError(problem); return; } void run(async () => {
      if (isInteractiveTab(draft.body)) {
        const library = await loadAlphaTab();
        const score = library.importer.ScoreLoader.loadAlphaTex(buildAlphaTex(draft.body, draft.tuning, draft.capo));
        if (!score.masterBars.length || score.masterBars.length > 500) throw new Error('Use 1–500 bars.');
      }
      if (life.current?.signal.aborted) return;
      const result = await call(editingId ? `/tabs/${editingId}/versions` : "/tabs", "POST", draft) as { id: string };
      if (life.current?.signal.aborted) return;
      setDraft(null); setReload(n => n + 1); setNotice("Saved for moderation. It becomes public after approval."); await open(result.id);
    }); }}>
      <h3>{editingId ? "New revision" : "Add your arrangement"}</h3>
      <fieldset disabled={busy}><label>Title / section<input required maxLength={80} value={draft.title} placeholder="e.g. Intro — rhythm guitar" onChange={e => setDraft({ ...draft, title: e.target.value })} /></label>
      <label>Tuning<select value={draft.tuning} onChange={e => setDraft({ ...draft, tuning: e.target.value })}>{PRESETS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label>Capo fret (0 = none)<input type="number" min={0} max={12} required value={draft.capo} onChange={e => setDraft({ ...draft, capo: Number(e.target.value) })} /></label>
      <label>Format<select value={isInteractiveTab(draft.body) ? 'interactive' : 'text'} onChange={e => { setPreview(null); setDraft({ ...draft, body: (e.target.value === 'interactive' ? ALPHATEX_MARKER : '') + tabNotes(draft.body) }); }}><option value="text">Plain-text tab</option><option value="interactive">Interactive timed notes (alphaTex)</option></select></label>
      {isInteractiveTab(draft.body) && <p className="muted">Use fret.string, with string 1 the thinnest. :4 means quarter notes, :8 eighth notes, r a rest, and | a bar line. Example: :4 0.6 2.5 2.4 0.3 | 0.2 0.1 2.1 3.1. Base tempo: 100 BPM. Tuning and capo come from the fields above. <button type="button" onClick={() => { if (!tabNotes(draft.body).trim() || window.confirm('Replace these notes with the practice example?')) setDraft({ ...draft, body: ALPHATEX_MARKER + EXAMPLE_TEX }); }}>Insert practice example</button></p>}
      <label>{isInteractiveTab(draft.body) ? 'Timed notes' : 'Plain-text tab'}<textarea className="tab-input" required rows={12} maxLength={isInteractiveTab(draft.body) ? 8000 - ALPHATEX_MARKER.length : 8000} spellCheck={false} value={tabNotes(draft.body)} onChange={e => setDraft({ ...draft, body: (isInteractiveTab(draft.body) ? ALPHATEX_MARKER : '') + e.target.value })} placeholder={'e|----------------|\nB|----------------|\nG|----------------|\nD|----------------|\nA|----------------|\nE|----------------|'} /></label>
      <p className="muted">{draft.body.length}/8,000 characters. Drafts are not saved automatically. Copy your text before leaving or switching apps/accounts.</p>
      <h4>Preview</h4><pre tabIndex={0}>{draft.body || "Your tab preview appears here."}</pre>
      {isInteractiveTab(draft.body) && <><button type="button" onClick={() => setPreview({ ...draft })}>Update interactive preview</button><p className="muted">Preview uses the notes and setup from the last click.</p></>}
      <label className="tab-consent"><input type="checkbox" checked={draft.rightsConfirmed} onChange={e => setDraft({ ...draft, rightsConfirmed: e.target.checked })} /> I created this contribution or have permission to share it, and agree to the contribution guidelines.</label>
      <button className="primary" type="submit">{busy ? "Saving…" : "Submit for review"}</button><button type="button" onClick={() => { if (window.confirm("Discard this unsaved draft?")) setDraft(null); }}>Discard draft</button></fieldset>
      {preview && isInteractiveTab(draft.body) && <InteractiveTab body={preview.body} tuning={preview.tuning} capo={preview.capo} active={account.status === 'signed-in'} />}
    </form>}
  </section>;
}
