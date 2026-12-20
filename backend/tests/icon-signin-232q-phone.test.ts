/**
 * Batch 232q, P1: the Home Screen icon opens the person's own Wander.
 * A reader walking as a traveler (Dec 20 2026) opened the invitation in Safari, tapped "Let's go", and added the icon.
 * That evening the icon opened on "Sign in with Face ID" over a photo of Mount Fuji; Face ID refused him; the words sent
 * him to "the link or code you were sent" (he was sent nothing: it was shown on Ken's phone).
 * Why: the sign-in lives in page storage (wander_token), and an iPhone gives a Home Screen web app its own storage. What
 * WebKit does copy into the new web app when "Add to Home Screen" is tapped is the site's cookies ("WebKit Features in
 * Safari 17.2": "the cookies are copied over, including the information about login state … No other kind of local
 * storage is copied over"). So while signed in, Wander keeps the same sign-in in a cookie of its own; the icon's first
 * open takes it (lib/iconKey). A token already on the phone always wins; signing out clears it.
 * Here: the phone's own AuthContext and LoginPage, read straight from frontend/src, with page storage, a cookie jar,
 * window and fetch as stand-ins. "Opening the icon" is a fresh load of the modules over an empty page storage and a copy
 * of Safari's cookie jar, as WebKit makes it. B232Q_SRC points at 01ab646's copy, to see it fail.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { createElement } from "../../frontend/node_modules/react/index.js";
import { renderToStaticMarkup } from "../../frontend/node_modules/react-dom/server.js";
import { MemoryRouter } from "../../frontend/node_modules/react-router-dom/dist/index.js";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;

// ── the phone's stand-ins ──
const mapStore = () => {
  const m = new Map<string, string>();
  return { m, api: { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, String(v)); }, removeItem: (k: string) => { m.delete(k); }, clear: () => m.clear(), key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; } } };
};
let local = mapStore();
let session = mapStore();
/** A cookie jar as a page sees it: what a page writes, with its attributes kept to look at */
type Cookie = { value: string; attrs: string };
let jar = new Map<string, Cookie>();
const doc = Object.assign(new EventTarget(), { visibilityState: "visible" });
Object.defineProperty(doc, "cookie", {
  get() { return [...jar].map(([k, c]) => `${k}=${c.value}`).join("; "); },
  set(line: string) {
    const [pair, ...attrs] = line.split(";").map((x) => x.trim());
    const eq = pair.indexOf("=");
    const name = pair.slice(0, eq), value = pair.slice(eq + 1);
    const maxAge = attrs.find((a) => /^max-age=/i.test(a));
    if (maxAge && Number(maxAge.split("=")[1]) <= 0) jar.delete(name);
    else jar.set(name, { value, attrs: attrs.join("; ") });
  },
});
const win = Object.assign(new EventTarget(), { location: { protocol: "https:", href: "https://wander.example/", pathname: "/", search: "", hash: "", replace: vi.fn() } });
Object.defineProperty(globalThis, "localStorage", { get: () => local.api, configurable: true });
Object.defineProperty(globalThis, "sessionStorage", { get: () => session.api, configurable: true });
(globalThis as any).window = win;
(globalThis as any).document = doc;
(globalThis as any).location = win.location;
let standalone = false;
vi.stubGlobal("navigator", { onLine: true, get standalone() { return standalone; }, userAgent: "iPhone" });

/** A sign-in as the server makes one: three base64url parts, the middle one naming the person */
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
const signIn = (name: string, id: string) => `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ code: name, displayName: name, travelerId: id })}.c2lnbmF0dXJl`;
const ANDY = signIn("Andy", "t-andy-0001");
const KEN = signIn("Ken", "t-ken-0001");

let status401 = false;
const asked: string[] = [];
(globalThis as any).fetch = vi.fn(async (u: any, init?: any) => {
  const url = String(u);
  asked.push(`${init?.method || "GET"} ${url}`);
  if (status401) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { "content-type": "application/json" } });
  if (url.endsWith("/auth/me")) {
    const t = String(init?.headers?.Authorization || init?.headers?.authorization || "").replace(/^Bearer /, "");
    const who = t === KEN ? "Ken" : "Andy";
    return new Response(JSON.stringify({ code: who, displayName: who, travelerId: `t-${who.toLowerCase()}-0001` }), { status: 200, headers: { "content-type": "application/json" } });
  }
  if (url.includes("login-methods")) return new Response(JSON.stringify({ nameLogin: false }), { status: 200, headers: { "content-type": "application/json" } });
  return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
});

/** Wander loads: every module fresh (a new page), as main.tsx loads it. Returns the sign-in the screens read first. */
async function load() {
  vi.resetModules();
  const A: any = await import(`${SRC}/contexts/AuthContext.tsx`);
  let ctx: any = null;
  const Probe = () => { ctx = A.useAuth(); return createElement("i", null, ctx.user ? `in:${ctx.user.displayName}` : ctx.loading ? "checking" : "out"); };
  const html = renderToStaticMarkup(createElement(A.AuthProvider, null, createElement(Probe)));
  return { A, ctx, shown: html.replace(/<\/?i>/g, "") };
}
/** "Add to Home Screen": a new web app, its page storage empty, its cookie jar a copy of Safari's */
function addToHomeScreen() {
  const copied = new Map(jar);
  local = mapStore(); session = mapStore(); jar = copied; standalone = true;
}
const keyCookie = () => jar.get("wander_key");

beforeEach(() => { local = mapStore(); session = mapStore(); jar = new Map(); standalone = false; status401 = false; asked.length = 0; });

describe("Safari: signing in keeps the sign-in where an iPhone copies it to a new icon", () => {
  it("\"Let's go\" (a sign-in from the invitation): the cookie holds this sign-in, first-party, Secure, SameSite=Strict, for the whole site", async () => {
    const { ctx } = await load();
    ctx.loginWithToken(ANDY, "Andy");
    expect(local.m.get("wander_token")).toBe(ANDY);
    const c = keyCookie();
    expect(c?.value && decodeURIComponent(c.value)).toBe(ANDY);
    expect(c!.attrs).toMatch(/Path=\//);
    expect(c!.attrs).toMatch(/SameSite=Strict/);
    expect(c!.attrs).toMatch(/Secure/);
  });

  it("Face ID sign-in on the sign-in screen: as before (the token, the name), and the cookie too", async () => {
    vi.resetModules();
    vi.doMock(`${SRC}/lib/passkeys.ts`, async () => ({
      ...(await vi.importActual<any>(`${SRC}/lib/passkeys.ts`)),
      signInWithPasskey: async () => ({ token: KEN, displayName: "Ken", travelerId: "t-ken-0001", role: "planner" }),
    }));
    const A: any = await import(`${SRC}/contexts/AuthContext.tsx`);
    let ctx: any = null;
    const Probe = () => { ctx = A.useAuth(); return null; };
    renderToStaticMarkup(createElement(A.AuthProvider, null, createElement(Probe)));
    await ctx.loginWithPasskey();
    vi.doUnmock(`${SRC}/lib/passkeys.ts`);
    expect(local.m.get("wander_token")).toBe(KEN);
    expect(local.m.get("wander_user")).toBe("Ken");
    expect(decodeURIComponent(keyCookie()?.value || "")).toBe(KEN);
  });
});

describe("the icon's first open: its own Home, with no Face ID, no code and no message to find", () => {
  it("signed in in Safari, then Add to Home Screen: the icon opens signed in as that person, with their name", async () => {
    (await load()).ctx.loginWithToken(ANDY, "Andy");
    addToHomeScreen();
    const { shown } = await load();
    expect(shown).not.toBe("out");
    expect(local.m.get("wander_token")).toBe(ANDY);
    expect(local.m.get("wander_user")).toBe("Andy");
  });

  // (it also says so as every sign-in does, a POST to /auth/login-event, from an effect a page drawn here never runs:
  // the walk in a browser checks it)
});

describe("nobody already using Wander changes", () => {
  it("an icon that already holds a sign-in (every later open): it stays, and a cookie naming someone else never switches it", async () => {
    local.m.set("wander_token", KEN);
    local.m.set("wander_user", "Ken");
    local.m.set("wander_me", JSON.stringify({ code: "Ken", displayName: "Ken", travelerId: "t-ken-0001" }));
    jar.set("wander_key", { value: encodeURIComponent(ANDY), attrs: "Path=/" });
    const { shown } = await load();
    expect(shown).toBe("in:Ken");
    expect(local.m.get("wander_token")).toBe(KEN);
    expect(local.m.get("wander_user")).toBe("Ken");
  });

  it("an existing wander_token with no cookie at all opens as before: at once, from the copy of who was here", async () => {
    local.m.set("wander_token", KEN);
    local.m.set("wander_me", JSON.stringify({ code: "Ken", displayName: "Ken", travelerId: "t-ken-0001" }));
    const { shown } = await load();
    expect(shown).toBe("in:Ken");
  });

  it("no sign-in anywhere: the sign-in screen, as before", async () => {
    const { shown } = await load();
    expect(shown).toBe("out");
  });
});

describe("signing out is the person's word", () => {
  it("sign-out clears the cookie: an icon added after it, or this page opened again, opens signed out", async () => {
    const first = await load();
    first.ctx.loginWithToken(ANDY, "Andy");
    expect(keyCookie()).toBeTruthy();
    first.ctx.logout();
    expect(keyCookie()).toBeUndefined();
    expect((await load()).shown).toBe("out");
    addToHomeScreen();
    expect((await load()).shown).toBe("out");
  });

  it("a sign-in the server turns away clears the cookie with it", async () => {
    (await load()).ctx.loginWithToken(ANDY, "Andy");
    expect(keyCookie()).toBeTruthy();
    status401 = true;
    const api: any = await import(`${SRC}/lib/api.ts`);
    await api.api.get("/trips").catch(() => null);
    expect(local.m.get("wander_token")).toBeUndefined();
    expect(keyCookie()).toBeUndefined();
  });

  it("a cookie that does not hold a sign-in is never taken", async () => {
    jar.set("wander_key", { value: "not-a-sign-in", attrs: "Path=/" });
    standalone = true;
    expect((await load()).shown).toBe("out");
    expect(local.m.get("wander_token")).toBeUndefined();
  });
});

// ── the sign-in screen, for a person the icon could not sign in ──
async function signInScreen() {
  vi.resetModules();
  const L: any = await import(`${SRC}/pages/LoginPage.tsx`);
  const A: any = await import(`${SRC}/contexts/AuthContext.tsx`);
  const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(A.AuthProvider, null, createElement(L.default))));
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').trim();
}
async function signInHtml() {
  vi.resetModules();
  const L: any = await import(`${SRC}/pages/LoginPage.tsx`);
  const A: any = await import(`${SRC}/contexts/AuthContext.tsx`);
  return renderToStaticMarkup(createElement(MemoryRouter, null, createElement(A.AuthProvider, null, createElement(L.default))));
}

describe("the sign-in screen's words start from where the person is", () => {
  it("in the icon: Safari, where Wander is open for them; the gear on Home; the button's own words; or ask Ken", async () => {
    standalone = true;
    const words = await signInScreen();
    expect(words).toContain("To open Wander here, go to Safari, where Wander is open for you.");
    expect(words).toContain("Tap the gear at the top of Home, then Set up Face ID on this phone .");
    expect(words).toContain("Ask Ken to show you your invitation again.");
    expect(words).not.toMatch(/link or code you were sent/i);
    expect(words).not.toMatch(/personal (Wander )?link/i);
  });

  it("in Safari: ask Ken to show the invitation again, then Let's go; never a link or code the person was not sent", async () => {
    const words = await signInScreen();
    expect(words).toContain("First time on this phone? Ask Ken to show you your Wander invitation again, then tap Let's go.");
    expect(words).not.toMatch(/link or code you were sent/i);
    expect(words).not.toMatch(/personal (Wander )?link/i);
  });
});

describe("the photo behind the sign-in screen", () => {
  it("a phone that holds nothing (an icon's first open): a plain warm ground, no photo of Japan", async () => {
    standalone = true;
    const html = await signInHtml();
    expect(html).not.toMatch(/unsplash/);
    expect(html).not.toMatch(/background-image/);
  });

  it("a phone that holds the trip's first city's photo: that photo", async () => {
    local.m.set("wander:first-city", "city-hanoi");
    local.m.set("wander:city-photo-info:city-hanoi", JSON.stringify({ image: "/api/city-photo/city-hanoi/image?v=abc", place: "A lake", credit: "Photo: someone" }));
    const html = await signInHtml();
    expect(html).not.toMatch(/unsplash/);
    expect(html).toContain("/api/city-photo/city-hanoi/image?v=abc");
  });
});
