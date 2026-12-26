import { useState } from "react";
import { placePhotoUrl, whyNoPhoto, freshPlaceHit, type PlaceHit } from "../lib/placePhotos";

/** A stop's photo under its name: the place itself, a tap for more of it (the day as moments, Oct 15). Moved whole from
 *  pages/DayPage.tsx on Dec 26 2026 (Batch 254), so a place a traveler chose for a plan on a day draws the same photo. */
export default function MomentPhoto({ hit, title, onOpen }: { hit: PlaceHit; title: string; onOpen: () => void }) {
  // (no signal for a photo not already on the phone: its space stays, quietly — never a broken-picture mark
  // (tourist63), and never a fold that moves the day (tourist64: 0.127 when the boxes folded away))
  // (a photo Wander no longer has draws nothing — Ken, Nov 16 2026: "Anytime a photo is not available, shouldn't you
  // remove it?" — and this phone's copy of the place is corrected, so the next open draws no box at all; when the place
  // still has other photos, the first of them shows. "Photo needs signal" stays: it's temporary and says why)
  const [failed, setFailed] = useState<null | "gone" | "signal">(null);
  // (a place looked at only when this photo opened — Nov 16 2026 — is asked for again once it shows, so its photographer is
  // credited at once and its count is right)
  const [fresh, setFresh] = useState<PlaceHit | null>(null);
  const [instead, setInstead] = useState(false);
  // (a photo whose first try dropped on the way is drawn once more — only "needs signal" when that fails too)
  const [again, setAgain] = useState(0);
  if (failed === "gone") return null;
  if (failed) return <div className="mt-2 rounded-lg bg-[#efe8dc] aspect-[16/9] flex items-center justify-center text-xs text-[#6b5d4a]">Photo needs signal</div>;
  const now = fresh ?? hit;
  const credit = now.photos[0]?.credit;
  const src = placePhotoUrl(instead && fresh ? fresh : hit, 0, true);
  const lost = async () => {
    const why = await whyNoPhoto(src);
    if (why === "again") { if (again) setFailed("signal"); else setAgain(1); return; }
    if (why !== "gone" || instead) { setFailed(why); return; }
    // (asked before the box goes: a place whose photos changed shows its new first one in the same box, never a box
    // that folds and comes back)
    const h = await freshPlaceHit(hit.id);
    if (h?.photos.length && h.photos[0]?.id && h.photos[0].id !== hit.photos[0]?.id) { setFresh(h); setInstead(true); } else setFailed("gone");
  };
  return (
    <button type="button" onClick={onOpen} aria-label={`Photos of ${hit.name || title}`} className="relative block w-full mt-2 rounded-lg overflow-hidden bg-[#efe8dc] aspect-[16/9]">
      <img key={again} src={src} alt="" loading="lazy" onError={() => { void lost(); }}
        onLoad={() => { if (!hit.photos[0]?.id && !fresh) freshPlaceHit(hit.id).then((h) => { if (h) setFresh(h); }); }}
        className="absolute inset-0 w-full h-full object-cover" />
      <span className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/55 to-transparent" aria-hidden />
      {/* (the photographer, on the photo, as Google asks — tourist63: the list's photos had no credit; in full, wrapping —
          a long name cut off "· Google", Nov 16 2026 — and shadowed, to read on a bright photo) */}
      {credit && <span className="absolute left-2 bottom-1.5 max-w-[72%] break-words leading-tight text-[10px] text-white/90 [text-shadow:0_1px_2px_rgba(0,0,0,0.8)]">Photo: {credit} · Google</span>}
      {now.photos.length > 1 && <span className="absolute right-2 bottom-1.5 text-[11px] font-medium text-white bg-black/45 rounded-full px-2 py-0.5">1 / {now.photos.length}</span>}
    </button>
  );
}
