/**
 * The first time a day in a city opens on this phone: a full-screen photo of the city with its name, for a moment
 * (charm item C2, Oct 1 2026 — the April "city splash", brought back). Once per city per phone; never when there's no
 * signal or the photo isn't ready in about two seconds (it never makes anyone wait); a tap puts it away. The photo comes
 * through Wander's server (/api/city-photo), so no Google key reaches the phone; its photographer is credited.
 * Ken, Oct 8: "add 1 to 2 seconds more time for the photo… and add a subtle hidden button… to go back to the photo" —
 * it stays 1.5 s longer, and the city's name atop its day brings it back (CityTitle, below).
 */
import { Fragment, useEffect, useRef, useState } from "react";

const seenKey = (cityId: string) => `wander:city-arrival:${cityId}`;
// How long the photo stays before it fades (it was 1.6 s; Ken: "1 to 2 seconds more")
const HOLD_MS = 3100;

type Shown = { src: string | null; place: string | null; credit: string | null };

const seen = (cityId: string) => { try { return !!localStorage.getItem(seenKey(cityId)); } catch { return true; } };

/** The picture, ready to draw. A browser may refuse to decode ahead of drawing a picture it has in hand (Chrome and
 *  Safari both do at times); the photo then stayed off the day until the next visit (Dec 2 2026: Hué's band drew
 *  plain once, every answer good). A refusal now waits for the picture's own load instead. (No clock of its own: a
 *  picture that never loads and never fails waits on the browser's own give-up, as decode() always did.) */
export function pictureReady(img: HTMLImageElement): Promise<void> {
  return img.decode().catch(() => new Promise<void>((resolve, reject) => {
    if (img.complete) { if (img.naturalWidth > 0) resolve(); else reject(new Error("no picture")); return; }
    img.addEventListener("load", () => resolve(), { once: true });
    img.addEventListener("error", () => reject(new Error("no picture")), { once: true });
  }));
}
/** Photos on the phone and ready to show, by city — asked for ahead of the day (Home warms today's city; the day screen
 *  asks while its own lines load). The first-time photo shows only if it's ready when the day is first drawn: one that
 *  arrived after landed over a day being read (Oct 10 re-audit: 0.5–0.8 s after the day's first lines, for ~3.8 s). */
const readyPhotos = new Map<string, Shown>();
const warming = new Map<string, Promise<void>>();
type Info = { image: string | null; place?: string | null; credit?: string | null;
  /** when the server last gave these details (Batch 232r): absent on details kept before it */
  at?: number };
// (its details kept on the phone too — the picture itself the phone keeps a week — so opening the day again needn't ask)
const infoKey = (cityId: string) => `wander:city-photo-info:${cityId}`;
/**
 * A caption only with its own picture (Batch 232r, Q12). The server picks a city's photo again each week, and the
 * picture's address ("…/image?v=…") answers with whatever photo it holds now; a phone keeps a picture a week. Details kept
 * for ever brought, after that week, the new photo under the old caption. So: details the server gave in the last six
 * days are drawn at once (with no signal, whatever is kept: its picture is the one the phone holds); older ones, or ones
 * kept with no date, wait for the server's answer. Online, the server is asked each time Wander opens, and an answer
 * naming another picture changes the photo and its caption together.
 */
export const KEPT_TRUSTED_MS = 6 * 24 * 3600_000;
export function keptDrawsNow(kept: Info | null, now: number, online: boolean): boolean {
  if (!kept?.image) return false;
  return !online || (typeof kept.at === "number" && now - kept.at < KEPT_TRUSTED_MS);
}
/** The photo to draw: the server's answer whole when it has a picture, else what is kept, whole; never one's picture with
 *  the other's caption */
export function photoToDraw(kept: Info | null, fresh: Info | null): Shown | null {
  const i = fresh?.image ? fresh : kept?.image ? kept : null;
  return i ? { src: i.image!, place: i.place || null, credit: i.credit || null } : null;
}
const keptInfo = (cityId: string): Info | null => { try { return JSON.parse(localStorage.getItem(infoKey(cityId)) || "null"); } catch { return null; } };
/** Cities whose details the server gave since Wander opened */
const confirmed = new Set<string>();
function askInfo(cityId: string, signal?: AbortSignal): Promise<Info | null> {
  return fetch(`/api/city-photo/${encodeURIComponent(cityId)}/info`, { signal })
    .then((r) => (r.ok ? r.json() : null))
    .then((i: Info | null) => {
      if (i?.image) { confirmed.add(cityId); try { localStorage.setItem(infoKey(cityId), JSON.stringify({ ...i, at: Date.now() })); localStorage.removeItem(`wander:city-photo-none:${cityId}`); } catch { /* full */ } }
      return i;
    });
}
/** This city's first-time photo is still to be shown and isn't ready yet — the day may give it a moment */
export const photoWanted = (cityId: string | null | undefined) => !!cityId && !seen(cityId) && !readyPhotos.has(cityId);
export function warmCityPhoto(cityId: string | null | undefined): Promise<void> {
  if (!cityId || readyPhotos.has(cityId) || seen(cityId) || (typeof navigator !== "undefined" && navigator.onLine === false)) return Promise.resolve();
  if (!warming.has(cityId)) {
    const controller = new AbortController();
    const giveUp = setTimeout(() => controller.abort(), 15000);
    // (the first-time photo is shown once, and never waits on anyone: it is drawn from what the server gave since Wander
    // opened, else asked for now; it shows only if ready in time, so asking costs nothing. Batch 232r)
    const kept = keptInfo(cityId);
    const info: Promise<Info | null> = confirmed.has(cityId) && kept?.image ? Promise.resolve(kept) : askInfo(cityId, controller.signal);
    warming.set(cityId, info
      .then((info) => {
        const s = photoToDraw(null, info);
        if (!s) return;
        const img = new Image();
        img.src = s.src!;
        // (decoded, not just fetched — so it shows in the same moment as the day, not a beat after)
        return pictureReady(img).then(() => { readyPhotos.set(cityId, s); });
      })
      .catch(() => { /* no photo this time — the day just opens */ })
      .finally(() => { clearTimeout(giveUp); warming.delete(cityId); }));
  }
  return warming.get(cityId)!;
}

/**
 * The city's photo behind its day's city band (Oct 15 2026, "Wander in pictures" idea 1 — Andy loved the opening photo
 * and wanted more of it; Ken: "the look was beautiful"). The same photo as the arrival, kept on the phone; shown only
 * once it's decoded, so the band never waits or changes height for it — with no signal the band is as it was.
 */
const bandPhotos = new Map<string, Shown>();
/** Does this phone already hold the city's photo? Read while drawing: a band that is drawn only with its photo keeps its
 *  space from the first frame when the answer is yes, so nothing below it moves as the photo is decoded (Dec 1 2026). */
export function cityPhotoKept(cityId: string): boolean {
  if (bandPhotos.get(cityId)?.src) return true;
  return !!keptInfo(cityId)?.image;
}
/** Cities whose band has no photo coming on this load (Batch 236 C): the server answered with none, or the answer or its
 *  picture failed, and the phone keeps none. Home's new card then draws the band no taller than its words; while the
 *  answer is out, the band keeps its photo's height, so a photo arriving moves nothing. */
const noBandPhoto = new Set<string>();
export const BAND_PHOTO_NONE = "wander:band-photo-none";
/** Kept on the phone (Batch 236, after reader 236-A): a city whose answer was "no photo" draws its band closed from the
 *  first frame of every later open, so it closes up once and never jumps again. An answer with a photo forgets it. */
const noneKey = (cityId: string) => `wander:city-photo-none:${cityId}`;
const noneKept = (cityId: string) => { try { return localStorage.getItem(noneKey(cityId)) === "1"; } catch { return false; } };
export const bandPhotoNone = (cityId: string) => (noBandPhoto.has(cityId) || noneKept(cityId)) && !cityPhotoKept(cityId);
function markNoBandPhoto(cityId: string) {
  if (cityPhotoKept(cityId)) return;
  noBandPhoto.add(cityId);
  try { localStorage.setItem(noneKey(cityId), "1"); } catch { /* storage off: this load only */ }
  try { window.dispatchEvent(new CustomEvent(BAND_PHOTO_NONE, { detail: { cityId } })); } catch { /* no window */ }
}
export function useCityBandPhoto(cityId: string | null | undefined, enabled: boolean): Shown | null {
  const [shown, setShown] = useState<Shown | null>(() => (cityId && enabled ? bandPhotos.get(cityId) || null : null));
  useEffect(() => {
    if (!cityId || !enabled) { setShown(null); return; }
    const had = bandPhotos.get(cityId);
    setShown(had || null);
    if (had && confirmed.has(cityId)) return;
    let live = true;
    // (a photo and its caption, drawn together once its picture is decoded; the same picture again only takes its words)
    const draw = (s: Shown | null): Promise<void> | void => {
      if (!s) return;
      if (bandPhotos.get(cityId)?.src === s.src) { bandPhotos.set(cityId, s); if (live) setShown(s); return; }
      const img = new Image();
      img.src = s.src!;
      return pictureReady(img).then(() => { bandPhotos.set(cityId, s); if (live) setShown(s); });
    };
    const kept = keptInfo(cityId);
    const online = navigator.onLine !== false;
    const first = !had && keptDrawsNow(kept, Date.now(), navigator.onLine !== false) ? Promise.resolve(draw(photoToDraw(kept, null))).catch(() => {}) : Promise.resolve();
    // (an answer with no picture, or one that failed: no photo is coming this load, and Home's new card says so; Batch 236 C)
    if (online && !confirmed.has(cityId)) askInfo(cityId).then((fresh) => first.then(() => { const s = photoToDraw(null, fresh); if (!s) markNoBandPhoto(cityId); return draw(s); })).catch(() => { markNoBandPhoto(cityId); /* no photo: the band as it was */ });
    return () => { live = false; };
  }, [cityId, enabled]);
  return shown;
}

export default function CityArrival({ cityId, cityName, dateWords, auto = true, replay = 0 }: {
  cityId: string | null | undefined; cityName: string; dateWords: string;
  /** shown by itself the first time a day in this city opens (only once you've arrived) */
  auto?: boolean;
  /** each new number shows it again, asked for */
  replay?: number;
}) {
  // The first time, by itself — in the day's very first drawing, or not this visit
  // (and not over a day already being read: drawn once the day's data came, it covered the photos Julie had scrolled
  // down to; user-julie3)
  const [shown, setShown] = useState<Shown | null>(() => (auto && cityId && readyPhotos.has(cityId) && !seen(cityId) && window.scrollY < 40 ? readyPhotos.get(cityId)! : null));
  const [fading, setFading] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const shownAt = useRef(Date.now());
  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const linger = (ms: number) => {
    timers.current.push(setTimeout(() => setFading(true), ms));
    timers.current.push(setTimeout(() => setShown(null), ms + 700));
  };

  useEffect(() => () => clearTimers(), []);

  useEffect(() => {
    if (!auto || !cityId) return;
    if (shown && shown.src && readyPhotos.get(cityId) === shown) {
      try { localStorage.setItem(seenKey(cityId), "1"); } catch { /* storage off: may show again, harmless */ }
      linger(HOLD_MS);
      return;
    }
    // Not ready in time: not shown and not marked seen — it's asked for now, so the next visit shows it at once. The
    // city's name above the day brings it any time.
    warmCityPhoto(cityId);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cityId, auto]);

  // Asked for again: the city's name at once, its photo as soon as it comes (with no signal, the name, briefly)
  useEffect(() => {
    if (!replay || !cityId) return;
    let alive = true;
    clearTimers();
    shownAt.current = Date.now();
    setFading(false);
    setShown({ src: null, place: null, credit: null });
    const controller = new AbortController();
    const giveUp = setTimeout(() => controller.abort(), 8000);
    const noPhoto = () => { if (alive) linger(1200); };
    fetch(`/api/city-photo/${encodeURIComponent(cityId)}/info`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((info: { image: string | null; place?: string | null; credit?: string | null } | null) => {
        if (!alive) return;
        if (!info?.image) return noPhoto();
        const img = new Image();
        img.onload = () => {
          if (!alive) return;
          setShown({ src: info.image!, place: info.place || null, credit: info.credit || null });
          linger(HOLD_MS);
        };
        img.onerror = noPhoto;
        img.src = info.image;
      })
      .catch(noPhoto)
      .finally(() => clearTimeout(giveUp));
    return () => { alive = false; controller.abort(); clearTimeout(giveUp); };
  }, [replay, cityId]);

  if (!shown) return null;
  // (a tap in its first moment — the end of the tap that opened the day — doesn't put it away; tester t4 never saw Nagoya's)
  const putAway = () => {
    if (Date.now() - shownAt.current < 600) return;
    clearTimers();
    setFading(true); timers.current.push(setTimeout(() => setShown(null), 500));
  };
  return (
    <div role="dialog" aria-label={`Arriving in ${cityName}`} onClick={putAway}
      className={`fixed inset-0 z-[70] bg-[#2a2420] transition-opacity duration-500 motion-reduce:transition-none ${fading ? "opacity-0" : "opacity-100"}`}>
      {shown.src && <img src={shown.src} alt="" className="absolute inset-0 w-full h-full object-cover" />}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/25" />
      {/* (clear of the iPhone's home bar, with room to spare — map review, Oct 1 2026) */}
      <div className="absolute left-0 right-0 bottom-0 px-6 pb-[calc(env(safe-area-inset-bottom,0px)+56px)] text-white">
        <p className="text-[40px] leading-tight font-light tracking-wide drop-shadow-lg">{cityName}</p>
        <p className="text-sm text-white/85 mt-1 drop-shadow">{dateWords}</p>
        {(shown.place || shown.credit) && (
          <p className="text-[11px] text-white/70 mt-3 drop-shadow">{[shown.place, shown.credit].filter(Boolean).join(" · ")}</p>
        )}
      </div>
      {/* (said, small — three testers took the photo for a frozen screen: nothing on it said a tap goes on; Oct 16) */}
      <span className="absolute left-0 right-0 text-center text-[12px] text-white/65 drop-shadow" style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 20px)" }}>Tap to continue</span>
    </div>
  );
}

/**
 * The city's name atop its day. Where the city has a photo, a tap on the name brings it back — quietly offered: a faint
 * picture mark beside the name, nothing more (Ken, Oct 8: "a subtle hidden button").
 */
export function CityTitle({ cityId, cityName, title, dateWords, auto, photo, onPhoto = false }: {
  cityId: string; cityName: string; dateWords: string;
  /** what the band says instead of the city's name ("On the way to Hanoi"); the photo and arrival keep the city */
  title?: string;
  /** the first-time photo may show by itself (you're there) */
  auto: boolean;
  /** this city has a photo to show (a city of the trip's country) */
  photo: boolean;
  /** drawn over the city's photo (the band's): white */
  onPhoto?: boolean;
}) {
  const [replay, setReplay] = useState(0);
  const shown = title || cityName;
  // (two towns, "Ho Chi Minh City → Hanoi", in letters that fit the band beside "Send this day": Batch 165)
  const name = `${shown.includes("→") ? "text-[22px] leading-snug font-normal" : "text-[32px] leading-tight font-light tracking-wide"} ${onPhoto ? "text-white" : "text-[#3a3128]"}`;
  // (two towns break after the arrow, never inside a town's name: "Hanoi → Ho Chi Minh / City"; Batch 204)
  const towns = shown.includes("→") ? shown.split(/\s*→\s*/) : null;
  const words = towns ? towns.map((t, k) => <Fragment key={k}><span className="whitespace-nowrap">{t}{k < towns.length - 1 ? " →" : ""}</span>{k < towns.length - 1 ? " " : ""}</Fragment>) : shown;
  if (!photo) return <p className={`${name} min-w-0`}>{words}</p>;
  return (
    <>
      <button onClick={() => setReplay((n) => n + 1)} aria-label={`${cityName} — see its photo again`}
        className="min-w-0 min-h-[44px] inline-flex items-center gap-2 text-left">
        <span className={name}>{words}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={onPhoto ? "#ffffff" : "#6b5d4a"} strokeOpacity={onPhoto ? 0.8 : 0.45} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0 mt-1.5">
          <rect x="3" y="5" width="18" height="14" rx="2.5" /><circle cx="9" cy="10" r="1.6" /><path d="M21 16l-5-5-8 8" />
        </svg>
      </button>
      <CityArrival cityId={cityId} cityName={cityName} dateWords={dateWords} auto={auto} replay={replay} />
    </>
  );
}
