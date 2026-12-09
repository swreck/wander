/**
 * The day's short story, on or off, in Settings (Ken, Dec 5 2026: the card's "Want these to stop?" ends them; this brings
 * them back). Shown only on a trip that has them.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { eggCache, setEggsOff } from "../lib/eggs";

export default function EggSettings() {
  const navigate = useNavigate();
  const [tripId] = useState<string | null>(() => { try { return localStorage.getItem("wander:last-trip-id"); } catch { return null; } });
  const [off, setOff] = useState<boolean | null>(() => { const c = tripId ? eggCache(tripId) : null; return c && (c.off || c.cards.length) ? c.off : null; });
  // The card's "Want these to stop?" can be tapped while this screen is open: the switch follows it (Batch 159)
  useEffect(() => {
    const heard = (e: Event) => { const d = (e as CustomEvent).detail; if (d?.tripId === tripId) setOff(!!d.off); };
    window.addEventListener("wander:eggs-off", heard);
    return () => window.removeEventListener("wander:eggs-off", heard);
  }, [tripId]);
  if (!tripId || off === null) return null;
  const flip = () => { setEggsOff(tripId, !off); setOff(!off); };
  return (
    <section>
      {/* Ken (Dec 5 2026): "a button that says My WanderMints" */}
      <button onClick={() => navigate("/mints")}
        className="w-full min-h-[52px] flex items-center justify-between gap-3 px-4 rounded-xl bg-white border border-[#e0d8cc] text-left">
        <span>
          <span className="block text-sm font-medium text-[#3a3128]">My WanderMints</span>
          <span className="block text-xs text-[#6b5d4a] mt-0.5">Every one you've had on this trip</span>
        </span>
        <span className="text-[#6b5d4a]" aria-hidden>›</span>
      </button>
      <button role="switch" aria-checked={!off} onClick={flip}
        className="mt-2 w-full min-h-[52px] flex items-center justify-between gap-3 px-4 rounded-xl bg-white border border-[#e0d8cc] text-left">
        <span>
          <span className="block text-sm font-medium text-[#3a3128]">A WanderMint each day</span>
          <span className="block text-xs text-[#6b5d4a] mt-0.5">Something true about where you are, the first time you open Wander that day</span>
        </span>
        <span aria-hidden className={`shrink-0 w-11 h-6 rounded-full relative transition-colors ${off ? "bg-[#d8cfc2]" : "bg-[#6b8f5e]"}`}>
          <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${off ? "left-0.5" : "left-[22px]"}`} />
        </span>
      </button>
    </section>
  );
}
