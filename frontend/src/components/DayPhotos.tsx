/**
 * "Photos from the day" on a day page (Oct 15 2026 — Ken: "Yes. Value, delight. Not gimmicks. Go"): your own photos and
 * the ones the others shared, by when they were taken; "+ Add photos" on a day that's come (today or before). Each new
 * photo is yours alone unless "Share with the trip" is on — that switch starts where you left it last time. A tap opens
 * the day's photos full screen, a swipe for the next; on your own, share or not, or delete (gone for real).
 */
import { useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { START_SIMPLE } from "../lib/startSimple";
import { DayHasNotes, notesSectionShows } from "../lib/daySimple";
import useBackToClose from "../hooks/useBackToClose";
import { lockScroll } from "../lib/scrollLock";
import { useNavigate } from "react-router-dom";
import { photosOf, savedPhotos, keepPhotos, sharePhoto, captionPhoto, deletePhoto, useShowable, photoFile, sheetTakes, toShareSheet, reactPhoto, cropPhoto, wholePhotoAgain, PHOTOS_CHANGED, type TripPhoto } from "../lib/tripPhotos";
import PaperEdit, { type Edited } from "./PaperEdit";
import { sheetWords, firstName } from "../lib/photosPage";
import { eveningCount, eveningWords, eveningDue } from "../lib/photoNews";
import { useSeenFromHome, useTripClock, eveningAnswered, answerEvening, EVENING_CHANGED } from "./PhotoBits";
import { ReactButton, ReactionBar, ReactionsRow, ReactionsSheet, WordsUnder, ReactionPill } from "./PhotoTalk";
import { useFollowing } from "../contexts/AuthContext";
import type { Reaction } from "../lib/photoNews";
import { loadSamples, sampleFor, type Sample } from "../lib/samples";
import { SamplePicture, SampleTag, SAMPLE_TEXT } from "./SampleTag";

const timeOf = (p: TripPhoto) => {
  const t = p.takenAt?.slice(11, 16);
  if (!t) return null;
  const h = Number(t.slice(0, 2)), m = t.slice(3, 5);
  return `${h % 12 || 12}:${m} ${h < 12 ? "AM" : "PM"}`;
};

/** Said under the photo when this phone's share sheet won't take a photo (Batch 221, item A's fallback) */
export const HOLD_TO_SAVE = "Touch and hold the photo, then Save to Photos.";

/**
 * `dayLine` (Batch 221, the Photos page): the photo's day and city under the taker's name ("Sat, Dec 19 · Ho Chi Minh
 * City"), when the photos swiped through run across days. `homeLine`: to Ken and Larisa, on their own photos, who sees
 * what they share from home.
 *
 * Batch 222: on a shared photo, reactions as in the iPhone's Messages (touch and hold the photo, or the face button at its
 * lower right) and a few words under it. Someone following from home reacts and reads; they write no words.
 * While a box here is being typed in, the viewer is placed on the part of the screen the keyboard leaves (the one
 * keyboard change of this batch, rules/engineering.md "iPhone": only Ken's phone confirms it).
 */
export function PhotoViewer({ photos: all, start, me, onClose, dayLine, homeLine }: { photos: TripPhoto[]; start: number; me?: boolean; onClose: () => void; dayLine?: (p: TripPhoto) => string; homeLine?: string | null }) {
  useBackToClose(true, onClose);
  const following = useFollowing();
  const [at, setAt] = useState(Math.min(start, all.length - 1));
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sharing, setSharing] = useState<boolean | null>(null);   // a share or keep-it-mine on its way
  const [words, setWords] = useState<string | null>(null);     // the caption being written, while it is
  const [gone, setGone] = useState<Record<string, boolean>>({}); // pictures the server says aren't there for you anymore
  // (Save to my Photos, Batch 221: the photo's file is fetched as the photo shows, so the tap hands it straight to the
  // iPhone's share sheet, which wants the tap itself; a line under the photo when the sheet won't take it)
  const [saveHint, setSaveHint] = useState<string | null>(null);
  const [fetching, setFetching] = useState(false);
  // (Batch 222: the reaction bar, the list of who reacted, my choice before the server's answer comes back, and a line
  // when a reaction didn't go through)
  const [bar, setBar] = useState(false);
  const [who, setWho] = useState(false);
  const [mineNow, setMineNow] = useState<Record<string, string | null>>({});
  const [reactNote, setReactNote] = useState<string | null>(null);
  const [barAt, setBarAt] = useState(160);
  const [vp, setVp] = useState<{ top: number; h: number } | null>(null);
  // (Batch 219: the photo whose crop screen is open over the viewer, as it was when Crop was tapped)
  const [cropping, setCropping] = useState<TripPhoto | null>(null);
  const files = useRef(new Map<string, File>());
  const x0 = useRef<number | null>(null);
  const hold = useRef<{ timer: ReturnType<typeof setTimeout> | null; x: number; y: number; fired: boolean }>({ timer: null, x: 0, y: 0, fired: false });
  const dialog = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const photos = all.filter((x) => !gone[x.id]);
  useEffect(() => { const unlock = lockScroll(); return unlock; }, []);
  useEffect(() => () => { if (hold.current.timer) clearTimeout(hold.current.timer); }, []);
  // (the list is the live one: a photo deleted or made private again leaves it at once, here as everywhere)
  useEffect(() => { if (!photos.length) onClose(); }, [photos.length, onClose]);
  useEffect(() => { if (at > photos.length - 1 && photos.length) setAt(photos.length - 1); }, [at, photos.length]);
  useEffect(() => { setWords(null); setConfirming(false); setSaveHint(null); setBar(false); setWho(false); setReactNote(null); }, [at]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      // (typing in a box here: the arrows move the cursor, not the photos)
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) { if (e.key === "Escape") t.blur(); return; }
      // (the crop screen open: the photos underneath stay put, and Escape closes only the crop)
      if (cropping) { if (e.key === "Escape") setCropping(null); return; }
      if (e.key === "Escape" && (bar || who)) { setBar(false); setWho(false); return; }
      if (e.key === "ArrowRight") setAt((i) => Math.min(i + 1, photos.length - 1)); else if (e.key === "ArrowLeft") setAt((i) => Math.max(i - 1, 0)); else if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [photos.length, onClose, bar, who, cropping]);
  // (typing in the words box or the caption: the viewer takes the part of the screen the keyboard leaves. Only while a
  // box here is being typed in — an iPhone can go on reporting a keyboard after it has gone, Ken, Oct 9 — and never a
  // screen too short to be one)
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => {
      const a = document.activeElement;
      const typing = !!a && !!dialog.current?.contains(a) && a.matches("input:not([type='file']), textarea");
      const h = Math.round(vv.height), top = Math.round(vv.offsetTop);
      if (!typing || h < 200 || h >= (document.documentElement.clientHeight || window.innerHeight) - 1) { setVp(null); return; }
      setVp((v) => (v && v.top === top && v.h === h ? v : { top, h }));
    };
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    const soon = () => requestAnimationFrame(update);
    document.addEventListener("focusin", soon);
    document.addEventListener("focusout", soon);
    return () => { vv.removeEventListener("resize", update); vv.removeEventListener("scroll", update); document.removeEventListener("focusin", soon); document.removeEventListener("focusout", soon); };
  }, []);
  const p = photos[Math.min(at, photos.length - 1)];
  // (Batch 247: one's own photo gets the same share sheet as "Send or save"; the own-photo row is hidden when me is false)
  const sheet = !p || (p.mine && me === false) ? null : sheetWords(p, !!following);
  const savable = sheet !== null;
  // (my choice shows at once; the server's list takes over when it comes back)
  const reactionsKey = JSON.stringify(p?.reactions || []);
  useEffect(() => { if (p) setMineNow((m) => { if (!(p.id in m)) return m; const n = { ...m }; delete n[p.id]; return n; }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p?.id, reactionsKey]);
  // (each file by its picture's address: a photo its taker crops while it is open here is fetched again, Batch 219)
  useEffect(() => {
    if (!p || !savable || files.current.has(p.url)) return;
    let live = true;
    photoFile(p).then((f) => { if (live && f) files.current.set(p.url, f); });
    return () => { live = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p?.id, p?.url, savable]);
  if (!p) return null;
  const canReact = p.shared;
  const serverMine = (p.reactions || []).find((r) => r.mine)?.emoji ?? null;
  const myEmoji = p.id in mineNow ? mineNow[p.id] : serverMine;
  const reactions: Reaction[] = [...(p.reactions || []).filter((r) => !r.mine), ...(myEmoji ? [{ emoji: myEmoji, name: "", mine: true, at: (p.reactions || []).find((r) => r.mine)?.at || new Date().toISOString() }] : [])];
  const openBar = () => {
    if (!canReact) return;
    setBarAt(Math.round((panel.current?.offsetHeight || 150) + 10));
    setReactNote(null);
    setBar(true);
  };
  // (as in Messages: a new choice replaces mine; choosing mine again takes it off)
  const choose = async (e: string) => {
    const next = e === myEmoji ? null : e;
    const id = p.id;
    setBar(false);
    setMineNow((m) => ({ ...m, [id]: next }));
    const ok = await reactPhoto(id, next);
    if (!ok) { setMineNow((m) => { const n = { ...m }; delete n[id]; return n; }); setReactNote("That didn't go through. Try again when you have signal."); }
  };
  const cancelHold = () => { if (hold.current.timer) clearTimeout(hold.current.timer); hold.current.timer = null; };
  const saveWords = async () => { if (words === null) return; setBusy(true); await captionPhoto(p.id, words); setBusy(false); setWords(null); };
  // (asked at the moment of the tap: does this phone's share sheet take a photo's file? A share the person closes says
  // nothing)
  const saveToPhotos = async () => {
    setSaveHint(null);
    let f = files.current.get(p.url) || null;
    if (!f) {
      if (typeof navigator.share !== "function" || typeof navigator.canShare !== "function") { setSaveHint(HOLD_TO_SAVE); return; }
      setFetching(true);
      f = await photoFile(p);
      setFetching(false);
      if (!f) { setSaveHint("That didn't come through. Try again when you have signal."); return; }
      files.current.set(p.url, f);
    }
    if (!sheetTakes([f])) { setSaveHint(HOLD_TO_SAVE); return; }
    const r = await toShareSheet([f]);
    if (r === "blocked") setSaveHint(`Ready. Tap ${sheet} again.`);
    else if (r === "failed") setSaveHint(HOLD_TO_SAVE);
  };
  const still = () => bar || who || vp !== null || cropping !== null;
  // (Batch 219: the taker's crop. It throws when it didn't reach Wander, so the crop screen stays open with its box and
  // says so; the viewer then shows the new picture, as every open screen does when the list comes back)
  const saveCrop = async (photo: TripPhoto, e: Edited) => {
    if (!e.box || !e.width || !e.height) throw new Error("no box");
    if (!(await cropPhoto(photo.id, { image: e.data, thumb: e.thumb, width: e.width, height: e.height, box: e.box }))) throw new Error("not sent");
    setCropping(null);
  };
  const wholeAgain = async (photo: TripPhoto) => {
    if (!(await wholePhotoAgain(photo.id))) throw new Error("not sent");
    setCropping(null);
  };
  return (
    <>
    <div ref={dialog} role="dialog" aria-modal="true" aria-label="Photos from the day" className="fixed inset-0 z-[320] bg-black text-white select-none"
      style={vp ? { top: vp.top, height: vp.h, bottom: "auto" } : undefined}
      onTouchStart={(e) => { hold.current.fired = false; x0.current = still() ? null : e.touches[0].clientX; }}
      onTouchEnd={(e) => { cancelHold(); if (x0.current === null || hold.current.fired) { x0.current = null; return; } const dx = e.changedTouches[0].clientX - x0.current; x0.current = null; if (dx < -50) setAt((i) => Math.min(i + 1, photos.length - 1)); else if (dx > 50) setAt((i) => Math.max(i - 1, 0)); }}>
      {/* (a tap on its right goes on, on its left goes back — as Play does; user-andy2, Oct 16: only a swipe worked.
          Batch 222: touch and hold for half a second opens the reactions, as in Messages; the iPhone's own Save Image
          sheet is kept from coming up) */}
      <img key={p.id} src={p.url} alt={p.caption || `A photo ${p.mine ? "you" : p.authorName} took`} className="absolute inset-0 w-full h-full object-contain motion-safe:animate-[fadeIn_.25s_ease-out]"
        style={{ WebkitTouchCallout: "none", WebkitUserSelect: "none" } as CSSProperties} draggable={false} data-viewer-photo
        onTouchStart={(e) => {
          cancelHold();
          if (!canReact || e.touches.length !== 1 || still()) return;
          hold.current = { timer: setTimeout(() => { hold.current.fired = true; hold.current.timer = null; openBar(); }, 500), x: e.touches[0].clientX, y: e.touches[0].clientY, fired: false };
        }}
        onTouchMove={(e) => { const t = e.touches[0]; if (e.touches.length !== 1 || Math.abs(t.clientX - hold.current.x) > 10 || Math.abs(t.clientY - hold.current.y) > 10) cancelHold(); }}
        onTouchCancel={cancelHold}
        onContextMenu={(e) => { e.preventDefault(); if (canReact && !still()) { hold.current.fired = true; openBar(); } }}
        onClick={(e) => { if (words !== null || hold.current.fired || still()) { hold.current.fired = false; return; } const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); if (e.clientX > r.left + r.width * 0.6) setAt((i) => Math.min(i + 1, photos.length - 1)); else if (e.clientX < r.left + r.width * 0.4) setAt((i) => Math.max(i - 1, 0)); }}
        onError={() => { setGone((g) => ({ ...g, [p.id]: true })); window.dispatchEvent(new Event(PHOTOS_CHANGED)); }} />
      <div className="absolute inset-x-0 top-0 flex items-center justify-between px-3 bg-gradient-to-b from-black/60 to-transparent" style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 6px)" }}>
        <span className="text-[13px] text-white/85">{at + 1} of {photos.length}</span>
        <button type="button" onClick={onClose} aria-label="Close" className="min-w-[44px] min-h-[44px] text-xl">✕</button>
      </div>
      {/* (a darker backing: plain white words over a bright photo were hard to read — user-andy2) */}
      <div ref={panel} data-viewer-panel className="absolute inset-x-0 bottom-0 px-4 pt-14 bg-gradient-to-t from-black/90 via-black/70 to-transparent" style={{ paddingBottom: vp ? 8 : "calc(env(safe-area-inset-bottom, 0px) + 12px)" }}>
        <div className="flex items-end gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-[15px]">{p.mine ? "You" : firstName(p.authorName)}{timeOf(p) ? ` · ${timeOf(p)}` : ""}{!p.mine ? "" : p.shared ? " · shared with the trip" : " · just you"}</p>
            {dayLine && <p data-viewer-day className="text-[13px] text-white/75">{dayLine(p)}</p>}
            {words !== null ? (
              <form onSubmit={(e) => { e.preventDefault(); saveWords(); }} className="flex items-center gap-2 mt-2">
                <input autoFocus value={words} maxLength={300} onChange={(e) => setWords(e.target.value)} placeholder="What it is, or what happened"
                  className="flex-1 min-w-0 min-h-[44px] rounded-lg bg-white/15 px-3 py-2 text-[16px] text-white placeholder:text-white/60 outline-none focus:bg-white/20" />
                <button type="submit" disabled={busy} className="min-h-[44px] px-2 text-[15px] font-medium">Save</button>
                <button type="button" onClick={() => setWords(null)} className="min-h-[44px] px-1 text-[15px] text-white/80">Cancel</button>
              </form>
            ) : p.caption ? <p className="text-[14px] text-white/85 mt-0.5">{p.caption}</p> : null}
          </div>
          {canReact && words === null && <ReactButton mine={myEmoji} onOpen={openBar} />}
        </div>
        {canReact && words === null && <ReactionsRow reactions={reactions} onOpen={() => setWho(true)} />}
        {reactNote && <p role="status" data-react-note className="text-[13px] text-[#ffb4a0]">{reactNote}</p>}
        {canReact && words === null && <WordsUnder key={p.id} photo={p} canWrite={!following} />}
        {p.mine && me !== false && words === null && (
          <>
          {/* (Batch 247: five quiet text buttons do not fit one row at 393 pt, so two rows by meaning, never a wrap
              wherever it falls: what you do with the picture, then who sees it and deleting it) */}
          <div data-viewer-own-row="picture" className="flex items-center gap-x-5 mt-1">
            {/* (Batch 247: the iPhone's share sheet on one's own photo, first, as a photo app puts Share. A collage or
                a cropped photo is in no iPhone's Photos, so this is how it reaches home) */}
            {sheet && (
              <button type="button" data-save-photo disabled={fetching} onClick={saveToPhotos} className="min-h-[44px] text-[15px] underline underline-offset-4 disabled:opacity-70">
                {fetching ? "Getting the photo…" : sheet}
              </button>
            )}
            {/* (Batch 219; Ken, Dec 17 2026: "Can you add simple crops function to all photos to pull in from sides and
                corners". The taker only, the word every photo app uses) */}
            <button type="button" data-photo-crop-open onClick={() => setCropping(p)} className="min-h-[44px] text-[15px] underline underline-offset-4">Crop</button>
            {/* (Batch 222: "caption", the word every photo app uses, now that a few words from anyone can sit under a
                shared photo too) */}
            <button type="button" onClick={() => setWords(p.caption || "")} className="min-h-[44px] text-[15px] underline underline-offset-4 whitespace-nowrap">{p.caption ? "Change the caption" : "Add a caption"}</button>
          </div>
          <div data-viewer-own-row="who" className="flex flex-wrap items-center gap-x-5">
            {/* (says it's on its way: on a slow signal the tap showed nothing for seconds — a second tap would undo it) */}
            <button type="button" disabled={busy} onClick={async () => { setBusy(true); setSharing(!p.shared); await sharePhoto(p.id, !p.shared); setSharing(null); setBusy(false); }}
              className="min-h-[44px] text-[15px] underline underline-offset-4 disabled:opacity-70">{sharing === false ? "Keeping it just for you…" : sharing === true ? "Sharing it with the trip…" : p.shared ? "Keep it just for me" : "Share with the trip"}</button>
            {confirming ? (
              <>
                <button type="button" disabled={busy} onClick={async () => { setBusy(true); const ok = await deletePhoto(p.id); setBusy(false); setConfirming(false); if (ok && photos.length <= 1) onClose(); }}
                  className="min-h-[44px] text-[15px] text-[#ffb4a0] underline underline-offset-4">Delete for good</button>
                <button type="button" onClick={() => setConfirming(false)} className="min-h-[44px] text-[15px] underline underline-offset-4">Don't delete</button>
              </>
            ) : <button type="button" onClick={() => setConfirming(true)} className="min-h-[44px] text-[15px] text-white/80 underline underline-offset-4">Delete</button>}
          </div>
          </>
        )}
        {p.mine && me !== false && words === null && homeLine && <p data-viewer-home-line className="text-[12px] text-white/70">{homeLine}</p>}
        {savable && !p.mine && words === null && (
          <button type="button" data-save-photo disabled={fetching} onClick={saveToPhotos} className="min-h-[44px] text-[15px] underline underline-offset-4 disabled:opacity-70">
            {fetching ? "Getting the photo…" : sheet}
          </button>
        )}
        {saveHint && <p data-save-hint role="status" className="text-[13px] text-white/85 pb-1">{saveHint}</p>}
      </div>
      {bar && <ReactionBar mine={myEmoji} bottom={barAt} onChoose={choose} onClose={() => setBar(false)} />}
      {who && <ReactionsSheet reactions={reactions} onClose={() => setWho(false)} />}
    </div>
    {/* (Batch 219: the simple box over the viewer, on the photo's first picture with the box already on it. Drawn beside
        the viewer, never inside it, so a finger on the box never swipes the photos underneath) */}
    {cropping && (
      <PaperEdit kind="photo" mode="kept" src={cropping.original?.url || cropping.url} startBox={cropping.original?.box ?? null}
        onKeep={(e) => saveCrop(cropping, e)} onCancel={() => setCropping(null)}
        onOriginal={cropping.original?.box ? () => wholeAgain(cropping) : undefined} />
    )}
    </>
  );
}

/** Today's top row asks the day's own section to open the phone's photos, so adding, sharing and what is said after have
 *  one home. Sent with the day as its detail, inside the tap itself (the phone opens its photos only from a tap). */
export const ADD_DAY_PHOTOS = "wander:add-day-photos";

/**
 * `heading` and `children` (Dec 17 2026; Ken: "Adding a picture on TODAY and add notes should be integrated"): on a day's
 * page the section is "Notes and photos from the day" and holds the day's notes under the strip; under the writing box
 * in Notes it is that day's photos by the day's name.
 */
export default function DayPhotos({ tripId, date, canAdd, trip, showSamples = true, heading = "Photos from the day", children }: { tripId: string; date: string; canAdd: boolean; trip: { first: string; last: string }; showSamples?: boolean; heading?: string; children?: ReactNode }) {
  const [listed, setPhotos] = useState<TripPhoto[]>(() => savedPhotos(tripId, date) || []);
  const photos = useShowable(listed);
  const navigate = useNavigate();
  // (Batch 221: Ken and Larisa, while someone follows them from home, are told by the box who sees what they share)
  const homeLine = useSeenFromHome(tripId);
  // (Batch 222, the evening line: from 8 PM in the trip's time, on today's page, while today's photos are just yours)
  const clock = useTripClock(tripId);
  const [eveningSaid, setEveningSaid] = useState(() => eveningAnswered(date));
  useEffect(() => {
    setEveningSaid(eveningAnswered(date));
    const r = () => setEveningSaid(eveningAnswered(date));
    window.addEventListener(EVENING_CHANGED, r);
    return () => window.removeEventListener(EVENING_CHANGED, r);
  }, [date]);
  const [share, setShare] = useState(false);
  const [adding, setAdding] = useState<{ done: number; total: number } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const section = useRef<HTMLElement>(null);
  const fromTop = useRef(false);
  // (a photo just added: the row moves to it. A fresh look, Dec 17 2026: with four there already, the new one landed
  // past the row's right edge and "Added" was the only sign of it. The row moves, never the page.)
  const strip = useRef<HTMLDivElement>(null);
  const [newest, setNewest] = useState<string | null>(null);
  // (a message that says something went wrong: its own colour, and it stays until the next try)
  const [bad, setBad] = useState(false);
  // (right after adding: one tap changes who sees what was just added — from Today's top the box below isn't in view)
  const [flip, setFlip] = useState<{ ids: string[]; to: boolean } | null>(null);
  const [flipping, setFlipping] = useState(false);
  useEffect(() => {
    if (!canAdd) return;
    const open = (e: Event) => { if ((e as CustomEvent).detail !== date) return; fromTop.current = true; input.current?.click(); };
    window.addEventListener(ADD_DAY_PHOTOS, open);
    return () => window.removeEventListener(ADD_DAY_PHOTOS, open);
  }, [canAdd, date]);
  // (Ken's sample for this day, if any: held in memory by lib/samples, drawn after the real photos, never opened or sent — S2c)
  const [samples, setSamples] = useState<Sample[]>([]);
  // (never on Next: Next is what is really happening, so the day screen passes showSamples={!now})
  useEffect(() => { if (!showSamples) { setSamples([]); return; } let live = true; loadSamples(tripId).then((s) => { if (live) setSamples(s); }); return () => { live = false; }; }, [tripId, showSamples]);
  useEffect(() => {
    let live = true;
    const get = () => photosOf(tripId, date).then((r) => { if (live && r) { setPhotos(r.photos); setShare(r.shareDefault); } });
    get();
    window.addEventListener(PHOTOS_CHANGED, get);
    return () => { live = false; window.removeEventListener(PHOTOS_CHANGED, get); };
  }, [tripId, date]);
  // (the line stays while it carries a choice)
  useEffect(() => { if (!note || flip || bad) return; const t = setTimeout(() => setNote(null), 6000); return () => clearTimeout(t); }, [note, flip, bad]);
  useEffect(() => {
    const row = strip.current;
    if (!newest || !row) return;
    const tile = Array.from(row.querySelectorAll<HTMLElement>("[data-photo-id]")).find((t) => t.dataset.photoId === newest);
    if (!tile) return;
    const left = tile.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft - (row.clientWidth - tile.offsetWidth) / 2;
    row.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
    setNewest(null);
  }, [newest, listed]);

  // (Batch 225, behind the start-simple switch: whether the day has a note, from "Notes and photos from the day" —
  // components/DayNotesPhotos. Read above every early return; the switch-off build has none of it)
  const notesHere = START_SIMPLE ? useContext(DayHasNotes) : true;

  // (called only here, where the strip is DRAWN, after the real photos' own copy was kept)
  const sampleTile = sampleFor("trip_photo", date, samples);
  if (!photos.length && !canAdd && !sampleTile) return null;
  const pick = async (files: FileList | null) => {
    const list = Array.from(files || []).filter((f) => f.type.startsWith("image/") || !f.type).slice(0, 30);
    const cameFromTop = fromTop.current;
    fromTop.current = false;
    if (!list.length) return;
    setNote(null);
    setBad(false);
    setFlip(null);
    setAdding({ done: 0, total: list.length });
    // (asked for from the top of Today: the page comes to where they land, so the count and then the photos are seen)
    // (Batch 225: on a day with nothing yet the section is drawn only now, so the page comes to it a frame later)
    if (cameFromTop) START_SIMPLE ? requestAnimationFrame(() => section.current?.scrollIntoView({ behavior: "smooth", block: "center" })) : section.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    const had = new Set(listed.map((p) => p.id));
    const r = await keepPhotos(tripId, list, date, share, trip, (done, total) => setAdding({ done, total }));
    // (the new ones in the strip before "added" is said — the note and the photos arrive together)
    const fresh = await photosOf(tripId, date);
    if (fresh) setPhotos(fresh.photos);
    setNewest((fresh?.photos || []).find((p) => !had.has(p.id))?.id || null);
    setAdding(null);
    setBad(!!r.error);
    const elsewhere = r.days.filter((d) => d !== date);
    // (where the others went, by name: "3 added, shared with the trip (some on Oct 14, when they were taken)")
    const named = elsewhere.slice().sort().map((d) => new Date(`${d}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" }));
    const days = named.length <= 2 ? named.join(" and ") : `${named.slice(0, -1).join(", ")} and ${named[named.length - 1]}`;
    const away = r.elsewhereCount;
    setNote(r.error ? r.error : `${r.kept === 1 ? "Added" : `${r.kept} added`}${share ? ", shared with the trip" : ", just for you"}${away ? ` (${away === r.kept ? "" : away === 1 ? "one " : "some "}on ${days}, when ${away === 1 ? "it was" : "they were"} taken)` : ""}.`);
    // (only when every one of them is here to change: a photo filed under the day it was taken isn't in this list)
    const mineNew = (fresh?.photos || []).filter((p) => p.mine && !had.has(p.id) && p.shared === share).map((p) => p.id);
    if (!r.error && r.kept > 0 && mineNew.length === r.kept) setFlip({ ids: mineNew, to: !share });
  };
  const changeWho = async () => {
    if (!flip) return;
    setFlipping(true);
    const done = await Promise.all(flip.ids.map((id) => sharePhoto(id, flip.to)));
    setFlipping(false);
    setFlip(null);
    setBad(!done.every(Boolean));
    setNote(done.every(Boolean) ? (flip.to ? "Shared with the trip." : "Kept just for you.") : "That didn't go through. The signal may be weak. Open a photo to change who sees it.");
  };
  // (Batch 225, behind the start-simple switch: a day with no note and no photo this person may see draws no section —
  // no heading, no empty box, no tick. The links under the summary are the way in; the hidden picker stays for them, and
  // the section is drawn the moment photos are on their way)
  if (START_SIMPLE && canAdd && !notesSectionShows({ notes: notesHere ? 1 : 0, photos: photos.length, sample: !!sampleTile, adding: !!adding || !!note })) {
    return <input ref={input} type="file" accept="image/*" multiple className="hidden" data-day-photos-quiet onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />;
  }
  // (Batch 222: Ken at 8:40 PM in the hotel. "Choose which to share" opens Photos with today's own just-yours photos
  // already chosen; nothing is shared until "Share with the trip" there. "Not tonight" hides it here and on Home until
  // tomorrow. A line on the page: it never floats, and never takes the visit's ask)
  const ev = canAdd && date === clock.today ? eveningCount(photos, date) : null;
  const evening = ev && eveningDue(clock.hour, ev.n, eveningSaid) ? eveningWords(ev.n, ev.total) : null;
  return (
    <section ref={section} aria-label={heading} data-day-photos className="mt-6">
      {/* (a longer heading: the box goes to its own line under it, never squeezed beside it) */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 mb-2">
        {/* (Batch 221: "All photos ›" at the row's right end, to every photo of the trip at this day; shown once the day
            has a photo. With it the box takes the line under, where it already sat beside the longer heading) */}
        {photos.length > 0 ? (
          <div className="flex flex-1 basis-full items-center justify-between gap-x-3">
            <h2 className="text-xs uppercase tracking-wide text-[#6b5d4a]">{heading}</h2>
            <button type="button" data-all-photos onClick={() => navigate(`/photos?day=${date}`)} className="min-h-[44px] shrink-0 text-[13px] text-[#514636] underline underline-offset-2">All photos ›</button>
          </div>
        ) : <h2 className="text-xs uppercase tracking-wide text-[#6b5d4a]">{heading}</h2>}
        {/* (Batch 222: the evening line, right under the heading, above the box) */}
        {evening && (
          <div data-evening className="basis-full">
            <p data-evening-words className="text-[14px] text-[#3a3128]">{evening}</p>
            <div className="flex flex-wrap items-center gap-x-5">
              <button type="button" data-evening-choose onClick={() => navigate(`/photos?day=${date}&choose=evening`)} className="min-h-[44px] text-[14px] font-medium text-[#514636] underline underline-offset-2">Choose which to share</button>
              <button type="button" data-evening-later onClick={() => answerEvening(date, "not-tonight")} className="min-h-[44px] text-[14px] text-[#6b5d4a] underline underline-offset-2">Not tonight</button>
            </div>
            {/* (Ken and Larisa, while someone follows them from home: Batch 221's line, said here once) */}
            {homeLine && <p data-home-line className="text-[12px] text-[#6b5d4a] -mt-1">{homeLine}</p>}
          </div>
        )}
        {canAdd && (
          <label className="flex items-center gap-2 text-[13px] text-[#514636] min-h-[44px] cursor-pointer">
            <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="w-5 h-5 accent-[#514636]" />
            {/* (what this box does: the photos you add next — beside Andy's photo, "Share with the trip" read to Julie as if
                it might share what's already there; user-julie1) */}
            {/* (under "Notes and photos…" the box says which of the two it is about) */}
            {children ? "Share the photos I add" : "Share the ones I add"}
          </label>
        )}
      </div>
      {canAdd && homeLine && !evening && <p data-home-line className="text-[12px] text-[#6b5d4a] -mt-1.5 mb-2">{homeLine}</p>}
      <div ref={strip} className="flex gap-2 overflow-x-auto pb-1 -mr-4 pr-4">
        {canAdd && (
          <button type="button" onClick={() => { fromTop.current = false; input.current?.click(); }} disabled={!!adding}
            className="shrink-0 w-[104px] h-[104px] rounded-xl border-2 border-dashed border-[#d9c7a6] bg-[#fdf8f0] flex flex-col items-center justify-center text-[#8a5a1a] disabled:opacity-60">
            <span className="text-2xl leading-none" aria-hidden>+</span>
            <span className="text-[12px] mt-1">{adding ? `Adding ${Math.min(adding.done + 1, adding.total)} of ${adding.total}` : "Add photos"}</span>
          </button>
        )}
        {photos.map((p, i) => (
          <button key={p.id} data-photo-id={p.id} type="button" onClick={() => setOpen(i)} aria-label={`${p.mine ? "Your" : `${p.authorName}'s`} photo${timeOf(p) ? ` at ${timeOf(p)}` : ""}`}
            className="relative shrink-0 w-[104px] h-[104px] rounded-xl overflow-hidden bg-[#efe8dc]">
            {/* (a picture that's gone — made private again or deleted — hides rather than show a broken tile) */}
            <img src={p.thumbUrl} alt="" loading="lazy" className="w-full h-full object-cover" onError={(e) => { const tile = e.currentTarget.parentElement; if (tile) tile.style.display = "none"; }} />
            {!p.mine && <span className="absolute left-1 bottom-1 text-[10px] text-white bg-black/45 rounded px-1">{p.authorName}</span>}
            {p.mine && !p.shared && <span className="absolute left-1 bottom-1 text-[10px] text-white bg-black/45 rounded px-1">just you</span>}
            {p.shared && <ReactionPill reactions={p.reactions} />}
          </button>
        ))}
        {sampleTile && (
          // (the caption sits under the picture: laid over it, it covered half of the SAMPLE band on a tile this small)
          <div data-sample="1" className="shrink-0 w-[104px]">
            <SamplePicture className="w-full h-[104px] rounded-xl" label="A sample photo" />
            <span data-sample="1" className={`block mt-1 text-[11px] leading-tight ${SAMPLE_TEXT}`}>
              <SampleTag />{typeof sampleTile.data.caption === "string" ? sampleTile.data.caption : ""}
            </span>
          </div>
        )}
      </div>
      {/* (says what the box above says — with it ticked, "Just yours unless you share them" left Andy unsure which wins;
          user-andy3) */}
      {!photos.length && canAdd && <p className="text-[13px] text-[#6b5d4a] mt-1">Your photos from this day, kept with it. {share ? "The ones you add are shared with the trip." : "The ones you add are just yours."}</p>}
      {note && (
        <p data-photo-note={bad ? "bad" : "ok"} className={`text-[13px] mt-1 flex flex-wrap items-center gap-x-3 ${bad ? "text-[#8a3a1a]" : "text-[#4a6a3a]"}`} role="status">
          <span>{note}</span>
          {flip && (
            <button type="button" disabled={flipping} onClick={changeWho} className="min-h-[44px] text-[13px] text-[#514636] underline underline-offset-2 disabled:opacity-60">
              {flipping ? (flip.to ? "Sharing…" : "Keeping…") : flip.to ? `Share ${flip.ids.length === 1 ? "it" : "them"} with the trip` : `Keep ${flip.ids.length === 1 ? "it" : "them"} just for me`}
            </button>
          )}
        </p>
      )}
      {children}
      {/* (only where photos can be added: someone following from home has no way to add one, not even a hidden one) */}
      {canAdd && <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />}
      {open !== null && <PhotoViewer photos={photos} start={open} onClose={() => setOpen(null)} homeLine={homeLine} />}
    </section>
  );
}
