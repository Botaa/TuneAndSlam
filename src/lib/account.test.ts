import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { accountRequest, favoriteDetails, parseAccountSnapshot, parseFavorites, parseSession } from "./account";
import { SONGS } from "./songs";
import { PRESETS } from "./tunings";

describe("account API boundary",()=>{
  it("requires identity and favorites together and rejects anonymous private data",()=>{
    expect(parseAccountSnapshot({user:null,csrfToken:"t",favorites:[]}).favorites).toEqual([]);
    const snapshot = parseAccountSnapshot({user:{id:"a",displayName:"A"},csrfToken:"t",favorites:[{kind:"tuning",target:"standard"}]});
    expect(snapshot.session.user?.id).toBe("a");
    expect(snapshot.favorites).toHaveLength(1);
    expect(()=>parseAccountSnapshot({user:null,csrfToken:"t",favorites:[{kind:"tuning",target:"standard"}]})).toThrow("private data");
    expect(()=>parseAccountSnapshot({user:{id:"a",displayName:"A"},csrfToken:"t"})).toThrow("snapshot");
  });
  it("rejects unexpected endpoint/method combinations before making a request",async()=>{
    const request=vi.fn<typeof fetch>();
    await expect(accountRequest("/auth/logout","GET",undefined,undefined,request)).rejects.toThrow("Unsupported");
    await expect(accountRequest("/auth/session","DELETE","csrf",undefined,request)).rejects.toThrow("Unsupported");
    expect(request).not.toHaveBeenCalled();
  });
  it("cancels abandoned requests and releases the timeout after completion",async()=>{
    vi.useFakeTimers();
    try {
      const parent = new AbortController();
      const request=vi.fn<typeof fetch>().mockImplementation((_url,options)=>new Promise((_resolve,reject)=>{
        options?.signal?.addEventListener("abort",()=>reject(new DOMException("Aborted","AbortError")),{once:true});
      }));
      const pending=accountRequest("/auth/session","GET",undefined,undefined,request,parent.signal);
      const rejected=expect(pending).rejects.toMatchObject({name:"AbortError"});
      parent.abort();
      await rejected;
      expect(vi.getTimerCount()).toBe(0);
      const success=vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({user:null,csrfToken:"t",favorites:[]}),{headers:{"content-type":"application/json"}}));
      await accountRequest("/auth/session","GET",undefined,undefined,success);
      expect(vi.getTimerCount()).toBe(0);
    } finally { vi.useRealTimers(); }
  });
  it("times out hung account requests instead of leaving controls loading forever",async()=>{
    vi.useFakeTimers();
    try {
      const request=vi.fn<typeof fetch>().mockImplementation((_url,options)=>new Promise((_resolve,reject)=>{
        options?.signal?.addEventListener("abort",()=>reject(new DOMException("Aborted","AbortError")),{once:true});
      }));
      const pending=accountRequest("/auth/session","GET",undefined,undefined,request);
      const rejected=expect(pending).rejects.toMatchObject({name:"AbortError"});
      await vi.advanceTimersByTimeAsync(10000);
      await rejected;
      expect(vi.getTimerCount()).toBe(0);
    } finally { vi.useRealTimers(); }
  });
  it("accepts guest/signed-in sessions but rejects HTML or malformed identities",()=>{
    expect(parseSession({user:null,csrfToken:"token"}).user).toBeNull();
    expect(parseSession({user:{id:"id",displayName:"Name"},csrfToken:"token"}).user?.displayName).toBe("Name");
    for(const value of [null,"<html>",{}, {user:null}, {user:{displayName:"Name"},csrfToken:"t"}, {user:null,csrfToken:""}]) expect(()=>parseSession(value)).toThrow();
  });
  it("validates favorites, deduplicates and safely handles retired catalogue items",()=>{
    expect(parseFavorites([{kind:"song",target:"foo-fighters/everlong"},{kind:"song",target:"foo-fighters/everlong"}])).toHaveLength(1);
    expect(()=>parseFavorites([{kind:"admin",target:"x"}])).toThrow();
    expect(()=>parseFavorites([{kind:"song",target:""}])).toThrow();
    expect(favoriteDetails({kind:"song",target:"https://evil.test"})).toBeNull();
    expect(favoriteDetails({kind:"tuning",target:"standard"})?.href).toBe("/tunings/standard/");
    expect(favoriteDetails({kind:"song",target:"foo-fighters/everlong"})?.href).toBe("/songs/foo-fighters/everlong/");
  });
  it("keeps the server's allowed favorite targets in sync with the bundled catalogue",()=>{
    const catalogue=JSON.parse(readFileSync(new URL("../../api/catalogue.json",import.meta.url),"utf8"));
    expect(catalogue.song.sort()).toEqual(SONGS.map(s=>`${s.artistSlug}/${s.slug}`).sort());
    expect(catalogue.tuning.sort()).toEqual(PRESETS.map(t=>t.id).sort());
  });
  it("sends authenticated writes only to fixed same-origin paths with CSRF and no caching",async()=>{
    const request=vi.fn<typeof fetch>().mockResolvedValue(new Response(null,{status:204}));
    const favorite={kind:"song",target:"foo-fighters/everlong"} as const;
    await accountRequest("/me/favorites","PUT","csrf",favorite,request);
    expect(request).toHaveBeenCalledWith("/api/me/favorites",expect.objectContaining({method:"PUT",credentials:"same-origin",cache:"no-store",redirect:"error",body:JSON.stringify(favorite),headers:expect.objectContaining({"X-CSRF-Token":"csrf","Content-Type":"application/json"})}));
    await accountRequest("/me/favorites","DELETE","csrf",favorite,request);
    expect(request.mock.calls[1][1]?.method).toBe("DELETE");
    await accountRequest("/auth/logout","POST","csrf",undefined,request);
    expect(request.mock.calls[2][0]).toBe("/api/auth/logout");
  });
  it("refuses unprotected mutations and external endpoints before sending a request",async()=>{
    const request=vi.fn<typeof fetch>();
    await expect(accountRequest("/me/favorites","PUT",undefined,undefined,request)).rejects.toThrow("Refresh");
    await expect(accountRequest("https://evil.test","GET",undefined,undefined,request)).rejects.toThrow("Unknown");
    expect(request).not.toHaveBeenCalled();
  });
  it("reports expired sessions, unavailable APIs, CSRF rejection and rate limits without false success",async()=>{
    for(const status of [401,400,403,429,503]) {
      const request=vi.fn<typeof fetch>().mockResolvedValue(new Response(null,{status}));
      await expect(accountRequest("/me/favorites","GET",undefined,undefined,request)).rejects.toMatchObject({status});
    }
    const html=vi.fn<typeof fetch>().mockResolvedValue(new Response("<html>",{headers:{"Content-Type":"text/html"}}));
    await expect(accountRequest("/auth/session","GET",undefined,undefined,html)).rejects.toThrow("not available");
    const offline=vi.fn<typeof fetch>().mockRejectedValue(new TypeError("Offline"));
    await expect(accountRequest("/auth/session","GET",undefined,undefined,offline)).rejects.toThrow("Offline");
  });
});
