"use client";
import { useEffect, useRef, useState } from "react";
import { useAccount } from "./account-provider";
import { TabVersion, TabDetail, tabRequest, parseModerationQueue, parseTabDetail } from "@/lib/tabs";
import InteractiveTab from './interactive-tab';
import { isInteractiveTab } from '@/lib/interactive-tabs';
type Queue = { pending: (TabVersion & { tabId: string })[]; reports: { id: string; tabId: string; reason: string }[]; commentReports: { id: string; commentId: string; tabId: string; body: string; reason: string }[] };
export default function TabModeration() {
  const account = useAccount();
  const user = account.session?.user?.id ?? "guest";
  const [identity, setIdentity] = useState(user);
  useEffect(() => { if (account.status !== "loading") setIdentity(user); }, [account.status, user]);
  // A confirm dialog can trigger focus/session revalidation. Keep the same
  // moderator's panel mounted so its pending write is not aborted on refocus.
  // Hide it during verification and discard it when the account actually changes.
  return <div hidden={account.status === "loading" || identity !== user}>
    <QueuePanel key={identity} />
  </div>;
}
function QueuePanel() {
  const account = useAccount();
  const [queue, setQueue] = useState<Queue | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [inspected, setInspected] = useState<TabDetail | null>(null);
  const lock = useRef(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => {
    const current = new AbortController();
    controller.current = current;
    return () => current.abort();
  }, []);
  async function inspect(id: string) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(""); setInspected(null);
    try {
      const result = parseTabDetail(await tabRequest(`/tabs/${id}`, "GET", undefined, undefined, controller.current?.signal));
      if (!controller.current?.signal.aborted) setInspected(result);
    } catch (e) { if (!controller.current?.signal.aborted) setError(e instanceof Error ? e.message : "Could not inspect tab."); }
    finally { lock.current = false; if (!controller.current?.signal.aborted) setBusy(false); }
  }
  async function run(id?: string, revision?: number, action?: string) {
    if (lock.current) return;
    if (action && !window.confirm(`Confirm moderation action: ${action}? This is recorded in the audit log.`)) return;
    lock.current = true; setBusy(true); setError(""); setNotice("");
    try {
      if (id) {
        await tabRequest(`/moderation/tabs/${id}`, "POST", account.session?.csrfToken, { revision, action }, controller.current?.signal);
        if (!controller.current?.signal.aborted) setNotice(action === "approve" ? `Revision ${revision} approved successfully.` : "Moderation action saved.");
      }
      const result = parseModerationQueue(await tabRequest("/moderation/tabs", "GET", undefined, undefined, controller.current?.signal));
      if (!controller.current?.signal.aborted) setQueue(result);
    } catch (e) { if (!controller.current?.signal.aborted) setError(e instanceof Error ? e.message : "Could not load moderation."); }
    finally { lock.current = false; if (!controller.current?.signal.aborted) setBusy(false); }
  }
  async function runComment(id: string, action: "hide" | "resolve" | "suspend") {
    if (lock.current || !window.confirm(`Confirm comment moderation action: ${action}? This is recorded in the audit log.`)) return;
    lock.current = true; setBusy(true); setError(""); setNotice("");
    try {
      await tabRequest(`/moderation/comments/${id}`, "POST", account.session?.csrfToken, { revision: 0, action }, controller.current?.signal);
      if (!controller.current?.signal.aborted) setNotice("Comment moderation action saved.");
      const result = parseModerationQueue(await tabRequest("/moderation/tabs", "GET", undefined, undefined, controller.current?.signal));
      if (!controller.current?.signal.aborted) setQueue(result);
    } catch (e) { if (!controller.current?.signal.aborted) setError(e instanceof Error ? e.message : "Could not moderate comment."); }
    finally { lock.current = false; if (!controller.current?.signal.aborted) setBusy(false); }
  }
  if (account.status !== "signed-in") return <p><a href="/account/">Sign in with a moderator account.</a></p>;
  return <section className="panel community-tabs"><button disabled={busy} onClick={() => void run()}>Load / refresh moderation queue</button>
    {error && <p role="alert" className="error">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {busy && <p role="status">Processing moderation request…</p>}
    {inspected && <article><h2>Reported tab: {inspected.song}</h2>{inspected.versions.map(v => <details key={v.number}><summary>{v.title} · v{v.number} · {v.status}</summary><pre tabIndex={0}>{v.body}</pre></details>)}</article>}
    {queue && <><h2>Pending revisions ({queue.pending.length})</h2>{queue.pending.map(v => <article key={`${v.tabId}:${v.number}`} className="tab-reader"><h3>{v.title} · v{v.number}</h3><p>{v.tuning} · Capo {v.capo} · Tab {v.tabId}</p><pre tabIndex={0}>{v.body}</pre>
      {isInteractiveTab(v.body) && <InteractiveTab body={v.body} tuning={v.tuning} capo={v.capo} />}
      <button disabled={busy} onClick={() => void run(v.tabId, v.number, "approve")}>Approve</button><button disabled={busy} onClick={() => void run(v.tabId, v.number, "reject")}>Reject</button><button disabled={busy} onClick={() => void run(v.tabId, v.number, "hide")}>Hide entire tab</button><button disabled={busy} onClick={() => void run(v.tabId, v.number, "suspend")}>Hide tab & suspend contributor</button>
    </article>)}<h2>Open reports ({queue.reports.length})</h2>{queue.reports.map(r => <article key={r.id}><p>Tab {r.tabId}</p><p>{r.reason}</p><button disabled={busy} onClick={() => void inspect(r.tabId)}>Inspect tab & history</button><button disabled={busy} onClick={() => void run(r.tabId, 0, "hide")}>Take down tab</button><button disabled={busy} onClick={() => void run(r.tabId, 0, "resolve")}>Dismiss reports</button><button disabled={busy} onClick={() => void run(r.tabId, 0, "suspend")}>Take down & suspend contributor</button></article>)}
    <h2>Reported comments ({queue.commentReports.length})</h2>{queue.commentReports.map(r => <article key={r.id} className="tab-reader"><p>Tab {r.tabId} · Comment {r.commentId}</p><blockquote>{r.body}</blockquote><p><strong>Report:</strong> {r.reason}</p><button disabled={busy} onClick={() => void runComment(r.commentId, "hide")}>Remove comment</button><button disabled={busy} onClick={() => void runComment(r.commentId, "resolve")}>Dismiss reports</button><button disabled={busy} onClick={() => void runComment(r.commentId, "suspend")}>Remove & suspend commenter</button></article>)}
    <p className="muted">Up to 100 pending revisions, tab reports and comment reports are shown per group. Refresh after processing a batch. Actions are audited; suspension prevents further contributions.</p></>}
  </section>;
}
