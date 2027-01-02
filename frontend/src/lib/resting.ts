/**
 * A page nobody is looking at stops asking the server (Batch 267, a second piece). A Wander page left open in Safari on
 * a Mac nobody sat at kept production's database awake 266 of 300 minutes: its live stream, opened again each time
 * Railway ended it, and the phone keeper's half-hourly timer, each counted as someone using Wander. Ken: "I am the main
 * user… absolutely it should not stay awake."
 *
 * The page RESTS when it has been hidden for 2 minutes without a break, or when nobody has touched it for 60 minutes
 * (60, not less: a person may watch Scout tell the long story for half an hour without touching the screen). It leaves
 * rest the moment it is shown again or touched, says so on the window (`wander:awake`), and runs each `onAwake`, so every
 * screen is current again with no tap asked of anyone. Resting begins by one small timer of its own (a look every 30
 * seconds, and one at the 2 minutes of a hidden page) and is said as `wander:resting`.
 *
 * The listeners only note the time: passive, on window, in capture. They never stop or change an event, and nothing
 * about the keyboard, the viewport, fixed elements or scrolling changes (the iPhone rule).
 */
export const HIDDEN_REST_MS = 2 * 60_000;
export const UNTOUCHED_REST_MS = 60 * 60_000;
const LOOK_MS = 30_000;
export const RESTING = "wander:resting";
export const AWAKE = "wander:awake";
const INPUTS = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;

let started = false;
let isResting = false;
let lastTouch = 0;
let hiddenSince: number | null = null;
let hiddenLook: ReturnType<typeof setTimeout> | null = null;
const onWake = new Set<{ run: () => void }>();

const shown = () => typeof document === "undefined" || document.visibilityState !== "hidden";

function look() {
  if (isResting) return;
  const now = Date.now();
  if ((hiddenSince !== null && now - hiddenSince >= HIDDEN_REST_MS) || now - lastTouch >= UNTOUCHED_REST_MS) {
    isResting = true;
    window.dispatchEvent(new Event(RESTING));
  }
}

function wake() {
  lastTouch = Date.now();
  if (!isResting) return;
  isResting = false;
  window.dispatchEvent(new Event(AWAKE));
  for (const w of [...onWake]) {
    try { w.run(); } catch (e) { console.warn("[resting] a screen's catch-up failed:", e); }
  }
}

function onVisibility() {
  if (shown()) {
    hiddenSince = null;
    if (hiddenLook) { clearTimeout(hiddenLook); hiddenLook = null; }
    wake();
  } else if (hiddenSince === null) {
    hiddenSince = Date.now();
    if (hiddenLook) clearTimeout(hiddenLook);
    hiddenLook = setTimeout(() => { hiddenLook = null; look(); }, HIDDEN_REST_MS);
  }
}

/** Begin noting when the page is looked at (main.tsx, once; any call below starts it too) */
export function startResting() {
  if (started || typeof window === "undefined" || typeof document === "undefined") return;
  started = true;
  lastTouch = Date.now();
  for (const k of INPUTS) window.addEventListener(k, wake, { passive: true, capture: true });
  document.addEventListener("visibilitychange", onVisibility);
  if (!shown()) onVisibility();
  setInterval(look, LOOK_MS);
}

/** True while nobody is looking at this page: nothing asks the server */
export function resting(): boolean {
  startResting();
  return isResting;
}

/** Runs `run` once each time the page leaves rest; returns the stop */
export function onAwake(run: () => void): () => void {
  startResting();
  const w = { run };
  onWake.add(w);
  return () => { onWake.delete(w); };
}
