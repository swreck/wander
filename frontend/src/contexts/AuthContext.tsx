import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { api } from "../lib/api";
import { signInWithPasskey, markSignedInWith } from "../lib/passkeys";
import { whoIs } from "../lib/offlineStore";
import { forgetSamples } from "../lib/samples";
import { ADOPTED_AT_LOAD, writeIconKey, clearIconKey, confirmIconKey } from "../lib/iconKey";

interface User {
  code: string;
  displayName: string;
  travelerId?: string;
  role?: string; // "planner" | "traveler"
  /** Following their current trip from home (Batch 220, Dec 18 2026): the person they follow, that person and the
   *  trip's other planners for the words, and whether Scout answers them yet. Absent for everyone on the trip. */
  follows?: string;
  /** the trip they follow (their current trip): lib/following.ts keeps the phone from asking for what it is never sent */
  followsTripId?: string;
  followsNames?: string[];
  scout?: boolean;
  /** On no trip, and only ever joined a trip from an invitation, or their traveler row is gone (Batch 232r PART TWO):
   *  they meet plain words, never the screen for making a trip. Absent for everyone else. */
  invitedNoTrip?: boolean;
}

/** Whose trip the screens are drawn for: the person this phone's person follows from home, else themselves */
export const viewerOf = (u: { follows?: string; displayName?: string } | null | undefined): string | undefined => u?.follows || u?.displayName;
/** Whose a line of the day is: "Yours · Ken & Larisa" to the people it is for, "For Ken & Larisa" to the others, and
 *  the names alone to someone following from home, whose it is not */
export const whoseWords = (mine: boolean, names: string, fromHome: boolean) => (!mine ? `For ${names}` : fromHome ? names : `Yours · ${names}`);
/** "Ken and Larisa" */
export const namesAnd = (a: string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (code: string) => Promise<void>;
  loginWithPasskey: () => Promise<void>;
  loginWithToken: (token: string, displayName: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Who this phone last saw signed in. With it, Wander opens at once and checks in the background,
  // so a slow or stuck check never leaves a blank screen.
  const savedMe = (): User | null => {
    try {
      if (!localStorage.getItem("wander_token")) return null;
      const cached = localStorage.getItem("wander_me");
      return cached ? JSON.parse(cached) : null;
    } catch { return null; }
  };
  const [user, setUser] = useState<User | null>(savedMe);
  // Only wait when there's a token to verify and no saved copy to open with.
  // No token = skip straight to login page (no intermediate null render).
  const [loading, setLoading] = useState(() => !!localStorage.getItem("wander_token") && !savedMe());

  useEffect(() => {
    const token = localStorage.getItem("wander_token");
    if (token) {
      // (only while the sign-in it asked about is still this phone's: an answer landing after a sign-out brought the
      // person back, half signed in, on a screen with no way forward — tourist76, Oct 15 2026)
      const still = () => localStorage.getItem("wander_token") === token;
      api.get<User>("/auth/me")
        .then((u) => {
          if (!still()) return;
          setUser(u);
          // (a Home Screen icon's first open took the sign-in Safari's cookie carried in, as Wander loaded, before anything
          // read page storage: lib/iconKey, Batch 232q. Once the server has said who it is, it has signed in on this
          // phone, said as every sign-in is)
          if (ADOPTED_AT_LOAD) { confirmIconKey(); api.post("/auth/login-event", {}).catch(() => {}); }
        })
        .catch((err: Error) => {
          if (!still()) return;
          // Only a real "not authorized" answer signs someone out (api.ts has already
          // cleared the token in that case). A weak signal, a timeout, or a check cut off
          // by a quick reload must not erase the sign-in — fall back to who we last saw here.
          if (err?.message === "Unauthorized") { setUser(null); return; }
          try {
            const cached = localStorage.getItem("wander_me");
            if (cached) setUser(JSON.parse(cached));
          } catch { /* unreadable cache — stay signed out of the UI, token kept for next try */ }
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  // A switch of trip: the role is this person's role on their current trip, so it's asked again (Nov 16 2026). A
  // failed ask keeps the role they had.
  useEffect(() => {
    const again = () => {
      const token = localStorage.getItem("wander_token");
      if (!token) return;
      api.get<User>("/auth/me").then((u) => { if (localStorage.getItem("wander_token") === token) setUser(u); }).catch(() => { /* keep */ });
    };
    window.addEventListener("wander:trip-switched", again);
    // (and when the server says this person follows the trip from home and this phone didn't know: lib/api.ts)
    window.addEventListener("wander:who-again", again);
    return () => { window.removeEventListener("wander:trip-switched", again); window.removeEventListener("wander:who-again", again); };
  }, []);

  // Keep a copy of who's signed in on this device, so a failed check on a weak signal
  // can fall back to it instead of showing the login screen.
  useEffect(() => {
    if (!user) return;
    try { localStorage.setItem("wander_me", JSON.stringify(user)); } catch { /* storage unavailable */ }
    // (…and the sign-in in the cookie an iPhone copies to a Home Screen icon when it is added: lib/iconKey)
    try { writeIconKey(localStorage.getItem("wander_token")); } catch { /* storage unavailable */ }
    // …and the name as Wander has it now (Oct 10: "Andy B" became "Andy" — a phone kept the old name, and the Maybes
    // dot counted his own additions as someone else's)
    try { if (user.displayName && localStorage.getItem("wander_user") !== user.displayName) localStorage.setItem("wander_user", user.displayName); } catch { /* storage unavailable */ }
  }, [user]);

  // The phone's saved copies of what Wander read belong to the person signed in — when someone else signs in (or the
  // person signs out) they go. On a phone handed to someone else they showed the last person's things with no signal
  // (privacy testers, Oct 1 2026: after sign-out, and after "Switch to Andy"). Pictures of places and the app itself
  // stay; the four's own photos and the lists of them go (tourist75, Oct 15 2026).
  function forgetPhoneCopies(ids: (string | null | undefined)[] = []) {
    // (and everything kept for the person leaving — their Scout chat, words left unsent in Scout's box, their notes'
    // copy: anything named with their id. user-ken1, Oct 16: after Ken signed out, his whole Scout chat and an unsent
    // draft were still on the phone Andy then used — not shown to Andy, but not his to keep there)
    const theirs = ids.filter((x): x is string => !!x && x.length > 3);
    // (samples are held in memory only, per person; they go with the person who leaves — S2c)
    forgetSamples();
    try {
      Object.keys(localStorage)
        // (and the phone's note of whether they're the trip's organizer — kept, Ken signing in after Andy was told to "Tell
        // Ken"; user-ken2)
        // (and Home's kept copy, which names them as the trip's owner and planner, and their phrase card's list — both
        // stayed until the next person signed in; user-ken3)
        .filter((k) => k.startsWith("wander:photos:") || k === "wander-chat" || k.startsWith("wander-chat:") || k === "wander:tell-ken" || k === "wander:home-copy" || k.startsWith("wander:phrase-added") || theirs.some((id) => k.includes(id)))
        .forEach((k) => localStorage.removeItem(k));
    } catch { /* storage unavailable */ }
    if (typeof caches !== "undefined") {
      caches.keys().then((names) => Promise.all(names.filter((n) => n.startsWith("wander-api") || n.startsWith("wander-days") || n.startsWith("wander-photos")).map((n) => caches.delete(n)))).catch(() => { /* nothing kept */ });
      // (a photo still on its way at sign-out lands after that and makes the store again — tourist77: Andy's private one
      // was there 8 s later; cleared again once those have landed)
      for (const wait of [10_000, 30_000]) setTimeout(() => { caches.delete("wander-photos-v1").catch(() => { /* nothing kept */ }); }, wait);
    }
  }
  function keepToken(token: string) {
    const before = whoIs(localStorage.getItem("wander_token"));
    if (before && before !== whoIs(token)) forgetPhoneCopies([before, savedMe()?.travelerId]);
    localStorage.setItem("wander_token", token);
    // (at once: an icon added straight after "Let's go" carries it in; lib/iconKey)
    writeIconKey(token);
  }

  async function login(code: string) {
    const res = await api.post<{ token: string; displayName: string; travelerId?: string; role?: string }>("/auth/login", { code });
    keepToken(res.token);
    localStorage.setItem("wander_user", res.displayName);
    setUser({ code, displayName: res.displayName, travelerId: res.travelerId, role: res.role });
    markSignedInWith("name");
    // Record login event (best-effort)
    api.post("/auth/login-event", {}).catch(() => {});
  }

  async function loginWithPasskey() {
    const res = await signInWithPasskey();
    localStorage.removeItem("wander_me");
    keepToken(res.token);
    localStorage.setItem("wander_user", res.displayName);
    setUser({ code: res.displayName, displayName: res.displayName, travelerId: res.travelerId, role: res.role });
    markSignedInWith("passkey");
    api.post("/auth/login-event", {}).catch(() => {});
  }

  function loginWithToken(token: string, displayName: string) {
    keepToken(token);
    localStorage.setItem("wander_user", displayName);
    // Forget the saved copy of whoever was signed in before, so a weak signal can't bring them back
    localStorage.removeItem("wander_me");
    markSignedInWith("link");
    // Refresh user data from /me to get travelerId and role (only while this sign-in is still the phone's)
    api.get<User>("/auth/me")
      .then((u) => { if (localStorage.getItem("wander_token") === token) setUser(u); })
      .catch(() => { if (localStorage.getItem("wander_token") === token) setUser({ code: displayName, displayName }); });
    // Record login event (best-effort)
    api.post("/auth/login-event", {}).catch(() => {});
  }

  function logout() {
    // (who is leaving, read before their sign-in is gone — so what the phone kept for them goes too)
    const leaving = [whoIs(localStorage.getItem("wander_token")), savedMe()?.travelerId, user?.travelerId];
    localStorage.removeItem("wander_token");
    localStorage.removeItem("wander_user");
    localStorage.removeItem("wander_me");
    // (signing out is the person's word: an icon added after this opens on the sign-in screen)
    clearIconKey();
    forgetPhoneCopies(leaving);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, loginWithPasskey, loginWithToken, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

/** Following the current trip from home: whom, said as "Ken and Larisa", and whether Scout answers. null for everyone
 *  on the trip. Someone following sees the plan and changes nothing: each screen hides what is not theirs. */
export function useFollowing(): { name: string; they: string; scout: boolean } | null {
  const u = useAuth().user;
  if (!u?.follows) return null;
  return { name: u.follows, they: namesAnd(u.followsNames?.length ? u.followsNames : [u.follows]), scout: u.scout === true };
}
