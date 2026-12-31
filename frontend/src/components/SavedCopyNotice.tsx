/**
 * A quiet, lasting line while the phone has no signal: what's on screen is the copy this phone
 * saved, and from when — so nobody mistakes last night's plan for the latest. It stays until the
 * signal is back (then goes at once). A merely slow answer isn't called "no signal": the phone's
 * saved copy shows and quietly refreshes (the offline helper in sw.ts marks saved answers; api.ts
 * announces them with the time they were saved).
 */

import { useEffect, useState } from "react";
import useScoutDocked from "../hooks/useScoutDocked";
import { openPhoneHolds } from "../lib/phoneKeeper";

function when(savedAt: string | null) {
  if (!savedAt) return "";
  const d = new Date(savedAt);
  if (isNaN(d.getTime())) return "";
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay
    ? ` at ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`
    : ` ${d.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}`;
}

export default function SavedCopyNotice() {
  const [offline, setOffline] = useState(() => typeof navigator !== "undefined" && navigator.onLine === false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  // Scout's bar says "No signal" itself while it shows — one floating layer at a time
  const scoutDocked = useScoutDocked();

  useEffect(() => {
    const onSaved = (e: Event) => setSavedAt((prev) => prev ?? ((e as CustomEvent).detail?.savedAt || null));
    const goOffline = () => setOffline(true);
    const goOnline = () => { setOffline(false); setSavedAt(null); };
    window.addEventListener("wander:saved-copy", onSaved);
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("wander:saved-copy", onSaved);
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  // Room under the page for the notice, so the last line can scroll clear of it (round 13: on a small phone it covered
  // Home's "Tonight" line)
  const showing = offline && !scoutDocked;
  useEffect(() => {
    if (!showing) return;
    const before = document.body.style.paddingBottom;
    document.body.style.paddingBottom = "48px";
    return () => { document.body.style.paddingBottom = before; };
  }, [showing]);

  if (!showing) return null;
  return (
    // (Batch 263: a tap opens "With no signal", what this phone has — the same look and place as before)
    <button
      type="button"
      onClick={openPhoneHolds}
      aria-live="polite"
      data-saved-copy-notice
      // Wraps inside the screen with a margin (round 12: kept to one line, large text ran it off both edges —
      // "gnal — showing what this phone saved Thu, Oct 1, 7:5")
      // (44 points to tap: the room is above the pill, which looks and sits as it did; on Home at 402 it was 28 tall)
      className="fixed left-1/2 -translate-x-1/2 z-[54] min-h-[44px] flex items-end justify-center w-max max-w-[calc(100vw-2rem)]"
      // (and above Today's Now button while it shows: --now-button, NowButton)
      style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 60px + var(--scout-dock, 0px) + var(--now-button, 0px))" }}
    >
      <span className="block rounded-2xl bg-[#514636] text-white shadow px-3 py-1.5 text-xs text-center">No signal. Showing what this phone saved{when(savedAt)} ›</span>
    </button>
  );
}
