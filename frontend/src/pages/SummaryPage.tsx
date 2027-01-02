/**
 * Scout's story of your trip (Batch 264; plan trip-data/december-plan/batch-264-notes.md, sections 2.1, 2.8 and 2.14).
 * One story for each person on a trip, which grows: Scout tells their finished days from the plan, their notes and their
 * photos, in stretches of a few days, each told once and kept. A person starts simple: one row under Notes, two lines
 * that say what Scout will do and what it will look at, one button. What they see first is the story.
 *   /summaries      the first open: never told (the two lines and the button), nothing to tell from, or no finished
 *                   day yet. A person with a story is taken straight to it.
 *   /summaries/:id  the story as told, the lines about what Scout is telling, what stopped or couldn't be told, what
 *                   changed and what more days are over; the slim bar at the bottom ("More": photos, background).
 *
 * Batch 267 (plan batch-267-notes.md, section 2): the long story is "Everything Scout found" and shows every sentence;
 * the five-stop length bar and "Tell it lively" are gone. Above it, one line and "Tell a new version": any other length
 * is a version written new for that length (a sheet of asks), and every version is kept in a list ("All versions").
 * One version or the long story is on screen at a time; the phone remembers which (localStorage), and Scout's button
 * may name one (?v=). A version that ends before the long story now does says so, with "Tell it again to …".
 * The look and motion of the reading column and the bar are the sample's (trip-data/story-sample/template-3.html).
 * Every hook sits above every early return.
 */
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import { resting, onAwake } from "../lib/resting";
import { PhotoViewer } from "../components/DayPhotos";
import StretchView from "../components/summary/StretchView";
import StoryBar from "../components/summary/StoryBar";
import VersionView from "../components/summary/VersionView";
import { NewVersionSheet, VersionsSheet } from "../components/summary/VersionSheets";
import type { TripPhoto } from "../lib/tripPhotos";
import {
  W, storyRow, startStory, readStory, tellRest, tellAgain, storedDials, keepDials, tellingOf, photoMap, asTripPhoto,
  anyBackground, isTelling, unreachable, tellingLine, stoppedLine, couldntLine, moreLine, moreToTell, toldAll, toldLine,
  listVersions, readVersion, startVersion, rememberedOpen, rememberOpen, longLine, versionLine, allVersions, writingVersion, endsLine, againTo,
  type StoryRow, type StoryView, type Stretch, type Dials, type PhotoMode, type Why, type Versions, type VersionView as Version, type VersionAsk, type VersionRow, type LongRow,
} from "../lib/tripSummaries";

const lastTrip = () => { try { return localStorage.getItem("wander:last-trip-id"); } catch { return null; } };
const reducedMotion = () => { try { return !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
const failWords = (e: any) => ((e?.status === 400 || e?.status === 409) && e?.body?.error ? String(e.body.error) : unreachable(e) ? W.offlineTry : W.notSent);
/** The long story shows every sentence (Batch 267) */
const EVERY = 5;

// ── Where the reading is (the sample's keepPlace, readingDay and placeDay) ──
/** The part of the screen the story shows in: under the top bar, above the story's bar (or Wander's own bar) */
function edges() {
  const top = document.querySelector("[data-story-top]")?.getBoundingClientRect().bottom ?? 0;
  const bar = document.querySelector("[data-story-bar]") || document.querySelector("nav.wander-bar");
  return { top, bottom: bar ? bar.getBoundingClientRect().top : window.innerHeight };
}
const viewEl = () => document.querySelector("[data-story-view]");
/** What is held through a change: the first sentence in view that survives it; a photo or a day's marker only when no
 *  surviving sentence is in view. The element and its top now */
function anchorFor(survives: (el: Element) => boolean): { el: Element; top: number } | null {
  const root = viewEl();
  if (!root) return null;
  const { top, bottom } = edges();
  for (const sel of [".story-s:not([hidden])", "[data-story-photos]:not([hidden]) .story-tile, .story-marker"]) {
    for (const el of root.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      if (r.bottom > top + 4 && r.top < bottom) {
        if (el.classList.contains("story-s") && !survives(el)) continue;
        return { el, top: r.top };
      }
    }
  }
  return null;
}
/** The day being read: the day under a line a third of the way down the part of the screen the story shows in */
function readingDay(): { date: string; top: number } | null {
  const root = viewEl();
  if (!root) return null;
  const { top, bottom } = edges();
  const line = top + 0.3 * Math.max(0, bottom - top);
  let pick: { date: string; top: number } | null = null;
  const days = root.querySelectorAll("[data-day]");
  for (const d of days) { const r = d.getBoundingClientRect(); if (r.top <= line) pick = { date: d.getAttribute("data-day")!, top: r.top }; }
  if (!pick && days.length) pick = { date: days[0].getAttribute("data-day")!, top: days[0].getBoundingClientRect().top };
  return pick;
}
/** After a change, the same day sits where it sat; when its top was above the screen, its top goes to the top */
function placeDay(at: { date: string; top: number }) {
  const d = viewEl()?.querySelector(`[data-day="${CSS.escape(at.date)}"]`);
  if (!d) return;
  const dy = d.getBoundingClientRect().top - Math.max(edges().top, at.top);
  if (Math.abs(dy) >= 0.5) window.scrollTo({ top: window.scrollY + dy, behavior: "instant" as ScrollBehavior });
}
/** A sentence still showing with background `bg` */
const stays = (bg: boolean) => (el: Element) => el.hasAttribute("data-fixed") || bg || !el.hasAttribute("data-bg");
/** What changed in a fresh read that moves the words on screen (a stretch told, or told again) */
const shapeOf = (v: StoryView) => JSON.stringify(v.stretches.map((s) => [s.key, s.state, s.blocks.length]));

export default function SummaryPage() {
  const { id } = useParams();
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const [tripId, setTripId] = useState<string | null>(lastTrip);
  const [row, setRow] = useState<StoryRow | null>(null);
  const [rowState, setRowState] = useState<"loading" | "ready" | "unreachable">("loading");
  const [view, setView] = useState<StoryView | null>(null);
  const [viewState, setViewState] = useState<"loading" | "ready" | "gone" | "unreachable">("loading");
  const [offline, setOffline] = useState(false);
  const [kick, setKick] = useState(0);
  // (the list read again each time "All versions" opens it)
  const [listKick, setListKick] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [said, setSaid] = useState<{ at: string; t: string } | null>(null);
  // (the dials, kept on this phone: photos and background)
  const [dials, setDials] = useState<Dials>(storedDials);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [viewing, setViewing] = useState<{ list: TripPhoto[]; start: number } | null>(null);
  const [motion, setMotion] = useState(() => !reducedMotion());
  // (the trip this story belongs to, once this phone's trip is seen to hold it: "Tell those days" starts a run there)
  const [tripOk, setTripOk] = useState<string | null>(null);
  // (the versions: the list, which one is on screen ("story" for the long story), that one, and the sheet open)
  const [versions, setVersions] = useState<Versions | null>(null);
  const [openSel, setOpenSel] = useState<string>(() => (id ? search.get("v") || rememberedOpen(id) || "story" : "story"));
  const [version, setVersion] = useState<Version | null>(null);
  const [pendingAsk, setPendingAsk] = useState<VersionAsk | null>(null);
  const [vsheet, setVsheet] = useState<"new" | "list" | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const hold = useRef<{ el: Element; top: number } | null>(null);
  const place = useRef<{ date: string; top: number } | null>(null);
  const shape = useRef("");

  useEffect(() => {
    const m = (() => { try { return window.matchMedia?.("(prefers-reduced-motion: reduce)") || null; } catch { return null; } })();
    if (!m) return;
    const f = () => setMotion(!m.matches);
    m.addEventListener?.("change", f);
    return () => m.removeEventListener?.("change", f);
  }, []);
  // (the hold is ours alone: the browser's own scroll anchoring is off on this page, so the two never fight)
  useEffect(() => {
    const root = document.documentElement;
    const was = root.style.overflowAnchor;
    root.style.overflowAnchor = "none";
    return () => { root.style.overflowAnchor = was; };
  }, []);
  useEffect(() => { keepDials(dials); }, [dials]);
  useEffect(() => {
    setSaid(null); setSheetOpen(false); setViewing(null); setTripOk(null); shape.current = "";
    setVsheet(null); setVersions(null); setVersion(null); setPendingAsk(null);
    if (id) { const v = search.get("v"); const pick = v || rememberedOpen(id) || "story"; setOpenSel(pick); if (v) rememberOpen(id, v); }
    // (the ?v= of Scout's button is read once, when the story opens)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  // (after a change is drawn, in the same frame: the place being read goes back where it was)
  useLayoutEffect(() => {
    const h = hold.current;
    if (h) {
      hold.current = null;
      if (h.el.isConnected) { const d = h.el.getBoundingClientRect().top - h.top; if (Math.abs(d) >= 0.5) window.scrollTo({ top: window.scrollY + d, behavior: "instant" as ScrollBehavior }); }
    }
    const p = place.current;
    if (p) { place.current = null; placeDay(p); }
  });

  // (the trip: this phone's, else the one Wander says is current)
  useEffect(() => {
    if (tripId) return;
    let live = true;
    api.get<{ id?: string } | null>("/trips/active").then((r) => { if (live && r?.id) setTripId(r.id); else if (live) setRowState("unreachable"); }).catch(() => { if (live) setRowState("unreachable"); });
    return () => { live = false; };
  }, [tripId]);
  // (the first open: a person with a story goes straight to it)
  useEffect(() => {
    if (id || !tripId) return;
    let live = true;
    storyRow(tripId).then((r) => {
      if (!live) return;
      if (r.story) { navigate(`/summaries/${r.story.id}`, { replace: true }); return; }
      setRow(r); setRowState("ready");
    }).catch(() => { if (live) setRowState((s) => (s === "ready" ? s : "unreachable")); });
    return () => { live = false; };
  }, [id, tripId, kick, navigate]);
  // (the story: read now, and again every 1.5 s while Scout tells; with no answer, asked again every 3 s and the lost
  // signal said. A fresh read that moves the words keeps the day being read where it was. Never while nobody is looking
  // at the page, lib/resting: the reads stop, and go on the moment its person is back)
  useEffect(() => {
    if (!id) return;
    let live = true, stalled = false;
    let t: ReturnType<typeof setTimeout> | undefined;
    const go = async () => {
      if (resting()) { stalled = true; return; }
      try {
        const v = await readStory(id);
        if (!live) return;
        const s = shapeOf(v);
        if (shape.current && s !== shape.current && window.scrollY > 0 && !place.current) place.current = readingDay();
        shape.current = s;
        setView(v); setViewState("ready"); setOffline(false);
        if (isTelling(v)) t = setTimeout(go, 1500);
      } catch (e: any) {
        if (!live) return;
        if (e?.status === 404) { setViewState("gone"); return; }
        if (unreachable(e) || e?.status >= 500) { setOffline(true); setViewState((x) => (x === "loading" ? "unreachable" : x)); }
        t = setTimeout(go, 3000);
      }
    };
    go();
    const stopAwake = onAwake(() => { if (stalled && live) { stalled = false; go(); } });
    return () => { live = false; stopAwake(); if (t) clearTimeout(t); };
  }, [id, kick]);
  // (this phone's trip holds this story: then "Tell those days" may start a run on it)
  useEffect(() => {
    if (!id || !tripId) return;
    let live = true;
    storyRow(tripId).then((r) => { if (live) setTripOk(r.story?.id === id ? tripId : null); }).catch(() => { /* asked again on the next change */ });
    return () => { live = false; };
  }, [id, tripId, kick]);
  // (the versions' list: read now, again when the long story has grown, and every 1.5 s while one is being written)
  const grown = view ? `${view.status}:${view.toldThrough}` : "";
  useEffect(() => {
    if (!id) return;
    let live = true, stalled = false;
    let t: ReturnType<typeof setTimeout> | undefined;
    const go = async () => {
      if (resting()) { stalled = true; return; }
      try {
        const l = await listVersions(id);
        if (!live) return;
        setVersions(l);
        if (l.rows.some((r) => r.kind === "version" && r.state === "writing")) t = setTimeout(go, 1500);
      } catch (e: any) {
        if (live && e?.status !== 404) t = setTimeout(go, 3000);
      }
    };
    go();
    const stopAwake = onAwake(() => { if (stalled && live) { stalled = false; go(); } });
    return () => { live = false; stopAwake(); if (t) clearTimeout(t); };
  }, [id, kick, grown, listKick]);
  // (the version on screen: read now, and every 1.5 s while Scout writes it; gone, the long story shows instead)
  useEffect(() => {
    if (!id || openSel === "story") { setVersion(null); return; }
    let live = true, stalled = false;
    let t: ReturnType<typeof setTimeout> | undefined;
    const go = async () => {
      if (resting()) { stalled = true; return; }
      try {
        const v = await readVersion(id, openSel);
        if (!live) return;
        setVersion(v);
        if (v.state === "writing") t = setTimeout(go, 1500);
        else setPendingAsk(null);
      } catch (e: any) {
        if (!live) return;
        if (e?.status === 404) { setOpenSel("story"); rememberOpen(id, "story"); return; }
        t = setTimeout(go, 3000);
      }
    };
    go();
    const stopAwake = onAwake(() => { if (stalled && live) { stalled = false; go(); } });
    return () => { live = false; stopAwake(); if (t) clearTimeout(t); };
  }, [id, openSel, kick]);

  const photos = useMemo(() => {
    const m = new Map<string, TripPhoto>();
    for (const s of view?.stretches || []) for (const [k, p] of photoMap(s)) m.set(k, asTripPhoto(p));
    for (const b of version?.blocks || []) if (b.type === "photos") for (const p of b.photos) if (!m.has(p.id)) m.set(p.id, asTripPhoto(p));
    return m;
  }, [view, version]);
  // (a tap on a photo: the photos now on the page, in page order)
  const openPhoto = useCallback((pid: string) => {
    const ids = [...(viewEl()?.querySelectorAll("[data-story-photos]:not([hidden]) [data-story-photo]") || [])].map((e) => e.getAttribute("data-story-photo")!);
    const uniq = ids.filter((x, i) => ids.indexOf(x) === i);
    const list = uniq.map((x) => photos.get(x)).filter((p): p is TripPhoto => !!p);
    const start = Math.max(0, list.findIndex((p) => p.id === pid));
    if (!list.length) return;
    setSheetOpen(false);
    setViewing({ list, start });
  }, [photos]);
  const closeViewer = useCallback(() => setViewing(null), []);
  const closeVsheet = useCallback(() => setVsheet(null), []);
  const openList = () => { setSaid(null); setListKick((k) => k + 1); setVsheet("list"); };
  const back = () => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate("/notes"));

  // ── The dials ──
  const changePhotos = (m: PhotoMode) => { if (m === dials.photos) return; hold.current = anchorFor(() => true); setDials((d) => ({ ...d, photos: m })); };
  const changeBg = () => {
    const on = !dials.bg;
    hold.current = anchorFor(stays(on));
    setDials((d) => ({ ...d, bg: on }));
  };

  // ── What a tap starts ──
  const act = async (at: string, fn: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(at); setSaid(null);
    try { await fn(); setKick((k) => k + 1); } catch (e: any) { setSaid({ at, t: failWords(e) }); } finally { setBusy(null); }
  };
  const tell = async () => {
    if (!tripId || busy) return;
    setBusy("tell"); setSaid(null);
    try {
      const r = await startStory(tripId);
      navigate(`/summaries/${r.id}`, { replace: true });
    } catch (e: any) {
      const none = e?.status === 400 ? e?.body?.none : null;
      if (none === "nothing" || none === "no-day") setRow((r) => ({ story: null, tripOver: r?.tripOver ?? false, none }));
      else setSaid({ at: "tell", t: failWords(e) });
    } finally { setBusy(null); }
  };
  // (a version on screen, or the long story: remembered on this phone, read from the top)
  const show = (which: string, pending: VersionAsk | null = null) => {
    if (!id) return;
    setVsheet(null);
    setPendingAsk(pending);
    rememberOpen(id, which);
    if (which !== openSel) { setVersion(null); setOpenSel(which); }
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  };
  /** A new version with these asks: the sheet closes and the page says Scout is writing it */
  const newVersion = async (at: string, ask: VersionAsk) => {
    if (!id || busy) return;
    setBusy(at); setSaid(null);
    try {
      const r = await startVersion(id, ask);
      show(r.id, r.started ? ask : null);
      setKick((k) => k + 1);
    } catch (e: any) { setSaid({ at, t: failWords(e) }); } finally { setBusy(null); }
  };
  const saidAt = (at: string) => (said && said.at === at ? <p role="alert" data-story-said={at} className="mt-2 text-[14px] leading-snug text-[#8a3a1a]">{said.t}</p> : null);
  /** A quiet button under a line: the plan's words, the tap's place for what it says back */
  const go = (at: string, words: string, fn: () => Promise<unknown>, attr: string) => (
    <>
      <button type="button" {...{ [attr]: "" }} disabled={!!busy} onClick={() => act(at, fn)}
        className="mt-2.5 min-h-[44px] px-4 rounded-full border border-[#c8bba8] bg-white text-[15px] font-medium text-[#3a3128] disabled:opacity-50">{words}</button>
      {saidAt(at)}
    </>
  );

  // ── The first open ──
  if (!id) {
    const none = row?.none;
    return (
      <div className="min-h-[100dvh] bg-[#faf8f5] pb-28">
        <Top back={back} />
        <main className="max-w-xl mx-auto px-4" data-story-first>
          <h1 className="text-[30px] font-light leading-tight mt-2 text-[#3a3128]">{W.heading}</h1>
          {rowState === "unreachable" && <p className="text-[15px] mt-4 text-[#6b5d4a]">{W.offline.split(".")[0]}. Try again when you have a signal.</p>}
          {rowState === "ready" && none === "nothing" && (
            <>
              <p data-story-none="nothing" className="text-[17px] leading-[1.55] mt-4 text-[#3a3128]">{W.nothing}</p>
              <button type="button" onClick={() => navigate("/notes")} className="mt-3 min-h-[44px] text-[16px] font-medium underline underline-offset-2 text-[#514636]">{W.writeNote}</button>
            </>
          )}
          {rowState === "ready" && none === "no-day" && <p data-story-none="no-day" className="text-[17px] leading-[1.55] mt-4 text-[#3a3128]">{W.noDay}</p>}
          {rowState === "ready" && !none && (
            <>
              <p data-story-intro className="text-[17px] leading-[1.55] mt-4 text-[#3a3128]">{row?.tripOver ? W.introOver : W.intro}</p>
              <button type="button" data-story-tell disabled={!!busy} onClick={tell}
                className="mt-6 w-full min-h-[50px] rounded-xl bg-[#514636] text-white text-[16px] font-medium disabled:opacity-60">{row?.tripOver ? W.tellTrip : W.tellSoFar}</button>
              <p data-story-tell-under className="text-[14px] mt-2.5 text-center text-[#6b5d4a]">{W.tellUnder}</p>
              {saidAt("tell")}
            </>
          )}
        </main>
      </div>
    );
  }

  // ── The story ──
  const v = view;
  const told = !!v && v.stretches.some((s) => s.blocks.length > 0);
  const firstWriting = v?.telling ? v.stretches.findIndex((s) => s.state === "writing") : -1;
  const more = v ? moreToTell(v) : 0;
  const foot = v ? toldAll(v, "plain", EVERY) : null;
  const couldntWords = (why: Why | undefined, s: { from: string; to: string }) => (why === "ceiling" ? W.ceiling : why === "down" ? (told ? W.down : W.downFirst) : couldntLine(s));
  const longRow = (versions?.rows.find((r) => r.kind === "story") as LongRow | undefined) || null;
  const rowCount = versions?.rows.length || 0;
  // (a new version needs the long story told and at rest)
  const canNew = !!v && v.status === "done" && told && !!longRow && !!versions?.range;
  const onVersion = openSel !== "story";
  const vrow = version && version.kind === "version" ? version : null;
  const writingWords = vrow?.state === "writing" ? vrow.asked?.words || pendingAsk?.words || 0 : pendingAsk && !vrow ? pendingAsk.words : 0;
  const statusLine = v?.telling ? (
    <div data-story-status className="mt-7">
      <p role="status" aria-live="polite" className="text-[16px] leading-[1.5] text-[#3a3128]">{v.status === "stopped" ? stoppedLine(v.telling) : tellingLine(v.telling)}</p>
      {v.status === "stopped" && go("rest", W.tryAgain, () => tellRest(v.id), "data-story-rest")}
      {v.status !== "stopped" && offline && <p role="status" className="mt-1.5 text-[14px] leading-snug text-[#8a3a1a]">{W.offlineWriting}</p>}
      {/* (the days to come, drawn as lines that breathe while Scout tells: a wait of minutes never looks frozen) */}
      {v.status !== "stopped" && <Breathing motion={motion} attr="data-story-telling-lines" />}
    </div>
  ) : null;
  const linesUnder = (s: Stretch) => (
    <>
      {s.state === "couldnt" && (
        <div data-story-couldnt={s.key} className="mt-5">
          <p className="text-[15px] leading-snug text-[#3a3128]">{couldntWords(s.why, s)}</p>
          {go(`again:${s.key}`, W.tryAgain, () => tellAgain(v!.id, s.key), "data-story-again")}
        </div>
      )}
      {s.state === "done" && s.changed && (
        <div data-story-changed={s.key} className="mt-5">
          <p className="text-[15px] leading-snug text-[#3a3128]">{W.changed}</p>
          {go(`again:${s.key}`, W.tellAgain, () => tellAgain(v!.id, s.key), "data-story-again")}
        </div>
      )}
    </>
  );
  const allButton = rowCount >= 2 ? (
    <button type="button" data-story-all onClick={openList} className="min-h-[44px] text-[15px] font-medium underline underline-offset-2 text-[#514636]">{allVersions(rowCount)}</button>
  ) : null;
  /** "N more days are over since Scout told this." with its button: at the long story's foot, or first on a version */
  const moreDays = more > 0 ? (
    <div data-story-more-days className={onVersion ? "mt-5" : "mt-10 pt-5 border-t border-[#e8e1d6]"}>
      <p className="text-[15px] leading-snug text-[#3a3128]">{moreLine(more)}</p>
      {tripOk && go("more", more === 1 ? W.tellThat : W.tellThose, () => startStory(tripOk), "data-story-tell-more")}
    </div>
  ) : null;
  const ends = vrow?.state === "done" && vrow.to && versions?.through && vrow.to < versions.through ? versions.through : null;
  const bottomPad = told && !onVersion ? "calc(env(safe-area-inset-bottom, 0px) + 57px + 61px + 56px + var(--scout-dock, 0px))" : undefined;

  return (
    <div className="min-h-[100dvh] bg-[#faf8f5] pb-28" style={bottomPad ? { paddingBottom: bottomPad } : undefined}>
      <Top back={back} />
      <main className="max-w-xl mx-auto px-4" data-story-reading>
        <h1 className="text-[30px] font-light leading-tight mt-2 text-[#3a3128]">{W.heading}</h1>
        {viewState === "gone" && (
          <>
            <p className="text-[16px] mt-4 text-[#3a3128]">{W.gone}</p>
            <button type="button" onClick={() => navigate("/summaries", { replace: true })} className="mt-2 min-h-[44px] text-[16px] underline underline-offset-2 text-[#514636]">{W.row}</button>
          </>
        )}
        {viewState === "unreachable" && !v && <p role="status" className="text-[15px] mt-4 text-[#6b5d4a]">{W.offline.split(".")[0]}. Wander will try again when you have a signal.</p>}
        {v && !onVersion && (
          <>
            {canNew && longRow && (
              <div data-story-versions-top className="mt-3">
                <p data-story-long-line className="text-[14px] leading-snug text-[#6b5d4a]">{longLine(longRow)}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <button type="button" data-story-new onClick={() => { setSaid(null); setVsheet("new"); }}
                    className="min-h-[44px] px-4 rounded-full border border-[#c8bba8] bg-white text-[15px] font-medium text-[#3a3128]">{W.tellNew}</button>
                  {allButton}
                </div>
              </div>
            )}
            {!v.stretches.length && !v.telling && v.none === "nothing" && (
              <>
                <p data-story-none="nothing" className="text-[17px] leading-[1.55] mt-4 text-[#3a3128]">{W.nothing}</p>
                <button type="button" onClick={() => navigate("/notes")} className="mt-3 min-h-[44px] text-[16px] font-medium underline underline-offset-2 text-[#514636]">{W.writeNote}</button>
              </>
            )}
            {!v.stretches.length && !v.telling && v.none === "no-day" && <p data-story-none="no-day" className="text-[17px] leading-[1.55] mt-4 text-[#3a3128]">{W.noDay}</p>}
            <div data-story-view className="story-view">
              {v.stretches.map((s, i) => (
                <Fragment key={s.key}>
                  {i === firstWriting && statusLine}
                  {tellingOf(s, "plain").blocks.length > 0 && (
                    <StretchView s={s} len={EVERY} bg={dials.bg} photos={dials.photos} voice="plain" motion={motion} onOpen={openPhoto} />
                  )}
                  {linesUnder(s)}
                </Fragment>
              ))}
              {firstWriting < 0 && statusLine}
            </div>
            {/* (what Scout told it from: once, at the story's foot) */}
            {foot && <p data-story-told className="text-[13px] leading-snug mt-10 pt-5 border-t border-[#e8e1d6] text-[#6b5d4a]">{toldLine(foot.told, dials.bg && foot.ownAt)}</p>}
            {/* (what a person sees first is the story; the lines about new days come after it) */}
            {moreDays}
            {offline && !v.telling && <p role="status" className="mt-6 text-[14px] leading-snug text-[#8a3a1a]">{W.offline}</p>}
          </>
        )}
        {v && onVersion && (
          <>
            <div data-version-top className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
              {vrow?.state === "done" && versions && (
                <button type="button" data-version-line onClick={openList} className="min-h-[44px] text-left text-[15px] leading-snug text-[#3a3128]">{versionLine(vrow, versions.zone)}</button>
              )}
              {writingWords > 0 && <p data-version-writing role="status" aria-live="polite" className="min-h-[44px] flex items-center text-[16px] leading-snug text-[#3a3128]">{writingVersion(writingWords)}</p>}
              {allButton}
            </div>
            {writingWords > 0 && <Breathing motion={motion} attr="data-version-lines" />}
            {vrow?.state === "couldnt" && (
              <div data-version-couldnt className="mt-4">
                <p className="text-[15px] leading-snug text-[#3a3128]">{vrow.why === "ceiling" ? W.ceiling : vrow.why === "down" ? W.downFirst : W.versionCouldntHere}</p>
                {vrow.asked && (
                  <button type="button" data-version-retry disabled={!!busy} onClick={() => newVersion("retry", vrow.asked!)}
                    className="mt-2.5 min-h-[44px] px-4 rounded-full border border-[#c8bba8] bg-white text-[15px] font-medium text-[#3a3128] disabled:opacity-50">{W.tryAgain}</button>
                )}
                {saidAt("retry")}
              </div>
            )}
            {vrow?.state === "done" && moreDays}
            {ends && vrow?.asked && (
              <div data-version-ends className="mt-5">
                <p className="text-[15px] leading-snug text-[#3a3128]">{endsLine(vrow.to!, ends)}</p>
                <button type="button" data-version-again disabled={!!busy} onClick={() => newVersion("again-to", vrow.asked!)}
                  className="mt-2.5 min-h-[44px] px-4 rounded-full border border-[#c8bba8] bg-white text-[15px] font-medium text-[#3a3128] disabled:opacity-50">{againTo(ends)}</button>
                {saidAt("again-to")}
              </div>
            )}
            {vrow?.state === "done" && <VersionView blocks={vrow.blocks} motion={motion} onOpen={openPhoto} />}
            {offline && <p role="status" className="mt-6 text-[14px] leading-snug text-[#8a3a1a]">{W.offline}</p>}
          </>
        )}
      </main>
      {v && told && !onVersion && (
        <StoryBar dials={dials} onPhotos={changePhotos} onBg={changeBg} showBg={anyBackground(v)} open={sheetOpen} setOpen={setSheetOpen} barRef={barRef} />
      )}
      {vsheet === "new" && longRow && versions?.range && (
        <NewVersionSheet longWords={longRow.words} range={versions.range} bgOffered={longRow.background > 0} busy={!!busy} said={said?.at === "new" ? said.t : null}
          onTell={(a) => newVersion("new", a)} onClose={closeVsheet} />
      )}
      {vsheet === "list" && versions && (
        <VersionsSheet list={versions} openId={openSel === "story" ? longRow?.id || "" : openSel} canNew={canNew} said={said?.at === "list" ? said.t : null}
          onOpen={(r: VersionRow | LongRow) => show(r.kind === "story" ? "story" : r.id)} onRetry={(r) => r.asked && newVersion("list", r.asked)}
          onNew={() => { setSaid(null); setVsheet("new"); }} onClose={closeVsheet} />
      )}
      {viewing && <PhotoViewer photos={viewing.list} start={viewing.start} onClose={closeViewer} />}
    </div>
  );
}

/** Lines that breathe while Scout writes: a wait never looks frozen */
function Breathing({ motion, attr }: { motion: boolean; attr: string }) {
  return (
    <div aria-hidden {...{ [attr]: "" }} className={`mt-5 space-y-3 ${motion ? "animate-pulse" : ""}`}>
      <div className="h-[12px] rounded bg-[#ece5da] w-full" /><div className="h-[12px] rounded bg-[#ece5da] w-[88%]" /><div className="h-[12px] rounded bg-[#ece5da] w-[62%]" />
    </div>
  );
}

/** The top bar: Back, and the page's name */
function Top({ back }: { back: () => void }) {
  return (
    <div data-story-top className="sticky top-0 z-30 bg-[#faf8f5] px-2" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
      <div className="max-w-xl mx-auto grid grid-cols-[1fr_auto_1fr] items-center min-h-[48px]">
        <button type="button" onClick={back} className="justify-self-start min-h-[44px] px-2 text-[15px] text-[#514636]">‹ Back</button>
        <p className="text-[16px] font-medium text-[#3a3128]">{W.top}</p>
        <span />
      </div>
    </div>
  );
}
