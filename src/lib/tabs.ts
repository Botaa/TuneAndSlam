import { findSong } from "./songs";
import { PRESETS } from "./tunings";
export type TabDraft = { song: string; title: string; tuning: string; capo: number; body: string; rightsConfirmed: boolean; expectedRevision: number };
export type TabVersion = { number: number; title: string; tuning: string; capo: number; body: string; status: string; createdAt: string };
export type TabSummary = { id: string; song: string; title: string; number: number; status: string; tuning: string; capo: number; author: string; canEdit: boolean; hidden: boolean };
export type TabComment = { id: string; body: string; author: string; createdAt: string; canDelete: boolean };
export type TabRating = { count: number; average: number | null; viewerRating: number | null; canRate: boolean };
export type TabDetail = { id: string; song: string; hidden: boolean; canEdit: boolean; versions: TabVersion[]; rating: TabRating; commentCount: number; comments: TabComment[] };
export function validateTab(draft: TabDraft): string | null {
  const [artist, slug, extra] = draft.song.split("/");
  if (extra !== undefined || !findSong(artist, slug)) return "Choose a song from the catalogue.";
  if (!draft.title.trim() || draft.title.trim().length > 80) return "Use a title of 1–80 characters.";
  if (!PRESETS.some(t => t.id === draft.tuning)) return "Choose a supported tuning.";
  if (!Number.isInteger(draft.capo) || draft.capo < 0 || draft.capo > 12) return "Capo must be a fret from 0 to 12.";
  if (!draft.body.trim() || draft.body.trim().length > 8000) return "Enter 1–8,000 characters of plain-text tablature.";
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/.test(draft.body)) return "Remove unsupported control characters.";
  if (!draft.rightsConfirmed) return "Confirm that you have permission to share this tab.";
  if (!Number.isInteger(draft.expectedRevision) || draft.expectedRevision < 0 || draft.expectedRevision >= 100) return "This tab has reached its revision limit.";
  return null;
}
export function validateRating(value: number): string | null {
  return Number.isInteger(value) && value >= 1 && value <= 5 ? null : "Choose a rating from 1 to 5.";
}
export function validateComment(body: string): string | null {
  const text = body.trim();
  if (!text || text.length > 1000) return "Enter a comment of 1–1,000 characters.";
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/.test(body)) return "Remove unsupported control characters.";
  return null;
}
export async function tabRequest(path: string, method = "GET", token?: string, body?: unknown, signal?: AbortSignal, request: typeof fetch = fetch): Promise<unknown> {
  const id = "[0-9a-fA-F-]{36}";
  const get = new RegExp(`^/tabs(?:\\?song=[a-zA-Z0-9%/-]+|/${id})$`).test(path) || path === "/moderation/tabs";
  const post = path === "/tabs" || new RegExp(`^/tabs/${id}/(versions|reports|rating|comments)$`).test(path)
    || new RegExp(`^/comments/${id}/reports$`).test(path) || new RegExp(`^/moderation/(tabs|comments)/${id}$`).test(path);
  const remove = new RegExp(`^/tabs/${id}/rating$`).test(path) || new RegExp(`^/tabs/${id}/comments/${id}$`).test(path);
  if (!(method === "GET" ? get : method === "POST" ? post : method === "DELETE" && remove)) throw new Error("Unknown tab operation.");
  if (method !== "GET" && !token) throw new Error("Sign in and refresh before saving.");
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) abort();
  const timer = setTimeout(abort, 10000);
  try {
    const response = await request(`/api${path}`, { method, credentials: "same-origin", cache: "no-store", redirect: "error", signal: controller.signal,
      headers: { Accept: "application/json", ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(token ? { "X-CSRF-Token": token } : {}) },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
    if (!response.ok) throw new Error(response.status === 409 ? "This tab changed or is locked. Reload it before editing." : response.status === 401 ? "Sign in again to continue." : response.status === 403 ? "This account cannot perform that action." : response.status === 429 ? "Too many requests. Please wait a minute." : "Tabs are unavailable. Check your connection and try again.");
    if (response.status === 204) return null;
    if (!response.headers.get("content-type")?.includes("application/json")) throw new Error("The tab service is not configured on this site yet.");
    return await response.json();
  } finally { clearTimeout(timer); signal?.removeEventListener("abort", abort); }
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid tab response.");
  return value as Record<string, unknown>;
}
function string(value: unknown): string {
  if (typeof value !== "string") throw new Error("Invalid tab response.");
  return value;
}
function integer(value: unknown): number {
  if (typeof value !== "number" || !Number.isInteger(value)) throw new Error("Invalid tab response.");
  return value;
}
function finite(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error("Invalid tab response.");
  return value;
}
function boolean(value: unknown): boolean {
  if (typeof value !== "boolean") throw new Error("Invalid tab response.");
  return value;
}
function list(value: unknown): unknown[] {
  if (!Array.isArray(value) || value.length > 100) throw new Error("Invalid tab response.");
  return value;
}
function parseVersion(value: unknown): TabVersion {
  const v = record(value);
  const parsed = { number: integer(v.number), title: string(v.title), tuning: string(v.tuning), capo: integer(v.capo), body: string(v.body), status: string(v.status), createdAt: string(v.createdAt) };
  if (parsed.number < 1 || parsed.number > 100 || !["pending", "approved", "rejected"].includes(parsed.status) || parsed.body.length > 8000) throw new Error("Invalid tab version.");
  return parsed;
}
export function parseTabList(value: unknown): TabSummary[] {
  return list(value).map(item => { const v = record(item); return { id: string(v.id), song: string(v.song), title: string(v.title), number: integer(v.number), status: string(v.status), tuning: string(v.tuning), capo: integer(v.capo), author: string(v.author), canEdit: boolean(v.canEdit), hidden: boolean(v.hidden) }; });
}
export function parseTabDetail(value: unknown): TabDetail {
  const v = record(value);
  const versions = list(v.versions).map(parseVersion);
  if (!versions.length) throw new Error("No visible tab versions.");
  const r = record(v.rating);
  const count = integer(r.count);
  const average = r.average === null ? null : finite(r.average);
  const viewerRating = r.viewerRating === null ? null : integer(r.viewerRating);
  if (count < 0 || average !== null && (average < 1 || average > 5) || viewerRating !== null && (viewerRating < 1 || viewerRating > 5)) throw new Error("Invalid tab rating.");
  const comments = list(v.comments).map(item => { const comment = record(item); const body = string(comment.body);
    if (!body || body.length > 1000) throw new Error("Invalid tab comment.");
    return { id: string(comment.id), body, author: string(comment.author), createdAt: string(comment.createdAt), canDelete: boolean(comment.canDelete) };
  });
  const commentCount = integer(v.commentCount);
  if (commentCount < comments.length) throw new Error("Invalid tab comment count.");
  return { id: string(v.id), song: string(v.song), hidden: boolean(v.hidden), canEdit: boolean(v.canEdit), versions,
    rating: { count, average, viewerRating, canRate: boolean(r.canRate) }, commentCount, comments };
}
export function parseModerationQueue(value: unknown) {
  const v = record(value);
  return {
    pending: list(v.pending).map(item => ({ ...parseVersion(item), tabId: string(record(item).tabId) })),
    reports: list(v.reports).map(item => { const r = record(item); return { id: string(r.id), tabId: string(r.tabId), reason: string(r.reason) }; }),
    commentReports: list(v.commentReports).map(item => { const r = record(item); return { id: string(r.id), commentId: string(r.commentId), tabId: string(r.tabId), body: string(r.body), reason: string(r.reason) }; }),
  };
}
