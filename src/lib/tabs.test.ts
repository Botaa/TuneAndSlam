import { describe, expect, it, vi } from "vitest";
import { parseTabDetail, parseTabList, parseModerationQueue, tabRequest, validateComment, validateRating, validateTab, TabDraft } from "./tabs";
const draft: TabDraft = { song: "foo-fighters/everlong", title: "Intro", tuning: "drop-d", capo: 0, body: "e|--0--|\nB|--0--|", rightsConfirmed: true, expectedRevision: 0 };
describe("tab contributions", () => {
  it("accepts a plain-text arrangement and its revision", () => {
    expect(validateTab(draft)).toBeNull();
    expect(validateTab({ ...draft, expectedRevision: 99, capo: 12, body: "e|\t0\r\n" })).toBeNull();
  });
  it.each([{ song: "unknown/song" }, { song: draft.song + "/extra" }, { tuning: "custom" }, { title: " " }, { title: "x".repeat(81) }, { body: " " }, { body: "x".repeat(8001) }, { body: "abc\u0000" }, { rightsConfirmed: false }, { capo: 1.5 }, { capo: -1 }, { capo: 13 }, { expectedRevision: 100 }])("rejects invalid contribution %o", change => {
    expect(validateTab({ ...draft, ...change })).not.toBeNull();
  });
  it("keeps markup as literal text for React's escaped preformatted renderer", () => {
    expect(validateTab({ ...draft, body: "<script>alert(1)</script>" })).toBeNull();
  });
  it("validates ratings and bounded comments", () => {
    for (const value of [1, 2, 3, 4, 5]) expect(validateRating(value)).toBeNull();
    for (const value of [0, 1.5, 6, Number.NaN]) expect(validateRating(value)).not.toBeNull();
    expect(validateComment("Useful fingering, thanks!")).toBeNull();
    for (const body of [" ", "x".repeat(1001), "bad\u0000text"]) expect(validateComment(body)).not.toBeNull();
  });
  it("rejects arbitrary endpoints/methods and missing CSRF before fetching", async () => {
    const request = vi.fn();
    for (const path of ["https://example.com", "/tabs/../../auth", "/tabs?other=x"]) await expect(tabRequest(path, "GET", undefined, undefined, undefined, request)).rejects.toThrow();
    await expect(tabRequest("/tabs", "DELETE", "token", {}, undefined, request)).rejects.toThrow();
    await expect(tabRequest("/tabs", "POST", undefined, draft, undefined, request)).rejects.toThrow();
    expect(request).not.toHaveBeenCalled();
  });
  it("allows only the fixed rating, comment and moderation routes", async () => {
    const request = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    const id = "12345678-1234-1234-1234-123456789012";
    await tabRequest(`/tabs/${id}/rating`, "POST", "csrf", { value: 5 }, undefined, request);
    await tabRequest(`/tabs/${id}/rating`, "DELETE", "csrf", undefined, undefined, request);
    await tabRequest(`/tabs/${id}/comments`, "POST", "csrf", { body: "Nice" }, undefined, request);
    await tabRequest(`/tabs/${id}/comments/${id}`, "DELETE", "csrf", undefined, undefined, request);
    await tabRequest(`/comments/${id}/reports`, "POST", "csrf", { reason: "Needs review" }, undefined, request);
    await tabRequest(`/moderation/comments/${id}`, "POST", "csrf", { revision: 0, action: "hide" }, undefined, request);
    expect(request).toHaveBeenCalledTimes(6);
  });
  it("sends no-cache same-origin writes with CSRF", async () => {
    const request = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    await tabRequest("/tabs", "POST", "csrf", draft, undefined, request);
    expect(request).toHaveBeenCalledWith("/api/tabs", expect.objectContaining({ method: "POST", cache: "no-store", credentials: "same-origin", redirect: "error", body: JSON.stringify(draft), headers: expect.objectContaining({ "X-CSRF-Token": "csrf" }) }));
  });
  it("reports edit conflicts and rejects a static-host HTML fallback", async () => {
    await expect(tabRequest("/tabs", "POST", "csrf", draft, undefined, vi.fn().mockResolvedValue(new Response(null, { status: 409 })))).rejects.toThrow("changed");
    await expect(tabRequest("/tabs?song=foo-fighters%2Feverlong", "GET", undefined, undefined, undefined, vi.fn().mockResolvedValue(new Response("<html>")))).rejects.toThrow("not configured");
  });
  it("propagates cancellation and clears timeout", async () => {
    vi.useFakeTimers();
    try {
      const controller = new AbortController();
      const request = vi.fn<typeof fetch>((_url, options) => new Promise<Response>((_resolve, reject) => options?.signal?.addEventListener("abort", () => reject(new Error("aborted")))));
      const promise = tabRequest("/moderation/tabs", "GET", undefined, undefined, controller.signal, request);
      const assertion = expect(promise).rejects.toThrow("aborted"); controller.abort(); await assertion;
      expect(vi.getTimerCount()).toBe(0);
    } finally { vi.useRealTimers(); }
  });
  it("rejects malformed API shapes before rendering", () => {
    expect(() => parseTabList({})).toThrow();
    expect(() => parseTabDetail({ id: "id", song: draft.song, hidden: false, canEdit: true, versions: [] })).toThrow();
    expect(() => parseModerationQueue({ pending: [], reports: [{ reason: {} }], commentReports: [] })).toThrow();
    expect(parseTabList([])).toEqual([]);
    const version = { ...draft, number: 1, status: "pending", createdAt: "2026-10-22" };
    const detail = parseTabDetail({ id: "id", song: draft.song, hidden: false, canEdit: true, versions: [version],
      rating: { count: 2, average: 4.5, viewerRating: 5, canRate: true },
      commentCount: 1,
      comments: [{ id: "comment", body: "Helpful", author: "Player", createdAt: "2026-10-23", canDelete: false }] });
    expect(detail.versions[0].body).toBe(draft.body);
    expect(detail.rating).toEqual({ count: 2, average: 4.5, viewerRating: 5, canRate: true });
    expect(detail.comments[0].author).toBe("Player");
    expect(() => parseTabDetail({ ...detail, rating: { ...detail.rating, average: 6 } })).toThrow("rating");
  });
});
