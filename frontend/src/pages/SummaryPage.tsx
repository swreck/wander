/**
 * Trip summaries (Batch 259; plan trip-data/december-plan/batch-259-notes.md, section 3.6). Ken (Dec 29 2026): "Trip
 * summaries: the ones that join photos to notes are not built. >> do IT!" One person's own notes, in their own words,
 * with their own photos beside them, day by day or in themes. Years ago an AI turned Ken's travel notes into "themes"
 * and lost what he said: here his words are dark and Scout's joining words gray, every day opens onto the notes it was
 * written from, and nothing is ever written over.
 *   /summaries      A. their summaries first when they have any, then the choices for another, one already chosen in
 *                      each group, and one button
 *   /summaries/:id  B. the wait, said in words; C. reading it, changing it, sending it
 * Design: Apple Journal's reading column, Polarsteps' day-by-day trip, the weather page's one screen with detail in
 * place. Every hook sits above every early return.
 *
 * Batch 260 (plan trip-data/december-plan/batch-260-notes.md, section 3): a summary at any length. Ken (Dec 30 2026):
 * "From the earliest days of hypermedia I've been taken by idea of adjustable length… Travel logs seem a great target
 * fit this concept." Ted Nelson's StretchText: one control in the bar at the top (and a pinch on the page) reads it from
 * a line a day to every word he wrote. Shorter only chooses his own sentences, the place he was reading stays under his
 * thumb, and Send sends the length he is reading.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { PhotoViewer } from "../components/DayPhotos";
import SendGlyph from "../components/SendGlyph";
import ChoicesForm from "../components/summary/Choices";
import SectionView, { INK, QUIET } from "../components/summary/SectionView";
import { DaysSheet, KindSheet, SendSheet, type DaysPick, type PdfState } from "../components/summary/Sheets";
import {
  W, waitWords, fromLine, addedLine, whenWords, kindButton, leftOutWords, hasScoutWords, rewriting, unreachable, lastNumber,
  listSummaries, createSummary, readSummary, askChange, writeIn, writeEverything, writeRest, editSection, removeSummary, datesWithYear,
  type SummaryView, type Choices, type SummaryRow, type Choice, type Kind,
} from "../lib/tripSummaries";
import { shareText, settleAt, atLength, wordsShowing, lengthLine, lengthName, pdfPhotoCount, leftOutShowing, STOPS, EVERY_WORD, type Shown } from "../lib/summaryLength";
import { useAuth, viewerOf } from "../contexts/AuthContext";
import { savedGuideData, guideData } from "../lib/guideData";
import { ownTrip } from "../lib/cityFor";
import { namesInWords } from "../lib/papers";
import { sheetTakes, toShareSheet } from "../lib/tripPhotos";

const lastTrip = () => { try { return localStorage.getItem("wander:last-trip-id"); } catch { return null; } };
// (Batch 260: the length last read, per summary, and whether the line about the control has been seen; each in
// try/catch, so a phone that refuses storage still opens at Whole)
const lengthKey = (id: string) => `wander:summary-length:${id}`;
const storedLength = (id?: string) => {
  if (!id) return 200;
  try { const raw = localStorage.getItem(lengthKey(id)); const x = Number(raw); return raw !== null && raw !== "" && Number.isFinite(x) ? Math.max(0, Math.min(300, Math.round(x))) : 200; } catch { return 200; }
};
const keepLength = (id: string, v: number) => { try { localStorage.setItem(lengthKey(id), String(v)); } catch { /* the page works without it */ } };
const hintWasSeen = () => { try { return localStorage.getItem("wander:summary-length-seen") === "1"; } catch { return false; } };
const markHintSeen = () => { try { localStorage.setItem("wander:summary-length-seen", "1"); } catch { /* the page works without it */ } };
const reducedMotion = () => { try { return !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };

/** Shorter: two short lines. Longer: five. As the small and the tall "A" at the ends of iPhone's text-size slider. */
function ShortGlyph() {
  return <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden className="shrink-0" fill="none" stroke="#6b5d4a" strokeWidth="1.7" strokeLinecap="round"><path d="M6 9h10M6 13h7" /></svg>;
}
function LongGlyph() {
  return <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden className="shrink-0" fill="none" stroke="#6b5d4a" strokeWidth="1.7" strokeLinecap="round"><path d="M3 4h16M3 7.5h16M3 11h16M3 14.5h16M3 18h10" /></svg>;
}

/**
 * The control: a native range for the keyboard and VoiceOver, moved by touch from anywhere along its 44 pt height (the
 * iPhone's own range moves only from its thumb). A finger that lands on the thumb keeps its hold on it; one that lands
 * on the track takes the thumb there. Let go, it settles (summaryLength settleAt). The arrow keys go stop to stop.
 */
function LengthBar({ value, line, onMove, onSettle, onGrab }: { value: number; line: string; onMove: (v: number, settle?: boolean) => void; onSettle: () => void; onGrab: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; grab: number } | null>(null);
  const box = () => track.current!.getBoundingClientRect();
  const at = (x: number, grab: number) => { const r = box(); return Math.max(0, Math.min(1, (x - grab - r.left - 14) / Math.max(1, r.width - 28))) * 300; };
  const end = (e: React.PointerEvent) => { const d = drag.current; if (d && d.id === e.pointerId) { drag.current = null; onSettle(); } };
  const f = value / 300;
  return (
    <div className="max-w-xl mx-auto px-3 pb-1.5" data-summary-length>
      <div className="flex items-center gap-2">
        <ShortGlyph />
        <div ref={track} data-summary-length-track className="relative flex-1 h-[44px] touch-none select-none"
          onPointerDown={(e) => {
            if (e.button > 0 || !track.current) return;
            const r = box(), tx = r.left + 14 + (r.width - 28) * f;
            const grab = Math.abs(e.clientX - tx) <= 22 ? e.clientX - tx : 0;
            drag.current = { id: e.pointerId, grab };
            onGrab();
            try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer */ }
            onMove(at(e.clientX, grab));
          }}
          onPointerMove={(e) => { const d = drag.current; if (d && d.id === e.pointerId) onMove(at(e.clientX, d.grab)); }}
          onPointerUp={end} onPointerCancel={end}>
          {STOPS.map((s) => (
            <span key={s} aria-hidden className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[2px] h-[10px] rounded-full bg-[#d6ccbd]"
              style={{ left: `calc(14px + (100% - 28px) * ${s / 300})` }} />
          ))}
          <input type="range" min={0} max={300} step={1} value={value} aria-label={W.lengthLabel} aria-valuetext={line} data-summary-length-input
            className="wander-length absolute inset-0" style={{ ["--fill" as string]: `calc(14px + (100% - 28px) * ${f})` } as React.CSSProperties}
            onChange={(e) => onMove(Number(e.target.value))}
            onKeyDown={(e) => {
              const up = e.key === "ArrowRight" || e.key === "ArrowUp", down = e.key === "ArrowLeft" || e.key === "ArrowDown";
              if (e.key === "Home" || e.key === "End") { e.preventDefault(); onMove(e.key === "Home" ? 0 : 300, true); return; }
              if (!up && !down) return;
              e.preventDefault();
              onMove(up ? (STOPS.find((s) => s > value) ?? 300) : ([...STOPS].reverse().find((s) => s < value) ?? 0), true);
            }} />
        </div>
        <LongGlyph />
      </div>
      <p data-summary-length-line aria-live="polite" className="text-[13px] leading-tight text-center -mt-1" style={{ color: QUIET }}>{line}</p>
    </div>
  );
}
/** A line said where the person is looking: under the top's buttons, under the two choices, at the box, at Send, or at
 *  their other summaries (fix N, Dec 30 2026: a day picked from the sheet with no signal did nothing and said nothing) */
type Where = "top" | "days" | "ask" | "send" | "others" | "left";
const failWords = (e: any) => (unreachable(e) ? W.offlineTry : W.notSent);

/** After a sheet's Back step has come off, so a move to another screen is never taken back with it */
function afterSheet(fn: () => void) {
  let done = false;
  const go = () => { if (done) return; done = true; window.removeEventListener("popstate", go); fn(); };
  window.addEventListener("popstate", go);
  setTimeout(go, 500);
}

/** The app's moving dots (Scout's chat), standing for a sentence's full stop */
function Dots() {
  return (
    <>
      <span className="sr-only">.</span>
      <span className="inline-flex gap-0.5 ml-0.5" aria-hidden>
        <span className="animate-bounce" style={{ animationDelay: "0ms" }}>.</span>
        <span className="animate-bounce" style={{ animationDelay: "150ms" }}>.</span>
        <span className="animate-bounce" style={{ animationDelay: "300ms" }}>.</span>
      </span>
    </>
  );
}
/** "Scout is rewriting it" with the moving dots, then the rest of the words as written */
function Rewriting() {
  const [head, ...rest] = W.rewriting.split(". ");
  return <>{head}<Dots /> {rest.join(". ")}</>;
}

export default function SummaryPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tripId, setTripId] = useState<string | null>(lastTrip);
  const [list, setList] = useState<{ summaries: SummaryRow[]; choices: Choices } | null>(null);
  const [listState, setListState] = useState<"loading" | "ready" | "unreachable">("loading");
  const [view, setView] = useState<SummaryView | null>(null);
  const [viewState, setViewState] = useState<"loading" | "ready" | "gone" | "unreachable">("loading");
  const [offline, setOffline] = useState(false);
  const [version, setVersion] = useState<number | null>(null);
  const [kick, setKick] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<"days" | "kind" | null>(null);
  const [leftOpen, setLeftOpen] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [ask, setAsk] = useState("");
  const [said, setSaid] = useState<{ at: Where; t: string } | null>(null);
  // (a change asked from the box on this visit: from the tap until the new writing shows, the box gives way to the wait)
  const [askedHere, setAskedHere] = useState(false);
  const askedAfter = useRef(0);
  const [viewing, setViewing] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);
  // (Batch 260: how long it reads, 0 to 300; the parts opened whole by a tap on their heading; the line said once)
  const [len, setLen] = useState(() => storedLength(id));
  const lenRef = useRef(len);
  const [opened, setOpened] = useState<ReadonlySet<string>>(() => new Set());
  const openedRef = useRef(opened);
  const [hintSeen, setHintSeen] = useState(hintWasSeen);
  const [motion, setMotion] = useState(() => !reducedMotion());
  const bar = useRef<HTMLDivElement>(null);
  const sectionsEl = useRef<HTMLDivElement>(null);
  /** The place he was reading, before a change of length is drawn: an element by its mark, and its top on the screen */
  const hold = useRef<{ attr: "data-sent" | "data-summary-heading"; val: string; top: number } | null>(null);
  /** The thing held through one drag or pinch (kept while it shows), and whether one is under way */
  const held = useRef<{ attr: "data-sent" | "data-summary-heading"; val: string } | null>(null);
  const gesture = useRef(false);
  const pinch = useRef({ pts: new Map<number, { x: number; y: number }>(), d0: 0, v0: 200, on: false, at: 0 });
  // (Batch 261: the send sheet, and the PDF made at the length being read; one being made can be stopped)
  const { user } = useAuth();
  const [sendOpen, setSendOpen] = useState(false);
  const [wordsSaid, setWordsSaid] = useState<string | null>(null);
  const [pdf, setPdf] = useState<PdfState>({ at: "idle" });
  const pdfRun = useRef<AbortController | null>(null);

  useEffect(() => { const x = storedLength(id); lenRef.current = x; setLen(x); openedRef.current = new Set(); setOpened(openedRef.current); }, [id]);
  useEffect(() => {
    const m = (() => { try { return window.matchMedia?.("(prefers-reduced-motion: reduce)") || null; } catch { return null; } })();
    if (!m) return;
    const f = () => setMotion(!m.matches);
    m.addEventListener?.("change", f);
    return () => m.removeEventListener?.("change", f);
  }, []);
  // (after a change of length is drawn, in the same frame: the place he was reading goes back to where it was)
  useLayoutEffect(() => {
    const h = hold.current;
    if (!h) return;
    hold.current = null;
    const el = document.querySelector(`[${h.attr}="${CSS.escape(h.val)}"]`);
    if (!el) return;
    const d = el.getBoundingClientRect().top - h.top;
    if (Math.abs(d) >= 0.5) window.scrollTo({ top: window.scrollY + d, behavior: "instant" as ScrollBehavior });
    document.querySelectorAll("[data-summary-held]").forEach((x) => { if (x !== el) x.removeAttribute("data-summary-held"); });
    el.setAttribute("data-summary-held", "");
  });
  // (the hold is ours alone: the browser's own scroll anchoring (Chrome's; Safari on the iPhone has none) is off on this
  // page, so the two never fight)
  useEffect(() => {
    const root = document.documentElement;
    const was = root.style.overflowAnchor;
    root.style.overflowAnchor = "none";
    return () => { root.style.overflowAnchor = was; };
  }, []);
  // (two fingers on the page: the phone neither scrolls nor zooms while they read it shorter or longer; one finger
  // scrolls as always. Safari's own zoom is its gesture events)
  const hasView = !!view;
  useEffect(() => {
    const el = sectionsEl.current;
    if (!el) return;
    const move = (e: TouchEvent) => { if (e.touches.length >= 2) e.preventDefault(); };
    const gesture = (e: Event) => e.preventDefault();
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("gesturestart", gesture);
    el.addEventListener("gesturechange", gesture);
    return () => { el.removeEventListener("touchmove", move); el.removeEventListener("gesturestart", gesture); el.removeEventListener("gesturechange", gesture); };
  }, [hasView, id]);

  // (the trip: the summary's own, else the one this phone last opened, else the one Wander says is current)
  useEffect(() => { if (view?.summary.tripId && view.summary.tripId !== tripId) setTripId(view.summary.tripId); }, [view?.summary.tripId, tripId]);
  useEffect(() => {
    if (tripId || id) return;
    let live = true;
    api.get<{ id?: string } | null>("/trips/active").then((r) => { if (live && r?.id) setTripId(r.id); }).catch(() => { if (live) setListState("unreachable"); });
    return () => { live = false; };
  }, [tripId, id]);
  // (the choices and the person's summaries: the first screen, and the sheets on a summary)
  useEffect(() => {
    if (!tripId) return;
    let live = true;
    listSummaries(tripId).then((r) => { if (live) { setList(r); setListState("ready"); } }).catch(() => { if (live) setListState((s) => (s === "ready" ? s : "unreachable")); });
    return () => { live = false; };
  }, [tripId, kick, id]);
  // (a summary: read now, and again every 1.5 s while it is being written; with no answer it is asked again every 3 s,
  // and a lost signal is said under the wait)
  useEffect(() => {
    if (!id) return;
    let live = true;
    let t: ReturnType<typeof setTimeout> | undefined;
    const go = async () => {
      try {
        const v = await readSummary(id, version);
        if (!live) return;
        setView(v); setViewState("ready"); setOffline(false);
        if (waitWords(v)) t = setTimeout(go, 1500);
      } catch (e: any) {
        if (!live) return;
        if (e?.status === 404) { setViewState("gone"); return; }
        // (any other failure is Wander not answering, to the person: said, and asked again. The reader's walk, Dec 30
        // 2026: a gateway's 500 stopped the asking, and "2 are done" stayed with no word)
        if (unreachable(e) || e?.status >= 500) { setOffline(true); setViewState((s) => (s === "loading" ? "unreachable" : s)); }
        t = setTimeout(go, 3000);
      }
    };
    go();
    return () => { live = false; if (t) clearTimeout(t); };
  }, [id, version, kick]);
  useEffect(() => { if (said?.t !== W.copied) return; const t = setTimeout(() => setSaid(null), 3000); return () => clearTimeout(t); }, [said]);
  useEffect(() => { setLeftOpen(false); setVersionsOpen(false); setError(null); setSaid(null); setVersion(null); setAskedHere(false); }, [id]);
  // (the change asked from the box has come: the new writing, read from its top; or the reason it could not be, at the box)
  useEffect(() => {
    if (!askedHere || !view || rewriting(view)) return;
    const shownNow = view.version;
    if (shownNow && shownNow.latest && shownNow.number > askedAfter.current) {
      setAskedHere(false);
      window.scrollTo({ top: 0 });
    } else if (view.notice && view.notice.number > askedAfter.current) {
      setAskedHere(false);
      const n = view.notice;
      setSaid({ at: "ask", t: n.why === "ceiling" ? W.ceiling : n.why === "down" ? W.down : W.couldnt });
    }
  }, [askedHere, view]);

  const photoOrder = useMemo(() => {
    const ids = (view?.version?.sections || []).flatMap((s) => s.blocks.flatMap((b) => (b.type === "photos" ? b.ids : [])));
    const byId = new Map((view?.photos || []).map((p) => [p.id, p]));
    return ids.map((x) => byId.get(x)).filter((p): p is NonNullable<typeof p> => !!p);
  }, [view]);
  const photoMap = useMemo(() => new Map((view?.photos || []).map((p) => [p.id, p])), [view]);
  const noteMap = useMemo(() => new Map((view?.notes || []).map((n) => [n.id, n])), [view]);
  const closeViewer = useCallback(() => setViewing(null), []);
  const openPhoto = useCallback((pid: string) => setViewing(pid), []);
  const back = () => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate("/notes"));

  // ── Batch 260: the length ──
  // (the control shows only on a finished writing; while one writes the page reads Whole, as it always has)
  const barOn = !!id && viewState === "ready" && !!view?.version && !waitWords(view);
  const readAt = barOn ? len : 200;
  const sectionsNow = view?.version?.sections || [];
  // ── Batch 261: sending, the words or a PDF ──
  // (a PDF is for one length, one set of days opened and one writing: when any of them changes, a ready PDF is dropped
  // and one being made stops, so a stale one is never sent)
  const pdfFor = `${id}|${view?.version?.number ?? ""}|${readAt}|${[...opened].sort().join(",")}`;
  useEffect(() => { pdfRun.current?.abort(); pdfRun.current = null; setPdf({ at: "idle" }); }, [pdfFor]);
  useEffect(() => () => pdfRun.current?.abort(), []);
  const shareFile = useMemo(() => sheetTakes([new File([], "summary.pdf", { type: "application/pdf" })]), []);
  const stopPdf = () => { pdfRun.current?.abort(); pdfRun.current = null; setPdf((p) => (p.at === "making" ? { at: "idle" } : p)); };
  const openSend = () => { setWordsSaid(null); setPdf((p) => (p.at === "said" ? { at: "idle" } : p)); setSendOpen(true); };
  // (the phone's Back or Close: a PDF being made stops; a ready one is kept for this length)
  const closeSend = () => { setSendOpen(false); stopPdf(); };
  /** The name at the PDF's top and on its file: the trip's name as Wander shows it to this person (their own countries,
   *  CLAUDE.md §1, Dec 8) for the whole trip or certain days, the city for a city; else the summary's own title */
  const pdfName = async (v: SummaryView): Promise<string> => {
    if (v.summary.spanKind === "city" && v.summary.spanCity) return v.summary.spanCity;
    const data = savedGuideData(v.summary.tripId) || await Promise.race([guideData(v.summary.tripId).catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), 4000))]);
    const own = ownTrip(data, viewerOf(user))?.countries;
    return own ? namesInWords(own) : data?.trip?.name || v.summary.title;
  };
  const makePdf = async () => {
    const v = view;
    if (!v?.version) return;
    pdfRun.current?.abort();
    const run = new AbortController();
    pdfRun.current = run;
    setPdf({ at: "making", done: 0, total: 0 });
    try {
      const [{ makeSummaryPdf }, name] = await Promise.all([import("../lib/summaryPdf"), pdfName(v)]);
      if (pdfRun.current !== run) return;
      const made = await makeSummaryPdf({
        view: v, v: readAt, opened: barOn ? opened : new Set(), name, dates: datesWithYear(v),
        themed: v.version.sections.some((s) => !s.day && s.key !== "more" && !!s.heading),
        person: (user?.displayName || "").trim().split(/\s+/)[0] || "",
        signal: run.signal, onProgress: (done, total) => { if (pdfRun.current === run) setPdf({ at: "making", done, total }); },
      });
      if (pdfRun.current !== run) return;
      pdfRun.current = null;
      setPdf({ at: "ready", file: made.file, pages: made.pages });
    } catch (e: any) {
      if (pdfRun.current !== run) return;
      pdfRun.current = null;
      if (e?.why === "cancelled") { setPdf({ at: "idle" }); return; }
      const off = e?.why === "offline" || (typeof navigator !== "undefined" && navigator.onLine === false);
      setPdf({ at: "said", t: off ? W.pdfOffline : W.pdfFailed });
    }
  };
  /** "Send or save it": the iPhone's share sheet with the file (straight from this tap); where it can't take a file, saved */
  const goPdf = async () => {
    if (pdf.at !== "ready") return;
    const f = pdf.file;
    if (shareFile && sheetTakes([f])) {
      const r = await toShareSheet([f]);
      if (r === "shared") setSendOpen(false);
      if (r !== "failed") return;
    }
    const url = URL.createObjectURL(f);
    const a = document.createElement("a");
    a.href = url; a.download = f.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };
  /**
   * What is held as the length changes (the fix round, Dec 30: the eye is in the middle, not at the top). Of the day
   * headings and the sentences showing between the bar's lower edge and the tab bar's top, the one nearest 40% of that
   * height that still shows at `next`; through one drag or pinch the same one, as long as it shows. If nothing there
   * survives, the heading of the day at that 40% line, brought to just under the bar if it is above the screen. Its
   * mark and the top it should have after the change is drawn.
   */
  const anchorFor = (next: number) => {
    const root = sectionsEl.current;
    if (!root) return null;
    const edge = bar.current?.getBoundingClientRect().bottom ?? 0;
    const nav = document.querySelector("nav.wander-bar");
    const foot = nav ? nav.getBoundingClientRect().top : window.innerHeight;
    const line = edge + 0.4 * Math.max(0, foot - edge);
    const byKey = new Map(sectionsNow.map((s) => [s.key, s]));
    const cache = new Map<string, Shown>();
    const stays = (el: Element) => {
      const id = el.getAttribute("data-sent");
      if (id === null) return true;
      if (next >= EVERY_WORD) return false;
      const [key, b, i] = id.split("|");
      const s = byKey.get(key);
      if (!s) return false;
      if (!cache.has(key)) cache.set(key, atLength(s, next));
      const x = cache.get(key)![Number(b)];
      return !!x && "s" in x && !!x.s[Number(i)];
    };
    const mark = (el: Element) => (el.hasAttribute("data-sent")
      ? { attr: "data-sent" as const, val: el.getAttribute("data-sent")! }
      : { attr: "data-summary-heading" as const, val: el.getAttribute("data-summary-heading")! });
    const shows = (el: Element | null): el is Element => { if (!el) return false; const r = el.getBoundingClientRect(); return !!(r.width || r.height); };
    const keep = (el: Element, top = el.getBoundingClientRect().top) => { held.current = mark(el); return { ...held.current, top }; };
    // (through one drag or pinch: the same one, while it shows)
    const was = gesture.current ? held.current : null;
    if (was) {
      const el = root.querySelector(`[${was.attr}="${CSS.escape(was.val)}"]`);
      if (shows(el) && stays(el)) return keep(el);
    }
    let best: Element | null = null, bestD = Infinity;
    for (const el of root.querySelectorAll("[data-sent], [data-summary-heading]")) {
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      if (r.bottom <= edge || r.top >= foot || !stays(el)) continue;
      const d = line < r.top ? r.top - line : line > r.bottom ? line - r.bottom : 0;
      if (d < bestD) { best = el; bestD = d; }
    }
    if (best) return keep(best);
    // (nothing on the screen survives: the heading of the day at the line)
    const day = [...root.querySelectorAll("[data-summary-section]")].find((x) => { const r = x.getBoundingClientRect(); return r.top <= line && r.bottom >= line; });
    const h = day?.querySelector("[data-summary-heading]");
    if (!h) return null;
    const t = h.getBoundingClientRect().top;
    return keep(h, t < edge ? edge + 8 : t);
  };
  /** A new length: the place he was reading held, every part opened whole folded back, the line about it said no more */
  const changeLength = (raw: number, settle = false) => {
    if (!Number.isFinite(raw)) return;
    const next = settle ? settleAt(raw) : Math.max(0, Math.min(300, Math.round(raw)));
    const was = lenRef.current;
    if (next === was && !openedRef.current.size) return;
    hold.current = barOn ? anchorFor(next) : null;
    lenRef.current = next;
    setLen(next);
    if (openedRef.current.size) { openedRef.current = new Set(); setOpened(openedRef.current); }
    if (id) keepLength(id, next);
    if (next !== was && !hintSeen) { setHintSeen(true); markHintSeen(); }
  };
  const settleLength = () => { changeLength(lenRef.current, true); gesture.current = false; held.current = null; };
  const grab = () => { gesture.current = true; held.current = null; };
  const toggleOpen = useCallback((key: string) => {
    const n = new Set(openedRef.current);
    if (n.has(key)) n.delete(key); else n.add(key);
    openedRef.current = n;
    setOpened(n);
  }, []);
  // (a pinch anywhere on the reading column, photos included: apart for longer, together for shorter. 170 for each
  // doubling of the fingers' distance, so a spread to one and a half times is about one stop (the reader found 150 too
  // touchy). A tap right after a pinch opens nothing)
  const pinchDown = (e: React.PointerEvent) => {
    if (e.pointerType !== "touch" || !barOn) return;
    const p = pinch.current;
    // (the first finger of a new touch starts afresh: a finger whose lift was never heard is forgotten)
    if (e.isPrimary) { p.pts.clear(); p.on = false; }
    p.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (p.pts.size === 2) {
      const [a, b] = [...p.pts.values()];
      p.d0 = Math.hypot(a.x - b.x, a.y - b.y);
      p.v0 = lenRef.current;
      p.on = p.d0 > 0;
      if (p.on) grab();
    }
  };
  const pinchMove = (e: React.PointerEvent) => {
    const p = pinch.current;
    if (!p.pts.has(e.pointerId)) return;
    p.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!p.on || p.pts.size !== 2) return;
    const [a, b] = [...p.pts.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d > 0) changeLength(p.v0 + 170 * Math.log2(d / p.d0));
  };
  const pinchUp = (e: React.PointerEvent) => {
    const p = pinch.current;
    if (!p.pts.delete(e.pointerId)) return;
    if (p.on && p.pts.size < 2) { p.on = false; p.at = Date.now(); settleLength(); }
  };
  // (a finger lifted where the words under it have just changed, as at "Every word you wrote", is heard by the page
  // itself, so the pinch still settles and the next one works)
  const pinchUpNow = useRef(pinchUp);
  pinchUpNow.current = pinchUp;
  useEffect(() => {
    const up = (e: PointerEvent) => { if (e.pointerType === "touch") pinchUpNow.current(e as unknown as React.PointerEvent); };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => { window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
  }, []);
  const saveSection = useCallback(async (key: string, text: string) => {
    const v = view;
    if (!v?.version) return W.notSent;
    try { await editSection(v.summary.id, v.version.number, key, text); setVersion(null); setKick((k) => k + 1); return null; }
    catch (e: any) { return e?.status === 400 && e?.body?.error ? e.body.error : failWords(e); }
  }, [view]);

  const write = async (c: Choice, replace: boolean) => {
    if (!tripId || busy) return;
    setBusy(true); setError(null); setSaid(null);
    try {
      const r = await createSummary(tripId, c);
      setBusy(false);
      navigate(`/summaries/${r.id}`, { replace });
    } catch (e: any) {
      setBusy(false);
      const t = e?.status === 400 && e?.body?.error ? e.body.error : failWords(e);
      setError(t);
      setSaid({ at: "days", t });
    }
  };
  const act = async (fn: () => Promise<unknown>, at: Where) => {
    setSaid(null);
    try { await fn(); setVersion(null); setKick((k) => k + 1); return true; } catch (e: any) { setSaid({ at, t: failWords(e) }); return false; }
  };
  const sendAsk = async () => {
    const v = view;
    const a = ask.trim();
    if (!v || !a || waitWords(v) || askedHere) return;
    const shown = v.version;
    askedAfter.current = lastNumber(v);
    setAskedHere(true); setSaid(null);
    try {
      await askChange(v.summary.id, a, shown && !shown.latest ? shown.number : null);
      setAsk(""); setVersion(null); setKick((k) => k + 1);
    } catch (e: any) {
      setAskedHere(false);
      setSaid({ at: "ask", t: failWords(e) });
    }
  };
  /** "The words": what Send always did. What is showing, at the length he is reading, parts opened whole sent whole */
  const sendWords = async () => {
    if (!view) return;
    const t = shareText(view, readAt, opened);
    try {
      if (navigator.share) { await navigator.share({ title: t.title, text: t.text }); setSendOpen(false); return; }
    } catch (e: any) { if (e?.name === "AbortError") return; }
    // (the words already begin with the title: copied once, never twice)
    try { await navigator.clipboard.writeText(t.text); setWordsSaid(W.copied); } catch { setWordsSaid(W.notSent); }
  };
  const saidAt = (at: Where, cls = "mt-2") => (said && said.at === at && said.t !== W.copied
    ? <p role="alert" data-summary-said={at} className={`${cls} text-[14px] leading-snug text-[#8a3a1a]`}>{said.t}</p> : null);

  // ── A. The first open: their summaries first when they have any, then the choices ──
  if (!id) {
    const c = list?.choices;
    const mine = list?.summaries || [];
    return (
      <div className="min-h-[100dvh] bg-[#faf8f5] pb-28">
        <div className="sticky top-0 z-30 bg-[#faf8f5]/95 backdrop-blur-sm px-2" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
          <div className="max-w-xl mx-auto flex items-center min-h-[48px]">
            <button type="button" onClick={back} className="min-h-[44px] px-2 text-[15px] text-[#514636]">‹ Back</button>
          </div>
        </div>
        <main className="max-w-xl mx-auto px-4" data-summary-first>
          <h1 className="text-[28px] font-light leading-tight mt-1" style={{ color: INK }}>{W.title}</h1>
          {listState === "loading" && <p className="text-[15px] mt-3" style={{ color: QUIET }} aria-live="polite">Finding your notes and photos…</p>}
          {listState === "unreachable" && <p className="text-[15px] mt-3" style={{ color: QUIET }}>{W.offline.split(".")[0]}. Try again when you have a signal.</p>}
          {c && !c.trip && (
            <>
              <p data-summary-none className="text-[16px] leading-snug mt-3" style={{ color: INK }}>{W.none}</p>
              <button type="button" onClick={() => navigate("/notes")} className="mt-3 min-h-[44px] text-[16px] font-medium underline underline-offset-2" style={{ color: "#514636" }}>{W.writeNote}</button>
            </>
          )}
          {c && c.trip && (
            <>
              {mine.length > 0 && (
                <div className="mt-4" data-summary-others>
                  <h2 className="text-[15px] font-medium mb-1" style={{ color: INK }}>{W.yours}</h2>
                  {mine.map((s) => (
                    <button key={s.id} type="button" onClick={() => navigate(`/summaries/${s.id}`)} className="w-full min-h-[52px] text-left text-[16px] border-t border-[#e8e1d6] py-2.5" style={{ color: INK }}>
                      {s.title} · {s.kindWords} ›
                      {s.writtenAt ? <span className="block text-[13px] mt-0.5" style={{ color: QUIET }}>Written {whenWords(s.writtenAt)}</span> : null}
                    </button>
                  ))}
                </div>
              )}
              {mine.length > 0 && <h2 data-summary-write-another className="text-[20px] font-light leading-snug mt-10" style={{ color: INK }}>{W.writeAnother}</h2>}
              <p className="text-[16px] leading-snug mt-2" style={{ color: QUIET }}>{W.intro}</p>
              <ChoicesForm choices={c} busy={busy} error={error} onWrite={(x) => write(x, mine.length === 0)} />
            </>
          )}
        </main>
      </div>
    );
  }

  // ── B and C. One summary ──
  const v = view;
  const wait = v ? waitWords(v) : null;
  const shown = v?.version || null;
  const latest = !shown || shown.latest;
  const leftOut = shown?.leftOut || [];
  const leftNotes = (why: "logistics" | "scout") => leftOut.filter((l) => l.why === why).map((l) => noteMap.get(l.noteId)).filter((n): n is NonNullable<typeof n> => !!n);
  const stoppedNow = (shown?.status === "stopped") || (v?.writing?.status === "stopped");
  // (Batch 261's fix round: while Scout writes, the send sheet's rows wait; a first writing holds some days only, so its
  // words wait too, and a rewriting's words already written may go)
  const sendWait: "pdf" | "both" | null = wait ? (shown?.status === "writing" ? "both" : "pdf") : null;
  const ceilingDay = !!shown?.sections.some((s) => s.why === "ceiling");
  const notice = v?.notice ? (v.notice.why === "ceiling" ? W.ceiling : v.notice.why === "down" ? (v.notice.first ? W.downFirst : W.down) : (v.notice.first ? W.couldntFirst : W.couldnt)) : null;
  const added = v && latest && !v.changed.changed ? addedLine(v.changed) : null;
  const spanNow: DaysPick | null = v ? { spanKind: v.summary.spanKind, spanCity: v.summary.spanCity, spanFrom: v.summary.spanFrom, spanTo: v.summary.spanTo } : null;
  const notesInSpan = v?.counts.notes ?? 0;
  // (the box gives way to the wait from the tap until the new writing shows; at the top only when it was asked elsewhere)
  const boxWaits = askedHere || rewriting(v);
  const topWait = wait && !askedHere ? wait : null;
  const themed = !!shown?.sections.some((s) => !s.day && s.key !== "more" && s.heading);
  const pickDays = (p: DaysPick) => { setSheet(null); if (!v) return; afterSheet(() => write({ ...p, kind: notesInSpanFor(p) ? v.summary.kind : "facts", ownWords: v.summary.ownWords }, false)); };
  const notesInSpanFor = (p: DaysPick) => {
    const days = list?.choices.days || [];
    const inIt = p.spanKind === "trip" ? days : p.spanKind === "city" ? days.filter((d) => d.city === p.spanCity) : days.filter((d) => d.date >= (p.spanFrom || "") && d.date <= (p.spanTo || p.spanFrom || ""));
    return inIt.reduce((n, d) => n + d.notes, 0);
  };
  const pickKind = (k: Kind, own?: string) => { setSheet(null); if (!spanNow) return; afterSheet(() => write({ ...spanNow, kind: k, ...(own ? { ownWords: own } : {}) }, false)); };

  return (
    <div className="min-h-[100dvh] bg-[#faf8f5] pb-28" ref={top}>
      {/* (the top bar stays, as Photos has it; Batch 260: with the control in it, on a finished writing) */}
      <div ref={bar} data-summary-bar className="sticky top-0 z-30 bg-[#faf8f5] px-2" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
        <div className="max-w-xl mx-auto flex items-center justify-between min-h-[48px]">
          <button type="button" onClick={back} className="min-h-[44px] px-2 text-[15px] text-[#514636]">‹ Back</button>
          {shown && <button type="button" onClick={openSend} aria-label={W.sendThis} data-summary-send-top className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#514636]"><SendGlyph size={22} /></button>}
        </div>
        {barOn && v && <LengthBar value={len} line={lengthLine(len, v.summary.kind, wordsShowing(v, len, opened))} onMove={changeLength} onSettle={settleLength} onGrab={grab} />}
      </div>
      <main className="max-w-xl mx-auto px-4" data-summary-reading>
        {viewState === "loading" && <p className="text-[15px] mt-3" style={{ color: QUIET }} aria-live="polite">Opening your summary…</p>}
        {viewState === "gone" && (
          <>
            <p className="text-[16px] mt-3" style={{ color: INK }}>That summary isn't here any more.</p>
            <button type="button" onClick={() => navigate("/summaries", { replace: true })} className="mt-2 min-h-[44px] text-[16px] underline underline-offset-2" style={{ color: "#514636" }}>{W.title} ›</button>
          </>
        )}
        {viewState === "unreachable" && !v && <p className="text-[15px] mt-3" style={{ color: QUIET }} role="status">{W.offline.split(".")[0]}. Wander will try again when you have a signal.</p>}
        {v && (
          <>
            {!latest && shown && (
              <p data-summary-earlier-line className="mt-1 mb-2 text-[14px] rounded-lg bg-white border border-[#e0d8cc] px-3 py-2" style={{ color: INK }}>
                This is how it read {whenWords(shown.at)}.{" "}
                <button type="button" onClick={() => setVersion(null)} className="underline underline-offset-2 font-medium" style={{ color: "#514636" }}>{W.backToNow}</button>
              </p>
            )}
            <h1 className="text-[28px] font-light leading-tight mt-1" style={{ color: INK }}>{v.summary.title}</h1>
            <p className="text-[14px] mt-1" style={{ color: QUIET }}>{shown ? fromLine(v) : v.summary.dates}</p>
            {/* (said once, on the first summary opened with the control; gone for good the first time the length changes) */}
            {barOn && !hintSeen && <p data-summary-length-hint className="text-[14px] leading-snug mt-2" style={{ color: INK }}>{W.lengthHint}</p>}

            {/* (B: never a still screen without words) */}
            {topWait && <p data-summary-wait role="status" aria-live="polite" className="mt-3 text-[15px] leading-snug" style={{ color: INK }}>{topWait}</p>}
            {topWait && offline && <p data-summary-offline role="status" className="mt-1 text-[14px] leading-snug text-[#8a3a1a]">{W.offlineWriting}</p>}
            {stoppedNow && !wait && (
              <button type="button" data-summary-rest onClick={() => act(() => writeRest(v.summary.id), "top")} className="mt-3 min-h-[44px] text-left text-[15px] underline underline-offset-2" style={{ color: "#514636" }}>{W.stopped}</button>
            )}
            {notice && !wait && !askedHere && <p data-summary-notice role="status" className="mt-3 text-[15px] leading-snug" style={{ color: INK }}>{notice}</p>}
            {ceilingDay && !notice && <p data-summary-notice role="status" className="mt-3 text-[15px] leading-snug" style={{ color: INK }}>{W.ceiling}</p>}
            {latest && v.changed.changed && !wait && (
              <p data-summary-changed className="mt-3 text-[15px] leading-snug" style={{ color: INK }}>Your notes or photos have changed since this was written.{" "}
                <button type="button" onClick={() => act(() => writeIn(v.summary.id), "top")} className="underline underline-offset-2 font-medium" style={{ color: "#514636" }}>Write it again ›</button></p>
            )}
            {added && !wait && (
              <p data-summary-added className="mt-3 text-[15px] leading-snug" style={{ color: INK }}>{added}{" "}
                <button type="button" onClick={() => act(() => writeIn(v.summary.id), "top")} className="underline underline-offset-2 font-medium" style={{ color: "#514636" }}>Write them in ›</button></p>
            )}
            {saidAt("top")}

            {/* (two quiet buttons: the days, and the kind; each opens the same choices as the first screen) */}
            <div className="flex gap-2 mt-4">
              <button type="button" data-summary-days-button disabled={!list} onClick={() => setSheet("days")} className="min-w-0 flex-1 min-h-[40px] px-3 rounded-full border border-[#d6ccbd] bg-white/60 text-[14px] truncate disabled:opacity-50" style={{ color: INK }}>{v.summary.span} ⌄</button>
              <button type="button" data-summary-kind-button disabled={!list} onClick={() => setSheet("kind")} className="min-w-0 flex-1 min-h-[40px] px-3 rounded-full border border-[#d6ccbd] bg-white/60 text-[14px] truncate disabled:opacity-50" style={{ color: INK }}>{kindButton(v.summary.kind)} ⌄</button>
            </div>
            {saidAt("days")}
            {/* (whose words are whose: a theme's heading is Scout's, though it is printed dark; fix Q. Where both apply,
                one line: Batch 260, 3.6) */}
            {themed && hasScoutWords(v) && <p data-summary-headings data-summary-legend className="text-[13px] mt-4" style={{ color: QUIET }}>{W.headingsAndGray}</p>}
            {themed && !hasScoutWords(v) && <p data-summary-headings className="text-[13px] mt-4" style={{ color: QUIET }}>{W.headingsScout}</p>}
            {!themed && hasScoutWords(v) && <p data-summary-legend className="text-[13px] mt-4" style={{ color: QUIET }}>{W.legend}</p>}

            {/* (the reading column: a pinch here reads it shorter or longer; one finger scrolls as always, and the page
                never zooms) */}
            <div ref={sectionsEl} className="mt-2" data-summary-sections style={{ touchAction: "pan-y", overflowAnchor: "none" }}
              onPointerDown={pinchDown} onPointerMove={pinchMove} onPointerUp={pinchUp} onPointerCancel={pinchUp}
              onClickCapture={(e) => { if (pinch.current.pts.size || Date.now() - pinch.current.at < 500) { e.stopPropagation(); e.preventDefault(); } }}>
              {(shown?.sections || []).map((s) => (
                <SectionView key={`${shown!.number}:${s.key}`} s={s} notes={noteMap} photos={photoMap} leftOut={leftOut} canEdit={!wait && !askedHere}
                  onOpenPhoto={openPhoto} onSave={saveSection} v={readAt} opened={barOn && opened.has(s.key)} onToggle={toggleOpen} motion={motion} />
              ))}
            </div>

            {/* (Batch 260, 3.6: the notes left out, at the end of the reading, so his first sentence is high on the first
                screen) */}
            {leftOut.length > 0 && (
              <div className="mt-8" data-summary-left-block>
                <button type="button" data-summary-left-toggle onClick={() => setLeftOpen((o) => !o)} aria-expanded={leftOpen} className="min-h-[40px] text-[15px] underline underline-offset-2 decoration-[#c8bba8]" style={{ color: QUIET }}>
                  {leftOutWords(leftOut.length)}
                </button>
                {leftOpen && (
                  <div data-summary-left className="mt-1 mb-2 rounded-xl bg-white border border-[#e0d8cc] px-3 py-3">
                    {([["logistics", W.leftDetails], ["scout", W.leftScout]] as const).map(([why, head]) => {
                      const ns = leftNotes(why);
                      if (!ns.length) return null;
                      return (
                        <div key={why} className="mb-3 last:mb-1">
                          <h3 className="text-[14px] font-medium" style={{ color: INK }}>{head}</h3>
                          {ns.map((n) => (
                            <div key={n.id} className="mt-2">
                              <p className="text-[12px]" style={{ color: QUIET }}>{new Date(`${n.day}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })}, {n.written}</p>
                              <p className="text-[15px] leading-[1.5] whitespace-pre-wrap [overflow-wrap:anywhere]" style={{ color: INK }}>{n.words}</p>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                    {latest && (
                      <button type="button" data-summary-write-in-all disabled={!!wait || askedHere} onClick={() => act(() => writeEverything(v.summary.id), "left").then((ok) => { if (ok) { setLeftOpen(false); window.scrollTo({ top: 0 }); } })}
                        className="mt-1 w-full min-h-[44px] rounded-xl border border-[#c8bba8] text-[15px] font-medium disabled:opacity-40" style={{ color: INK }}>{W.writeAgainIn}</button>
                    )}
                  </div>
                )}
                {saidAt("left")}
              </div>
            )}

            {(shown || v.notice || v.writing) && (
              <div className="mt-8 border-t border-[#e8e1d6] pt-6">
                <label htmlFor="summary-ask" className="block text-[15px] font-medium" style={{ color: INK }}>{W.askBox}</label>
                {boxWaits ? (
                  <div data-summary-ask-wait role="status" aria-live="polite" className="mt-2 min-h-[64px] rounded-xl bg-white border border-[#e0d8cc] px-3 py-3">
                    <p className="text-[15px] leading-snug" style={{ color: INK }}><Rewriting /></p>
                    {offline && <p data-summary-offline role="status" className="mt-2 text-[14px] leading-snug text-[#8a3a1a]">{W.offlineWriting}</p>}
                  </div>
                ) : (
                  <form className="mt-2 flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); void sendAsk(); }}>
                    <textarea id="summary-ask" data-summary-ask value={ask} onChange={(e) => setAsk(e.target.value)} placeholder={W.askPlaceholder} rows={2} maxLength={500}
                      className="min-w-0 flex-1 rounded-xl bg-white border border-[#e0d8cc] px-3 py-2 text-[16px] leading-snug placeholder:text-[#9c8e7a]" style={{ color: INK }} />
                    <button type="submit" aria-label="Send to Scout" disabled={!ask.trim() || !!wait} data-summary-ask-send
                      className="shrink-0 w-[44px] h-[44px] rounded-full bg-[#514636] text-white flex items-center justify-center transition-transform active:scale-90 active:bg-[#2e271f] disabled:opacity-35">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" /></svg>
                    </button>
                  </form>
                )}
                {saidAt("ask")}
              </div>
            )}

            {v.versions.length > 1 && (
              <div className="mt-6">
                <button type="button" data-summary-versions-toggle onClick={() => setVersionsOpen((o) => !o)} aria-expanded={versionsOpen} className="min-h-[44px] text-[15px] underline underline-offset-2 decoration-[#c8bba8]" style={{ color: QUIET }}>{W.earlier}</button>
                {versionsOpen && (
                  <div data-summary-versions className="mt-1">
                    {[...v.versions].reverse().map((x) => (
                      <button key={x.number} type="button" onClick={() => { setVersion(x.number === v.versions[v.versions.length - 1].number ? null : x.number); setVersionsOpen(false); top.current?.scrollIntoView(); window.scrollTo(0, 0); }}
                        className="w-full min-h-[44px] text-left text-[15px] border-t border-[#e8e1d6] first:border-t-0" style={{ color: shown?.number === x.number ? QUIET : INK }}>
                        {whenWords(x.at)} · {x.how}{shown?.number === x.number ? ` · ${W.openNow}` : ""}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {shown && (
              <div className="mt-8">
                {/* (Batch 261: the same sheet as the send button at the top, so the same word does the same thing) */}
                <button type="button" data-summary-send onClick={openSend} className="w-full min-h-[50px] rounded-xl bg-[#514636] text-white text-[16px] font-medium flex items-center justify-center gap-2">
                  <SendGlyph size={20} /> {W.sendThis}
                </button>
                <p className="text-[13px] mt-2 text-center" style={{ color: QUIET }}>{W.sendThisUnder}</p>
                {saidAt("send")}
              </div>
            )}

            {v.others.length > 0 && (
              <div className="mt-10" data-summary-others>
                <h2 className="text-[15px] font-medium mb-1" style={{ color: INK }}>{W.others}</h2>
                {v.others.map((o) => (
                  <div key={o.id} className="border-t border-[#e8e1d6] py-1">
                    {removing === o.id ? (
                      <div className="py-2">
                        <p className="text-[15px]" style={{ color: INK }}>{W.removeAsk}</p>
                        <div className="flex gap-2 mt-2">
                          <button type="button" onClick={() => setRemoving(null)} className="flex-1 min-h-[44px] rounded-xl border border-[#c8bba8] text-[15px]" style={{ color: INK }}>{W.dontRemove}</button>
                          <button type="button" data-summary-remove-yes onClick={() => act(() => removeSummary(o.id), "others").then(() => setRemoving(null))} className="flex-1 min-h-[44px] rounded-xl bg-[#8a3a1a] text-white text-[15px] font-medium">{W.remove}</button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <button type="button" onClick={() => navigate(`/summaries/${o.id}`)} className="min-w-0 flex-1 min-h-[44px] text-left text-[15px]" style={{ color: INK }}>
                          {o.title} · {o.kindWords} <span style={{ color: QUIET }}>· written {whenWords(o.at)}</span>
                        </button>
                        <button type="button" onClick={() => setRemoving(o.id)} className="shrink-0 min-h-[44px] px-1 text-[14px]" style={{ color: QUIET }}>{W.remove}</button>
                      </div>
                    )}
                  </div>
                ))}
                {saidAt("others")}
              </div>
            )}
          </>
        )}
      </main>

      {sheet === "days" && list && spanNow && <DaysSheet choices={list.choices} now={spanNow} onPick={pickDays} onClose={() => setSheet(null)} />}
      {sheet === "kind" && v && <KindSheet now={{ kind: v.summary.kind, ownWords: v.summary.ownWords }} notes={notesInSpan} onPick={pickKind} onClose={() => setSheet(null)} />}
      {sendOpen && v && shown && (
        <SendSheet onClose={closeSend} onWords={sendWords} wordsSaid={wordsSaid} pdfOn={(barOn || !!sendWait) && !stoppedNow} wait={sendWait}
          left={barOn ? leftOutShowing(v, readAt) : 0} lengthName={lengthName(readAt, v.summary.kind)}
          photos={pdfPhotoCount(v, readAt, barOn ? opened : new Set())} pdf={pdf} onMake={makePdf} onCancel={stopPdf} onGo={goPdf} shareFile={shareFile} />
      )}
      {viewing && photoOrder.length > 0 && (
        <PhotoViewer photos={photoOrder} start={Math.max(0, photoOrder.findIndex((p) => p.id === viewing))} onClose={closeViewer} />
      )}
    </div>
  );
}
