/**
 * Batch 263: the phone's own copy of every paper a person may see (frontend lib/keptPapers.ts), on a pretend database.
 * Papers for a border keep their own copy, by borderCopy's own code, exactly as before; this set lives beside it under
 * <person>/<tripId>/kept/… and <person>/<tripId>/kept-index. Made-up people and papers; no browser, no network.
 * The making itself (canvas, pdf.js) is borderCopy's and is stubbed here: what is tested is what is kept, skipped,
 * made again, dropped and claimed, and whose keys are read.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { createHash } from "crypto";
import { readFileSync } from "fs";

// ── A pretend IndexedDB: one store, keys and strings, every key read and written recorded ──
const fake = { data: new Map<string, string>(), reads: [] as string[], writes: [] as string[], failWrites: false };
const db = {
  objectStoreNames: { contains: () => true },
  createObjectStore() { /* one store */ },
  transaction(_store: string, mode: string) {
    const ops: (() => void)[] = [];
    const t: any = {};
    const req = (f: () => unknown) => { const r: any = {}; setTimeout(() => { r.result = f(); r.onsuccess?.(); }); return r; };
    t.objectStore = () => ({
      get: (k: string) => { fake.reads.push(k); return req(() => fake.data.get(k)); },
      count: (k: string) => { fake.reads.push(k); return req(() => (fake.data.has(k) ? 1 : 0)); },
      put: (v: string, k: string) => { ops.push(() => { fake.writes.push(k); fake.data.set(k, v); }); },
      delete: (k: string) => { ops.push(() => { fake.writes.push(`delete ${k}`); fake.data.delete(k); }); },
    });
    setTimeout(() => { if (mode === "readwrite" && fake.failWrites) { t.onerror?.(); return; } ops.forEach((o) => o()); t.oncomplete?.(); });
    return t;
  },
};
(globalThis as any).indexedDB = { open() { const r: any = {}; setTimeout(() => { r.result = db; r.onupgradeneeded?.(); r.onsuccess?.(); }); return r; } };
const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, String(v)), removeItem: (k: string) => store.delete(k) };
const signIn = (who: string) => store.set("wander_token", `x.${Buffer.from(JSON.stringify({ travelerId: who })).toString("base64")}.y`);

const K = await import("../../frontend/src/lib/keptPapers.ts");
const { borderCopyParts: B } = await import("../../frontend/src/lib/borderCopy.ts");

const T = "trip263";
const paper = (id: string, o: Record<string, unknown> = {}) => ({ id, title: `Paper ${id}`, summary: "made up", dayDate: "2027-01-01", town: "Town A", authorName: "Ken",
  mine: true, pdf: false, createdAt: `2026-12-3${id.length % 2}T09:00:00.000Z`, url: `/api/papers/file/${id}?t=made-up`, smallUrl: null, share: "me" as const,
  version: "2026-12-31T09:00:00.000Z", ...o });
/** The stubs: a file for every paper, each part written as a short string by borderCopy's own put */
let fetched: string[] = [];
const deps = {
  fetchFile: async (p: any) => { fetched.push(p.id); return new Blob(["made-up file"]); },
  make: async (tripId: string, p: any) => {
    const at = (part: string) => `${(globalThis as any).localStorage.getItem("wander_token") ? JSON.parse(Buffer.from(store.get("wander_token")!.split(".")[1], "base64").toString()).travelerId : "nobody"}/${tripId}/kept/${p.id}/${part}`;
    if (!(await B.put(at("file"), "data:image/jpeg;base64,AAAA"))) return null;
    const thumb = await B.put(at("thumb"), "data:image/jpeg;base64,BBBB");
    if (p.pdf) { await B.put(at("page"), "data:image/jpeg;base64,P1"); await B.put(at("page2"), "data:image/jpeg;base64,P2"); await B.put(at("page3"), "data:image/jpeg;base64,P3"); }
    return { file: true as const, page: !!p.pdf, thumb, ...(p.pdf ? { pages: 3, pagesOf: 3 } : {}) };
  },
};
const list = (papers: any[]) => ({ papers, sharedWith: "Larisa" });

beforeEach(() => { fake.reads = []; fake.writes = []; fake.failWrites = false; fetched = []; signIn("personA"); });

describe("what the keeper keeps", () => {
  const photo = paper("p1"), pdf = paper("p22", { pdf: true, title: "Hotel letter" }), border = paper("b1", { border: "Japan" });
  it("every paper not for a border is kept, each with its file; the index holds the paper as the list sent it", async () => {
    fake.data.clear();
    const idx = await K.keepPapers(T, list([photo, pdf, border]), "2027-01-01", { deps });
    expect(idx?.rows.map((r) => r.id).sort()).toEqual(["p1", "p22"]);
    expect(idx?.wanted).toBe(2);
    expect(idx?.listed.map((p) => p.id)).toEqual(["b1"]);
    expect(idx?.rows.find((r) => r.id === "p22")).toMatchObject({ pdf: true, pages: 3, file: true, paper: { title: "Hotel letter" } });
    expect(fake.data.has(`personA/${T}/kept/p1/file`)).toBe(true);
    expect(JSON.parse(fake.data.get(`personA/${T}/kept-index`)!).rows).toHaveLength(2);
    expect(await K.heldOf(T, [photo, pdf])).toBe(2);
  });
  it("a paper for a border is never fetched by the keeper and never written under kept/", async () => {
    expect(fetched).not.toContain("b1");
    expect([...fake.data.keys()].filter((k) => k.includes("/kept/b1"))).toEqual([]);
    await K.keepPapers(T, list([photo, pdf, border]), "2027-01-01", { deps });
    expect(fake.writes.filter((k) => k.includes("/kept/b1"))).toEqual([]);
    expect(fake.writes.filter((k) => !k.includes("/kept"))).toEqual([]);
  });
  it("skipped when unchanged: the same list again fetches nothing", async () => {
    await K.keepPapers(T, list([photo, pdf, border]), "2027-01-01", { deps });
    expect(fetched).toEqual([]);
  });
  it("made again when its version changes (an edited photo), and only that one", async () => {
    const edited = { ...photo, version: "2027-01-01T02:00:00.000Z" };
    const idx = await K.keepPapers(T, list([edited, pdf, border]), "2027-01-01", { deps });
    expect(fetched).toEqual(["p1"]);
    expect(idx?.rows.find((r) => r.id === "p1")?.version).toBe("2027-01-01T02:00:00.000Z");
    // (the old version is never shown for the new one)
    expect(await K.copyFor(T, photo)).toBeNull();
    expect(await K.copyFor(T, edited)).toMatchObject({ key: "kept/p1" });
  });
  it("dropped when gone from the list: its parts, every page, and its row", async () => {
    const idx = await K.keepPapers(T, list([{ ...photo, version: "2027-01-01T02:00:00.000Z" }, border]), "2027-01-01", { deps });
    expect(idx?.rows.map((r) => r.id)).toEqual(["p1"]);
    for (const part of ["file", "thumb", "page", "page2", "page3"]) expect(fake.data.has(`personA/${T}/kept/p22/${part}`)).toBe(false);
  });
  it("a paper that becomes one for a border leaves the kept set (borderCopy keeps it from then on)", async () => {
    const idx = await K.keepPapers(T, list([{ ...photo, version: "2027-01-01T02:00:00.000Z", border: "Japan" }, border]), "2027-01-01", { deps });
    expect(idx?.rows).toEqual([]);
    expect(fake.data.has(`personA/${T}/kept/p1/file`)).toBe(false);
  });
});

describe("nothing is claimed that was not kept", () => {
  it("a phone that refuses every write: no index, no copy, nothing held", async () => {
    fake.failWrites = true;
    const idx = await K.keepPapers("trip263-full", list([paper("f1")]), "2027-01-01", { deps });
    expect(idx).toBeNull();
    expect(await K.savedKept("trip263-full")).toBeNull();
    expect(await K.copyFor("trip263-full", paper("f1"))).toBeNull();
    expect(await K.heldOf("trip263-full", [paper("f1")])).toBe(0);
    expect(await K.papersOnPhone("trip263-full")).toBeNull();
  });
  it("a file that could not be kept, or could not be fetched, is not in the index", async () => {
    const idx = await K.keepPapers("trip263-half", list([paper("h1"), paper("h2")]), "2027-01-01", { deps: { ...deps,
      fetchFile: async (p: any) => (p.id === "h2" ? null : new Blob(["x"])), make: async (t: string, p: any, b: Blob, n: number) => (p.id === "h1" ? null : deps.make(t, p)) } });
    expect(idx?.rows).toEqual([]);
    expect(idx?.wanted).toBe(2);
  });
  it("an index that could not be written claims only what was there before", async () => {
    await K.keepPapers("trip263-idx", list([paper("i1")]), "2027-01-01", { deps });
    let n = 0;
    const idx = await K.keepPapers("trip263-idx", list([paper("i1"), paper("i2")]), "2027-01-01", { deps: { ...deps,
      make: async (t: string, p: any) => { const m = await deps.make(t, p); fake.failWrites = true; n++; return m; } } });
    expect(n).toBe(1);
    expect(idx?.rows.map((r) => r.id)).toEqual(["i1"]);
  });
});

describe("one person's copy is theirs alone", () => {
  it("another person's keys are never read; their papers never listed or opened", async () => {
    signIn("personB");
    await K.keepPapers(T, list([paper("theirs")]), "2027-01-01", { deps });
    signIn("personA");
    fake.reads = [];
    await K.keepPapers(T, list([paper("p1", { version: "2027-01-01T02:00:00.000Z" })]), "2027-01-01", { deps });
    await K.papersOnPhone(T);
    await K.copyFor(T, paper("theirs"));
    await K.heldOf(T, [paper("theirs")]);
    expect(fake.reads.filter((k) => k.startsWith("personB/"))).toEqual([]);
    expect((await K.papersOnPhone(T))?.papers.map((p) => p.id)).not.toContain("theirs");
    expect(await K.copyFor(T, paper("theirs"))).toBeNull();
  });
});

describe("lists and opening with no signal", () => {
  it("today and the days ahead first, soonest first, then the newest", () => {
    const o = K.keepingOrder([paper("old", { dayDate: "2026-12-20", createdAt: "2026-12-20T00:00:00Z" }), paper("tomorrow", { dayDate: "2027-01-02" }),
      paper("nodaynew", { dayDate: null, createdAt: "2026-12-30T00:00:00Z" }), paper("today", { dayDate: "2027-01-01" })] as any, "2027-01-01");
    expect(o.map((p) => p.id)).toEqual(["today", "tomorrow", "nodaynew", "old"]);
  });
  it("a day's page lists that day's papers from the phone, its border papers among them, with whose papers are shared", async () => {
    signIn("personA");
    fake.data.clear();
    await K.keepPapers(T, list([paper("d1"), paper("d2", { dayDate: "2027-01-02" }), paper("bd", { dayDate: "2027-01-02", border: "Japan" })]), "2027-01-01", { deps });
    const day = await K.papersOnPhone(T, "2027-01-02");
    expect(day?.papers.map((p) => p.id).sort()).toEqual(["bd", "d2"]);
    expect(day?.sharedWith).toBe("Larisa");
  });
  it("a paper for a border opens from borderCopy's own copy (read only) when it is that version", async () => {
    fake.data.set(`personA/${T}/index`, JSON.stringify([{ id: "bd", version: "2026-12-31T09:00:00.000Z", pdf: false, page: false, thumb: true, qr: false }]));
    fake.writes = [];
    expect(await K.copyFor(T, paper("bd", { border: "Japan" }))).toMatchObject({ key: "bd", thumb: true });
    expect(await K.copyFor(T, paper("bd", { border: "Japan", version: "2027-01-05T00:00:00.000Z" }))).toBeNull();
    expect(fake.writes).toEqual([]);
  });
});

describe("papers for a border are exactly as they were", () => {
  it("saveBorderCopies is byte for byte the function it was before Batch 263", () => {
    const src = readFileSync(new URL("../../frontend/src/lib/borderCopy.ts", import.meta.url), "utf-8");
    const body = src.slice(src.indexOf("export async function saveBorderCopies"), src.indexOf("\n}\n", src.indexOf("export async function saveBorderCopies")) + 3);
    expect(createHash("sha256").update(body).digest("hex")).toBe(SAVE_BORDER_COPIES_SHA);
  });
});
// (the sha256 of saveBorderCopies in 2.0 at 3a52fb8, before Batch 263)
const SAVE_BORDER_COPIES_SHA = "84fbdbe1e478acc3ebe40bddb4746d94f7bd76eef821d65b5f9d157cb5582e7e";
