import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const source = readFileSync(new URL("./worker.js", import.meta.url), "utf8")
  .replace("__CACHE_NAME__", "tuneandslam-test")
  .replace("/* __PRECACHE__ */ []", JSON.stringify(["/", "/tuner/", "/metronome/", "/offline/", "/_next/static/app.js"]));

function harness(failInstall = false) {
  const handlers: Record<string, (event: any) => void> = {};
  const entries = new Map<string, Response>();
  const cache = {
    addAll: vi.fn(async (requests: Request[]) => {
      if (failInstall) throw new Error("Quota exceeded");
      requests.forEach((request) => entries.set(new URL(request.url).pathname, new Response(new URL(request.url).pathname)));
    }),
    match: vi.fn(async (key: string) => entries.get(key)?.clone()),
  };
  const caches = { open: vi.fn(async () => cache), keys: vi.fn(async () => ["unrelated", "tuneandslam-old", "tuneandslam-test"]), delete: vi.fn(async () => true) };
  const fetch = vi.fn(async () => { throw new Error("Offline"); });
  const self = {
    location: { origin: "https://tune.test" },
    clients: { claim: vi.fn(async () => {}) },
    skipWaiting: vi.fn(async () => {}),
    addEventListener: (type: string, handler: (event: any) => void) => { handlers[type] = handler; },
  };
  class WorkerRequest extends Request {
    constructor(url: string, options?: RequestInit) { super(new URL(url, self.location.origin), options); }
  }
  runInNewContext(source, { self, caches, fetch, URL, Request: WorkerRequest, Response });
  const lifecycle = (type: string, data?: unknown) => {
    let result: Promise<unknown> = Promise.resolve();
    handlers[type]({ data, waitUntil: (promise: Promise<unknown>) => { result = promise; } });
    return result;
  };
  const request = (path: string, mode = "navigate", method = "GET") => {
    let result: Promise<Response> | undefined;
    handlers.fetch({
      request: { url: new URL(path, self.location.origin).href, mode, method },
      respondWith: (promise: Promise<Response>) => { result = promise; },
    });
    return result;
  };
  return { caches, cache, self, fetch, lifecycle, request };
}

describe("production offline worker", () => {
  it("never handles account/API requests, even for offline navigation", async () => {
    const h = harness();
    await h.lifecycle("install");
    for (const path of ["/api/auth/session", "/api/me/favorites", "/api/auth/google", "/api/auth/google-callback?code=secret", "/api/tabs?song=foo-fighters%2Feverlong", "/api/moderation/tabs", "/api"]) {
      expect(h.request(path)).toBeUndefined();
      expect(h.request(path, "cors")).toBeUndefined();
    }
    expect(h.cache.match).not.toHaveBeenCalled();
  });
  it("precaches all tools atomically and waits before activating updates", async () => {
    const h = harness();
    await h.lifecycle("install");
    expect(h.cache.addAll).toHaveBeenCalledOnce();
    expect(h.self.skipWaiting).not.toHaveBeenCalled();
    expect(await (await h.request("/metronome/"))!.text()).toBe("/metronome/");
    expect(h.fetch).not.toHaveBeenCalled();
  });
  it("discards a failed installation without deleting an older cache", async () => {
    const h = harness(true);
    await expect(h.lifecycle("install")).rejects.toThrow("Quota");
    expect(h.caches.delete).toHaveBeenCalledExactlyOnceWith("tuneandslam-test");
  });
  it("activates only the explicit update message and cleans only app caches", async () => {
    const h = harness();
    await h.lifecycle("message", { type: "UNRELATED" });
    expect(h.self.skipWaiting).not.toHaveBeenCalled();
    await h.lifecycle("message", { type: "ACTIVATE_UPDATE" });
    expect(h.self.skipWaiting).toHaveBeenCalledOnce();
    await h.lifecycle("activate");
    expect(h.caches.delete).toHaveBeenCalledExactlyOnceWith("tuneandslam-old");
    expect(h.self.clients.claim).toHaveBeenCalledOnce();
  });
  it("normalizes document URLs but does not return HTML for script or RSC requests", async () => {
    const h = harness();
    await h.lifecycle("install");
    expect(await (await h.request("/tuner?source=home"))!.text()).toBe("/tuner/");
    expect(await (await h.request("/tuner/index.html"))!.text()).toBe("/tuner/");
    expect((await h.request("/tuner/?_rsc=unknown", "cors"))!.status).toBe(503);
    expect((await h.request("/missing.js", "cors"))!.status).toBe(503);
    expect(await (await h.request("/_next/static/app.js", "cors"))!.text()).toBe("/_next/static/app.js");
  });
  it("offers an offline fallback for unknown pages and ignores non-GET and external requests", async () => {
    const h = harness();
    await h.lifecycle("install");
    expect(await (await h.request("/unknown/"))!.text()).toBe("/offline/");
    expect(h.request("https://other.test/")).toBeUndefined();
    expect(h.request("/anything", "cors", "POST")).toBeUndefined();
  });
});
