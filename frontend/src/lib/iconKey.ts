/**
 * The sign-in a Home Screen icon carries in (Batch 232q, P1).
 *
 * Wander keeps a person's sign-in in page storage (wander_token). An iPhone gives a Home Screen web app its own storage,
 * apart from Safari's, so an icon added before Face ID was set up opened signed out, and nothing on that screen was a
 * step the person could take (a reader walking as a traveler, Dec 20 2026: "I would have been fairly sure this is Ken's hobby that
 * doesn't quite work"). WebKit copies one thing into the new web app when "Add to Home Screen" is tapped: the site's
 * cookies ("WebKit Features in Safari 17.2", iOS 17.2 and later: "the cookies are copied over, including the information
 * about login state … No other kind of local storage is copied over").
 *
 * So while a person is signed in, the page also keeps the sign-in it already holds in a cookie of its own. The server
 * never reads it (no route reads a cookie); it is the token page storage holds, so nothing new is exposed. The icon's
 * first open finds no token in its own page storage and this cookie, takes the sign-in from it, and opens the person's
 * Home. A token already in page storage always wins: no one is ever switched to another person by it. Signing out
 * clears it, so a signed-out icon never signs anyone back in by itself.
 *
 * Safari keeps a cookie a page writes for 7 days at most, so it is written again at every signed-in open.
 */

export const ICON_KEY = "wander_key";
const YEAR = 365 * 24 * 60 * 60;

/** A sign-in's shape: three dot-separated base64url parts. Anything else in the cookie is not taken. */
const looksLikeSignIn = (v: string | null | undefined): v is string => !!v && /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(v);

const secure = () => (typeof location !== "undefined" && location.protocol === "https:" ? "; Secure" : "");

/** The sign-in this page's cookie holds, or null */
export function readIconKey(): string | null {
  try {
    const hit = document.cookie.split(";").map((c) => c.trim()).find((c) => c.startsWith(`${ICON_KEY}=`));
    const v = hit ? decodeURIComponent(hit.slice(ICON_KEY.length + 1)) : null;
    return looksLikeSignIn(v) ? v : null;
  } catch { return null; }
}

/** Keep this sign-in in the cookie too (written again at each signed-in open) */
export function writeIconKey(token: string | null | undefined) {
  if (!looksLikeSignIn(token)) return;
  try {
    if (readIconKey() === token && sessionStorage.getItem(ICON_KEY) === "written") return;
    document.cookie = `${ICON_KEY}=${encodeURIComponent(token)}; Path=/; Max-Age=${YEAR}; SameSite=Strict${secure()}`;
    sessionStorage.setItem(ICON_KEY, "written");
  } catch { /* cookies off: the icon opens on the sign-in screen, as before */ }
}

/** Signing out, or a sign-in turned away: the cookie goes with it */
export function clearIconKey() {
  try {
    document.cookie = `${ICON_KEY}=; Path=/; Max-Age=0; SameSite=Strict${secure()}`;
    sessionStorage.removeItem(ICON_KEY);
  } catch { /* nothing kept */ }
}

/** The name a sign-in was made for (its middle part), or null */
export function nameIn(token: string): string | null {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Array.from(atob(part + "===".slice((part.length + 3) % 4)), (c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"));
    const name = (JSON.parse(decodeURIComponent(bytes.join(""))) as { displayName?: unknown }).displayName;
    return typeof name === "string" && name.trim() ? name : null;
  } catch { return null; }
}

/** A first open with nothing in page storage: the sign-in the cookie carried in becomes this page's, with the name it
 *  was made for (lib/startSimple reads the name when Wander loads, to choose the person's Home). Returns whether it did.
 *  A token already here always wins. */
export function adoptIconKey(): boolean {
  try {
    if (localStorage.getItem("wander_token")) return false;
    const key = readIconKey();
    const name = key ? nameIn(key) : null;
    if (!key || !name) return false;
    localStorage.setItem("wander_token", key);
    localStorage.setItem("wander_user", name);
    return true;
  } catch { return false; }
}

/** Done once, as Wander loads, before any other part of it reads page storage (main.tsx imports this module first) */
export const ADOPTED_AT_LOAD: boolean = typeof window !== "undefined" && typeof document !== "undefined" && adoptIconKey();
