import { artistFor, findSong, songPath } from "./songs";
import { PRESETS } from "./tunings";

export type Favorite = { kind: "song" | "tuning"; target: string };
export type AccountSession = { user: { id: string; displayName: string } | null; csrfToken: string };
export class AccountError extends Error {
  constructor(message: string, public status: number) { super(message); }
}
export function parseSession(value: unknown): AccountSession {
  if (!value || typeof value !== "object" || !("csrfToken" in value) || typeof value.csrfToken !== "string" || !value.csrfToken || !("user" in value)) throw new Error("Invalid account response.");
  if (value.user === null) return { user: null, csrfToken: value.csrfToken };
  const user = value.user;
  if (!user || typeof user !== "object" || !("id" in user) || typeof user.id !== "string" || !user.id || !("displayName" in user) || typeof user.displayName !== "string") throw new Error("Invalid account response.");
  return { user: { id: user.id, displayName: user.displayName }, csrfToken: value.csrfToken };
}
export function parseFavorites(value: unknown): Favorite[] {
  if (!Array.isArray(value)) throw new Error("Invalid favorites response.");
  const seen = new Set<string>();
  return value.map((item: unknown): Favorite => {
    if (!item || typeof item !== "object" || !("kind" in item) || (item.kind !== "song" && item.kind !== "tuning") || !("target" in item) || typeof item.target !== "string" || !item.target || item.target.length > 200) throw new Error("Invalid favorite.");
    return {kind:item.kind, target:item.target};
  }).filter(item => { const key = `${item.kind}:${item.target}`; if (seen.has(key)) return false; seen.add(key); return true; });
}
export function parseAccountSnapshot(value: unknown) {
  const session = parseSession(value);
  if (!value || typeof value !== "object" || !("favorites" in value)) throw new Error("Invalid account snapshot.");
  const favorites = parseFavorites(value.favorites);
  if (!session.user && favorites.length) throw new Error("Anonymous response contained private data.");
  return { session, favorites };
}
export function favoriteDetails(favorite: Favorite): { title: string; href: string } | null {
  if (favorite.kind === "tuning") {
    const tuning = PRESETS.find(t => t.id === favorite.target);
    return tuning ? {title:tuning.name,href:`/tunings/${tuning.id}/`} : null;
  }
  const parts = favorite.target.split("/");
  const song = parts.length === 2 ? findSong(parts[0],parts[1]) : undefined;
  return song ? {title:`${song.title} — ${artistFor(song).name}`,href:songPath(song)} : null;
}
export async function accountRequest(path: string, method = "GET", csrfToken?: string, body?: Favorite, request: typeof fetch = fetch, signal?: AbortSignal): Promise<unknown> {
  // Callers use only fixed relative API paths. No credentials sent to third parties.
  if (!["/auth/session", "/auth/logout", "/me/favorites"].includes(path)) throw new Error("Unknown account endpoint.");
  const allowed = path === "/auth/session" ? ["GET"] : path === "/auth/logout" ? ["POST"] : ["GET", "PUT", "DELETE"];
  if (!allowed.includes(method)) throw new Error("Unsupported account operation.");
  if (method !== "GET" && !csrfToken) throw new Error("Refresh your account before saving changes.");
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) controller.abort();
  const timer = setTimeout(abort, 10000);
  try {
  const response = await request(`/api${path}`, {
    method, credentials:"same-origin", cache:"no-store", redirect:"error",
    signal: controller.signal,
    headers: { Accept:"application/json", ...(body ? {"Content-Type":"application/json"} : {}), ...(csrfToken ? {"X-CSRF-Token":csrfToken} : {}) },
    ...(body ? {body:JSON.stringify(body)} : {}),
  });
  if (!response.ok) throw new AccountError(response.status === 401 ? "Your session expired. Sign in again." : response.status === 429 ? "Too many requests. Wait a minute and try again." : "Account service unavailable. Try again when connected.", response.status);
  if (response.status === 204) return null;
  if (!response.headers.get("content-type")?.includes("application/json")) throw new Error("Account service is not available on this site yet.");
  return await response.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
