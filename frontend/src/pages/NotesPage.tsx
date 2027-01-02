/**
 * NotesPage — trip notes (Oct 1 2026). Ken: a notes tool he once used kept only "themes" of what he said; here every word
 * written or said is kept exactly, read back with its word count, and stays private unless shared with the trip.
 *
 * Write (or tap the microphone and talk, tap again to stop) → Save → "Saved — 142 words" with the words as kept. No
 * signal: kept on this phone and sent later, and it says so. What's being typed is kept as a draft until it's saved.
 * Below: notes still waiting for signal, search, "Export all my notes", and the notes by day (yours, and others'
 * shared with the trip). Scout's evening question opens this page with ?from=evening.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { scoreOf, Marked as MarkedWords } from "../components/TripSearch";
import { api } from "../lib/api";
import { takeHeldWords } from "../lib/keyboardHold";
import type { Trip } from "../lib/types";
import { guideData } from "../lib/guideData";
import { replayQueue, dropQueued } from "../lib/offlineStore";
import { startVoice, stopVoice, voiceInto, voiceSupported, type VoiceHandlers } from "../lib/voice";
import { useAuth } from "../contexts/AuthContext";
import {
  saveNote, waitingNotes, changeWaitingNote, savedCopy, keepCopy, readDraft, keepDraft, exportText, tripToday, dayWords, sendCopy,
  newClientId, wordCount, overallWords, BACKROADS, placeOf, readView, keepView, type TripNote, type NoteSettings, type SaveBody, type NotesView,
} from "../lib/tripNotes";
import { isLanding, isFor, notLandedYet } from "../lib/guideDisplay";
import { isPlanTrip } from "../lib/planTrip";
import { PapersKeep, PapersList } from "../components/Papers";
import { phoneReport } from "../lib/phoneReport";
import { loadSamples, mergeSamples, type Sample, type SampleItem } from "../lib/samples";
import { SampleRow } from "../components/SampleTag";
import DayPhotos from "../components/DayPhotos";
import SummaryWayIn from "../components/summary/WayIn";
import { START_SIMPLE } from "../lib/startSimple";
import { usedNow } from "../lib/used";
import { resting, onAwake } from "../lib/resting";
import { introShows, dayOfNote, openDays, newestByDay, foldRow, dayRowWords, phoneDay, useNotesFold } from "../lib/notesFold";

type DayOption = { date: string; city: string | null; guided: boolean };
/** A place a note can be about, with the trip days it covers (for its order and its heading) */
type PlaceOption = { name: string; first: string | null; last: string | null };
type Result = { kind: "saved"; note: TripNote; sentWords: number } | { kind: "queued"; words: number } | { kind: "error"; message: string };

// (when Wander was last brought to the front, for the notes-caret report: Ken's phone read vvH=0, as a page just brought
// back does, the time his note's box showed no cursor; Dec 19 2026)
let pageShownAt = Date.now();
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") pageShownAt = Date.now(); });

export default function NotesPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const me = useAuth().user?.displayName || "";
  const params = new URLSearchParams(location.search);
  const fromEvening = params.get("from") === "evening";

  const [tripId, setTripId] = useState<string | null>(null);
  const [tripName, setTripName] = useState("");
  const [zone, setZone] = useState("Asia/Tokyo");
  const [days, setDays] = useState<DayOption[]>([]);
  const [notes, setNotes] = useState<TripNote[]>([]);
  const [waiting, setWaiting] = useState<(SaveBody & { _at: number })[]>([]);
  // A waiting note being changed before it goes (Ken, Oct 9)
  const [changing, setChanging] = useState<{ cid: string; text: string } | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "unreachable">("loading");
  const [settings, setSettings] = useState<NoteSettings | null>(null);
  const [storyAnswer, setStoryAnswer] = useState<string | null>(null);
  // the settings came after the notes were drawn: the story question waits for another visit (it would push them down)
  const settingsLate = useRef(false);
  // (opened from a day: read once, because saving strips ?day= from the address; Nov 29 2026)
  const openedForDay = useRef<string | null>(params.get("day"));
  // (whether this person already had a note when this visit's notes first loaded: the story question never lands under
  // the first note they save; Nov 29 2026)
  const hadNoteAtOpen = useRef<boolean | null>(null);

  // The note being written
  const [text, setText] = useState("");
  const [day, setDay] = useState<string | null>(params.get("day"));
  // What it's about — chosen, or (null) the default: where you are once you're in Japan, else Japan overall
  const [place, setPlace] = useState<string | null>(null);
  // the day this person lands in Japan (Julie & Andy are home until Oct 14)
  const [landsOn, setLandsOn] = useState<string | null>(null);
  const [stillAway, setStillAway] = useState(false);
  const [shareWithTrip, setShareWithTrip] = useState(false);
  const [usedVoice, setUsedVoice] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  // the words being sent and the phone's id for them, until Wander has them (see readDraft)
  const pendingRef = useRef<{ text: string; cid: string } | null>(null);
  const daysReady = useRef<Promise<void> | null>(null);
  const noDayChosen = useRef(false);
  // (the latest days and time zone, for a save that waited for them)
  const daysRef = useRef<DayOption[]>([]);
  const zoneRef = useRef("Asia/Tokyo");
  const [result, setResult] = useState<Result | null>(null);
  // The story question put off for a day ("Not now") — it stayed above everything until answered (Oct 10 audit)
  const STORY_LATER = "wander:story-q-later";
  const [storyLater, setStoryLater] = useState(() => { try { return Number(localStorage.getItem(STORY_LATER) || 0) > Date.now(); } catch { return false; } });
  const [showSaved, setShowSaved] = useState(false);
  const [listening, setListening] = useState(false);
  // (the day and place it's about, said in one line until "change" is tapped — two labelled dropdowns above the box read
  // as a form; fresh notes audit, Oct 17)
  const [whenOpen, setWhenOpen] = useState(false);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  // (when Talk last stopped, for the notes-caret report; and whether the cursor has been put at a kept draft's end on
  // arriving to write)
  const talkStoppedAt = useRef<number | null>(null);
  const wasListening = useRef(false);
  const arrivalCaret = useRef(false);
  const recognitionRef = useRef<VoiceHandlers | null>(null);
  const [voiceQuiet, setVoiceQuiet] = useState(false);
  const voiceLiveRef = useRef(false);

  // The list
  // (opened from Home's search: the notes holding the same words, from everyone — "?q=", components/TripSearch)
  const [query, setQuery] = useState(() => new URLSearchParams(location.search).get("q") || "");
  const [busy, setBusy] = useState<string | null>(null);
  // (start: the words the change began from — the tidied ones when the note shows those; Oct 10 audit: "Change" opened
  // the untidied, lower-case words instead of the ones being read)
  // (day: a saved note moved to another day — fresh re-check, Oct 17: "Once saved, a note's day cannot be changed")
  const [editing, setEditing] = useState<{ id: string; text: string; start?: string; place?: string; day?: string } | null>(null);
  // "Add to it": more for a saved note, under it with the time (Ken, Oct 18, on the sake brewery note: "allowing me to add
  // details during the visit… a more creative way to think of the first note also hierarchically to add more")
  const [adding, setAdding] = useState<{ id: string; text: string } | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  // (Batch 226: a note's five buttons from one "⋯", and the older days folded to one row each; lib/notesFold. Behind
  // the start-simple switch.)
  const fold = START_SIMPLE ? useNotesFold(editing?.id ?? adding?.id ?? null) : null;
  const [showOriginal, setShowOriginal] = useState<Record<string, boolean>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [line, setLine] = useState<Record<string, string>>({});
  const [exportLine, setExportLine] = useState<string | null>(null);
  // (with notes kept from Scout: "Export mine" first asks whether to include them — Ken, Oct 13, a journal's source)
  const [exportChoice, setExportChoice] = useState(false);
  // whose notes, and in what order — Ken, Oct 2: "only me, all, only others; by entry date, by trip date"
  const [view, setView] = useState<NotesView>(() => (new URLSearchParams(location.search).get("q") ? { ...readView(), whose: "all" } : readView()));
  const changeView = (v: Partial<NotesView>) => setView((old) => { const next = { ...old, ...v }; keepView(next); return next; });
  // Ken's samples (S2c): held in memory by lib/samples, drawn after the real notes
  const [samples, setSamples] = useState<Sample[]>([]);
  useEffect(() => { if (!tripId) return; let live = true; loadSamples(tripId).then((s) => { if (live) setSamples(s); }); return () => { live = false; }; }, [tripId]);

  const load = useCallback(async (id: string) => {
    const list = await api.get<TripNote[]>(`/trip-notes/trip/${id}`);
    setNotes(list);
    if (hadNoteAtOpen.current === null) hadNoteAtOpen.current = list.some((n) => n.mine);
    keepCopy(id, list);
    setSavedAt(null);
    // A note that reached Wander while Wander was closed mid-save: it's kept — its words leave the box (tester t4)
    const d = readDraft(id);
    if (d.sending && list.some((n) => n.mine && n.clientId === d.sending)) { keepDraft(id, ""); setText(""); pendingRef.current = null; }
    // A note "waiting for signal" that Wander already has (it arrived; the reply didn't) leaves the waiting list — it
    // showed twice, once waiting and once kept (tester k1)
    // (…only with the same words: one changed while it waited still has its change to deliver — Ken, Oct 9)
    const keptText = new Map(list.filter((n) => n.mine).map((n) => [n.clientId, n.text]));
    await dropQueued(`/api/trip-notes/trip/${id}`, (b) => keptText.has(String(b.clientId))
      && (!b.changedAt || keptText.get(String(b.clientId)) === String(b.text).replace(/^\s+|\s+$/g, "")));
    const w = await waitingNotes(id);
    setWaiting(w);
    // ("Kept on this phone… you'll see it below as waiting" stayed after it was sent — tester t4)
    if (!w.length) setResult((r) => (r?.kind === "queued" ? null : r));
  }, []);

  // The trip, its days, my notes and my two settings
  useEffect(() => {
    let id = localStorage.getItem("wander:last-trip-id");
    // The trip's days for "About …" — alongside the notes, and from the phone's copy of the Guide with no signal (a
    // note written offline, or in the first seconds, was saved with no day — confirmation tester k2)
    const loadDays = (tid: string) => {
      daysReady.current = guideData(tid).then((g) => {
        setZone(g?.trip.timeZone || "Asia/Tokyo");
        setDays((g?.days || []).map((d: any) => ({ date: String(d.date).slice(0, 10), city: d.city?.name || null, guided: d.dayType === "guided" })).sort((a, b) => a.date.localeCompare(b.date)));
        // (your first landing in Japan, from her Guide's flights)
        const lands = (g?.items || []).filter((i) => isLanding(i) && i.date && i.forWhom && isFor(i, me)).map((i) => String(i.date).slice(0, 10)).sort()[0];
        setLandsOn(lands || null);
        // (and whether your plane is still to land — Japan's date is already your landing date while you wait at home)
        setStillAway(notLandedYet(g?.items || [], me, g?.trip.timeZone || "Asia/Tokyo"));
      }).catch(() => { /* no days: "No particular day" */ });
      return daysReady.current;
    };
    const run = async () => {
      try {
        let trip: Trip | null = id ? await api.get<Trip>(`/trips/${id}`).catch(() => null) : null;
        if (!trip) { trip = await api.get<Trip | null>("/trips/active"); id = trip?.id || null; }
        if (!trip || !id) throw new Error("no trip");
        // (kept here too: a session that began on Notes, offline later, found no trip and said it had no copy of the
        // notes it had — fresh notes re-check, Oct 17)
        try { localStorage.setItem("wander:last-trip-id", id); } catch { /* private */ }
        setTripId(id);
        setTripName(trip.name);
        // the notes and the days together (notes waited ~3 s on the days — tester t4)
        const days = loadDays(id);
        // (the settings come with the notes, so the story question is in the first drawing or not at all this visit —
        // Sweep C: arriving after the list, it pushed every note down 300 pt)
        const settingsP = api.get<NoteSettings>("/trip-notes/settings").catch(() => null);
        await load(id);
        const s = await Promise.race([settingsP, new Promise<null>((r) => setTimeout(() => r(null), 2000))]);
        if (s) setSettings(s);
        else settingsP.then((x) => { if (x) { settingsLate.current = true; setSettings(x); } });
        setState("ready");
        await days;
      } catch {
        // (no trip known on this phone: the trip of a notes copy it keeps)
        if (!id) { try { const k = Object.keys(localStorage).find((x) => x.startsWith("wander:notes-copy:")); id = k ? k.split(":")[2] || null : null; } catch { /* private */ } }
        const copy = id ? savedCopy(id) : null;
        if (id && copy) {
          setTripId(id); setNotes(copy.notes); setSavedAt(copy.savedAt); setState("ready");
          setWaiting(await waitingNotes(id));
          loadDays(id);
        } else setState("unreachable");
      }
    };
    run();
    window.addEventListener("online", run);
    return () => window.removeEventListener("online", run);
  }, [load]);

  // Notes waiting for signal keep trying while Notes is open, and the moment Wander is back in front (Ken, Oct 9: two
  // notes Wander already had still said "waiting for signal" on full LTE — the one retry after a slow reply was slow
  // too, and nothing tried again until the phone went offline and back)
  useEffect(() => {
    if (!tripId || !waiting.length) return;
    const tryNow = () => {
      if (navigator.onLine === false) return;
      replayQueue().catch(() => null).then(() => load(tripId)).catch(() => { /* next time */ });
    };
    // (never while nobody is looking at the page, lib/resting: touched again, it tries at once)
    const every = setInterval(() => { if (!resting()) tryNow(); }, 20_000);
    const onShow = () => { if (document.visibilityState === "visible") tryNow(); };
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("focus", onShow);
    const stopAwake = onAwake(tryNow);
    return () => { clearInterval(every); document.removeEventListener("visibilitychange", onShow); window.removeEventListener("focus", onShow); stopAwake(); };
  }, [tripId, waiting.length, load]);
  // …and the moment Wander has sent what was waiting (App's replay): the card said "waiting for signal" for 20 s after
  // the note had gone, under "You're back — caught up on 1 thing" (fresh notes audit, Oct 17)
  useEffect(() => {
    if (!tripId) return;
    const synced = () => { load(tripId).catch(() => { /* next time */ }); };
    window.addEventListener("wander:offline-synced", synced);
    return () => window.removeEventListener("wander:offline-synced", synced);
  }, [tripId, load]);

  // Words typed before the box was drawn — into the box that held the keyboard up from the tap (lib/keyboardHold) — come
  // into it, after anything already there (fresh re-check, Oct 17: on slow signal "Fast typer" was lost)
  useEffect(() => {
    if (state !== "ready") return;
    const t = setTimeout(() => {
      const w = takeHeldWords();
      if (w.trim()) setText((old) => (old.trim() ? `${old.replace(/\s+$/, "")} ${w}` : w));
    }, 0);
    return () => clearTimeout(t);
  }, [state]);
  // A draft typed or said before Wander closed comes back
  // (with the day it was about — not whatever day it is when Wander opens again)
  useEffect(() => {
    if (tripId && !text) {
      const d = readDraft(tripId);
      if (d.text) { setText(d.text); if (d.day) setDay(d.day); if (d.place) setPlace(d.place); if (d.spoken) setUsedVoice(true); if (d.sending) pendingRef.current = { text: d.text, cid: d.sending }; }
    }
  }, [tripId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (tripId) keepDraft(tripId, text, day, pendingRef.current?.text === text ? pendingRef.current.cid : undefined, usedVoice, place);
  }, [tripId, text, day, usedVoice, place]);

  daysRef.current = days;
  zoneRef.current = zone;
  // Today on the trip's clock is the day a new note is about, when it's a trip day
  const today = tripToday(zone);
  // (…but before 4 AM the night still belongs to the evening: the evening question opened at 11:56 PM, written at 12:01
  // AM, moved to tomorrow as he wrote about tonight's dinner (verify37); and after a note saved at 12:01 AM the next one
  // went under tomorrow (verify38). The one day a new note starts on, everywhere in Notes)
  const noteDayOf = (tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(Date.now() - 4 * 3600_000));
  const noteDay = noteDayOf(zone);
  // (read again when Wander comes back to the front and once a minute — left open overnight, nothing drew Notes again, so
  // the morning still had yesterday's date; verify33. It draws again only when that day changes, at 4 AM)
  const [, setDayNow] = useState(noteDay);
  useEffect(() => {
    const look = () => setDayNow(noteDayOf(zoneRef.current));
    const every = setInterval(look, 60_000);
    document.addEventListener("visibilitychange", look);
    window.addEventListener("focus", look);
    return () => { clearInterval(every); document.removeEventListener("visibilitychange", look); window.removeEventListener("focus", look); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // (the day Wander set by itself, as against one picked in the box, a day page's link, or a kept draft's)
  // (a link's day that is that day as Notes opens — Scout's evening question, today's day-page button — counts as
  // Wander's: opened at 9:30 PM and left empty, the morning's note went under yesterday as the evening's answer; verify36)
  const autoDay = useRef<string | null>(params.get("day") === noteDay ? noteDay : null);
  useEffect(() => {
    // (not over "No particular day", chosen in the box)
    if (!days.length || noDayChosen.current) return;
    // (a day Wander set moves on with the trip's clock: Notes left open at 10 PM and picked up at 8 AM filed the morning's
    // note under yesterday — verify33. Not while words are in the box: a note begun last night stays last night's)
    if (day && (day !== autoDay.current || day === noteDay || text.trim())) return;
    if (days.some((d) => d.date === noteDay)) { autoDay.current = noteDay; setDay(noteDay); }
    else if (day) { autoDay.current = null; setDay(null); }
    // (…and the address lets go of last night's day and the evening question)
    const rest = new URLSearchParams(location.search);
    if (day && (rest.has("day") || rest.has("from"))) {
      rest.delete("day"); rest.delete("from");
      navigate({ pathname: location.pathname, search: rest.toString() ? `?${rest}` : "" }, { replace: true });
    }
  }, [days, noteDay, day, text]); // eslint-disable-line react-hooks/exhaustive-deps

  // The box grows with the words and keeps the newest in view (as Scout's does)
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    el.style.height = "auto";
    const maxH = Math.max(160, window.innerHeight * 0.45);
    el.style.height = Math.min(el.scrollHeight, maxH) + "px";
    el.style.overflowY = el.scrollHeight > maxH ? "auto" : "hidden";
    if (el.selectionStart === el.value.length) el.scrollTop = el.scrollHeight;
  }, [text]);

  // The page stays with the box while you type (Ken's iPhone, Oct 13 10:56 PM: after typing in Scout, iOS left its screen
  // moved; in Notes the cursor wasn't drawn and the first letter threw the page to its foot, the box out of sight, until
  // Wander was swiped away — "it will just annoy any other user, and they will never ask"). When the page moves with no
  // finger on the screen and the box has gone out of sight, it's put straight back and the cursor drawn again — at most
  // six times per tap. iOS's own small moves to keep the cursor above the keyboard leave the box in sight, so they stand;
  // a scroll by hand is never undone. Phones only. What the phone saw goes to the server's log, numbers only.
  useEffect(() => {
    if (window.matchMedia?.("(min-width: 640px)").matches) return;
    let heldAt: number | null = null, holds = 0, sent = 0, fingerAt = 0, putBackAt = 0, byHandOut = false;
    let settle: ReturnType<typeof setTimeout> | undefined;
    const tell = (when: "focus" | "settled" | "held", jump = 0) => {
      const el = boxRef.current, vv = window.visualViewport;
      // (up to 16 a tap — at six, Oct 26's reports stopped before the throw that stuck)
      if (!el || sent >= 16) return;
      sent++;
      const r = el.getBoundingClientRect();
      // (and whether the box holds the focus, where its cursor is as two numbers, whether the page has the focus, and how
      // long since Wander came to the front and since Talk stopped: Ken's box with no cursor, Dec 19 2026. Never words)
      const talked = talkStoppedAt.current;
      phoneReport("notes-caret", { when, sy: Math.round(window.scrollY), vvTop: Math.round(vv?.offsetTop ?? -1), vvH: Math.round(vv?.height ?? -1),
        inner: window.innerHeight, boxTop: Math.round(r.top), boxBottom: Math.round(r.bottom), jump: Math.round(jump), holds,
        active: document.activeElement === el, selStart: el.selectionStart ?? -1, selEnd: el.selectionEnd ?? -1, docFocus: document.hasFocus(),
        sinceShown: Math.max(0, Date.now() - pageShownAt), ...(talked !== null ? { sinceTalk: Math.max(0, Date.now() - talked) } : {}) });
    };
    const onFocus = (e: FocusEvent) => {
      if (e.target !== boxRef.current) return;
      heldAt = window.scrollY; holds = 0; sent = 0; byHandOut = false;
      tell("focus");
      clearTimeout(settle);
      settle = setTimeout(() => tell("settled"), 900);
    };
    const onBlur = (e: FocusEvent) => { if (e.target === boxRef.current) heldAt = null; };
    // (also when the box already had the focus — opened from the evening question it's focused as it's drawn, before this
    // listens, and the tap that brings the keyboard up isn't a new focus: nothing held the page, and Ken's first letter
    // threw it to its foot again, the cursor gone; Oct 17, 9:15 PM. And at a key pressed in the box with nothing held.)
    const arm = (why: "focus" | "settled" | "held" = "focus") => {
      if (heldAt !== null || document.activeElement !== boxRef.current) return;
      heldAt = window.scrollY; holds = 0; sent = 0; byHandOut = false;
      tell(why);
    };
    // (new words in the box — a key, or a burst of the keyboard's dictation — are a new chance for iOS to throw the page:
    // the six put-backs start again. Ken's iPhone, Oct 26 9:11 PM: dictating, iOS threw the page to its foot four times
    // in three seconds, each put back — then the six were spent and the next throw left him at the bottom, his words out
    // of sight. His own scrolling is told apart by his finger, not by this count.)
    const onKey = (e: Event) => {
      if (e.target !== boxRef.current) return;
      if (heldAt === null) arm(); else holds = 0;
    };
    arm();
    // (the box drawn a moment after this starts — it waits for the notes — and focused as it's drawn)
    const late = setTimeout(arm, 1500);
    // (a finger on the screen, or its fling still running, or a wheel: the person is scrolling. A touch on the box itself
    // isn't — the tap that starts typing counted for 1.5 s, and Ken's throw came at the first letter: verify42)
    const onTouch = (e: Event) => { if (!(e.target instanceof Node && boxRef.current?.contains(e.target))) fingerAt = Date.now(); };
    const onScroll = () => {
      const el = boxRef.current;
      // (the six start again after 0.4 s with no throw: a tug-of-war with iOS is a throw every frame or two; a throw now and
      // then while the keyboard rises or words arrive is not — Oct 26's four came within three seconds of the tap)
      if (holds && Date.now() - putBackAt > 400) holds = 0;
      if (heldAt === null || !el || document.activeElement !== el || holds >= 6) return;
      // (the scroll of our own putting back)
      if (Date.now() - putBackAt < 150) return;
      const r = el.getBoundingClientRect();
      // (the part of the page the person can see: iOS can move it — the visual viewport's own top and height; verify42)
      const vv = window.visualViewport;
      const seenTop = vv?.offsetTop ?? 0, seenBottom = seenTop + (vv?.height ?? window.innerHeight);
      const inSight = r.bottom > seenTop && r.top < seenBottom;
      if (Date.now() - fingerAt < 1500) { heldAt = window.scrollY; byHandOut = !inSight; return; }
      // (the box taken out of sight by hand stays the person's choice until it's back in sight — a glide's tail or a
      // smooth scroll was stalled: verify42)
      if (inSight) { heldAt = window.scrollY; byHandOut = false; return; }
      if (byHandOut) { heldAt = window.scrollY; return; }
      const jump = window.scrollY - heldAt;
      holds++;
      putBackAt = Date.now();
      window.scrollTo(0, heldAt);
      requestAnimationFrame(() => { const at = el.selectionEnd ?? el.value.length; try { el.setSelectionRange(at, at); } catch { /* ignore */ } });
      tell("held", jump);
    };
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", onBlur);
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("beforeinput", onKey, true);
    document.addEventListener("input", onKey, true);
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    window.addEventListener("touchend", onTouch, { passive: true });
    window.addEventListener("wheel", onTouch, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(settle);
      clearTimeout(late);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", onBlur);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("beforeinput", onKey, true);
      document.removeEventListener("input", onKey, true);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("touchmove", onTouch);
      window.removeEventListener("touchend", onTouch);
      window.removeEventListener("wheel", onTouch);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Wander's microphone: tap to start, tap to stop; the words go into the box after anything typed
  // (the app's one microphone, lib/voice.ts — shared with Scout, started on the tap itself)
  const toggleVoice = useCallback(() => {
    if (listening) { stopVoice(recognitionRef.current ?? undefined); setListening(false); return; }
    // (and words typed while it listens stay — voiceInto)
    const into = voiceInto(boxRef.current);
    voiceLiveRef.current = true;
    setVoiceQuiet(false);
    const handlers: VoiceHandlers = {
      onText: (said) => {
        if (!voiceLiveRef.current) return;
        setVoiceQuiet(false);
        setText(into.text(said));
        setUsedVoice(true);
      },
      onEnd: () => { into.done(); setListening(false); setVoiceQuiet(false); voiceLiveRef.current = false; if (recognitionRef.current === handlers) recognitionRef.current = null; },
      onQuiet: () => { if (voiceLiveRef.current) setVoiceQuiet(true); },
    };
    recognitionRef.current = handlers;
    if (startVoice(handlers)) { setListening(true); setResult(null); }
    else { recognitionRef.current = null; voiceLiveRef.current = false; }
  }, [listening]);
  useEffect(() => {
    if (wasListening.current && !listening) talkStoppedAt.current = Date.now();
    wasListening.current = listening;
  }, [listening]);
  // Leaving Notes hands the microphone back (it kept listening for a screen no longer there)
  useEffect(() => () => { if (recognitionRef.current) stopVoice(recognitionRef.current); }, []);
  const hasVoice = voiceSupported();

  const cityOf = (d: string | null) => (d ? days.find((x) => x.date === d)?.city || null : null);

  // The places a note can be about, in trip order: the trip as a whole, each town by its first day, and the
  // Backroads week by its first day (Ken, Oct 2: Backroads as a choice of its own)
  const places = useMemo<PlaceOption[]>(() => {
    const spans = new Map<string, { first: string; last: string }>();
    const note = (name: string, date: string) => { const s = spans.get(name); spans.set(name, s ? { first: s.first, last: date } : { first: date, last: date }); };
    for (const d of days) { if (d.city) note(d.city, d.date); if (d.guided) note(BACKROADS, d.date); }
    const list = Array.from(spans.entries()).map(([name, s]) => ({ name, ...s })).sort((a, b) => a.first.localeCompare(b.first) || (a.name === BACKROADS ? -1 : 1));
    return [{ name: overallWords(), first: null, last: null }, ...list];
  }, [days]);
  // Where you are: once you've landed and it's a trip day, today's town; before that, after it, or at home, Japan overall
  // (not before your plane lands — verify 6: "Tokyo — where you are" at 8 AM in California, the morning Julie flies)
  // (on the note day too: at 1 AM on Oct 14 Julie, landing that afternoon, counted as landed and read "Tokyo" — verify39)
  const inJapan = !!landsOn && noteDay >= landsOn && !stillAway && days.some((d) => d.date === noteDay);
  // (a plan trip has no flights to land on: a note opened from a day keeps that day's city after the save, for as long as
  // the note's day is still that day; it read "The whole trip" once saved; Nov 29 2026)
  const keepsDayCity = isPlanTrip() && !!openedForDay.current && openedForDay.current === noteDay;
  const herePlace = (inJapan && cityOf(noteDay)) || (keepsDayCity && cityOf(noteDay)) || overallWords();
  // (a note started from a day — Scout's evening question — is about that day's town)
  // (…and a day chosen in the box, other than today, likewise — the place follows the day unless one's chosen)
  // (the link's day only while it's still the chosen one: after a day page's note was saved, the next note — back on
  // today — kept that day's town, "Oct 13 · Karatsu"; verify32)
  // (the note day, not the calendar's: after midnight the box is still on the evening's day, and Julie at home read
  // "About: Tokyo" for it — verify38)
  const dayPlace = day && day !== noteDay ? cityOf(day) : params.get("day") && day === params.get("day") ? cityOf(day) : null;
  const aboutPlace = place || dayPlace || herePlace;

  async function save() {
    // (a ref, not just state: a fast double tap read "not saving" twice and kept the same note twice — tester t4)
    if (!tripId || !text.trim() || saving || savingRef.current) return;
    savingRef.current = true;
    // Saving while the microphone listens: it stops, and late words don't come back into the box
    if (recognitionRef.current) { voiceLiveRef.current = false; stopVoice(recognitionRef.current); setListening(false); }
    // A note about today unless another day (or no day) was chosen — the days a moment late, or from the phone's copy
    // with no signal, are waited for briefly rather than the note going without its day (k2)
    let aboutDay = day;
    if (!aboutDay && !noDayChosen.current) {
      if (!daysRef.current.length && daysReady.current) await Promise.race([daysReady.current, new Promise((r) => setTimeout(r, 3000))]);
      const t = noteDayOf(zoneRef.current);
      if (daysRef.current.some((d) => d.date === t)) { aboutDay = t; setDay(t); }
    }
    // What it's about, as chosen (or where you are); the day is the trip day it's written
    const aboutCity = aboutPlace;
    // The same words sent again keep their id, so Wander keeps them once; noted with the draft before they go
    const cid = pendingRef.current?.text === text ? pendingRef.current.cid : newClientId();
    pendingRef.current = { text, cid };
    keepDraft(tripId, text, aboutDay, cid, usedVoice, place);
    const body: SaveBody = {
      // (spoken first: "Tidy my dictation" tidies spoken notes, the evening question's included)
      clientId: cid, text, source: usedVoice ? "voice" : fromEvening ? "evening" : "typed",
      visibility: shareWithTrip ? "trip" : "private", dayDate: aboutDay, city: aboutCity, writtenAt: new Date().toISOString(),
    };
    setSaving(true);
    setResult(null);
    try {
      const r = await saveNote(tripId, body);
      if ("queued" in r) {
        setResult({ kind: "queued", words: wordCount(text) });
        setWaiting(await waitingNotes(tripId));
      } else {
        setResult({ kind: "saved", note: r.note, sentWords: wordCount(text) });
        setNotes((n) => [r.note, ...n.filter((x) => x.id !== r.note.id)]);
        keepCopy(tripId, [r.note, ...notes.filter((x) => x.id !== r.note.id)]);
      }
      pendingRef.current = null;
      setText("");
      keepDraft(tripId, "");
      setUsedVoice(false);
      setShowSaved(false);
      // Each new note starts as "Just me" — the switch stayed on "Share with the trip" after a shared note, and the
      // next note, meant to be private, went to everyone (privacy tester, Oct 1 2026)
      setShareWithTrip(false);
      // …and about today: a kept draft about yesterday, saved this morning, left the next notes filed under yesterday
      // (tester k1)
      const t = noteDayOf(zoneRef.current);
      const next = daysRef.current.some((d) => d.date === t) ? t : null;
      autoDay.current = next;
      setDay(next);
      noDayChosen.current = false;
      // (the next note starts at where you are again)
      setPlace(null);
      // …and the address forgets the day page's day and the evening question: a reload, or Back then Forward, brought
      // the box back to "Fri, Oct 9 · Karatsu", and the next note was marked as the evening question's (verify33)
      const rest = new URLSearchParams(location.search);
      if (rest.has("day") || rest.has("from")) {
        rest.delete("day"); rest.delete("from");
        navigate({ pathname: location.pathname, search: rest.toString() ? `?${rest}` : "" }, { replace: true });
      }
      // Kept on the phone though there's signal (a slow reply): try again shortly, and the waiting list catches up
      if ("queued" in r && navigator.onLine !== false) setTimeout(() => { replayQueue().then(() => load(tripId)).catch(() => { /* next time */ }); }, 3000);
    } catch (err) {
      const offline = navigator.onLine === false;
      setResult({ kind: "error", message: offline ? "No signal, and this phone couldn't hold the note — your words are still in the box. Try again in a moment." : (err as Error)?.message && !/fetch|network/i.test((err as Error).message) ? `That didn't save — ${(err as Error).message} Your words are still in the box.` : "That didn't save — your words are still in the box. Try again?" });
    } finally {
      setSaving(false);
      savingRef.current = false;
    }
  }

  async function answerStoryUse(yes: boolean) {
    try {
      // (no signal: the answer waits on the phone and no settings come back; the choice shows meanwhile)
      const r = await api.patch<Partial<NoteSettings>>("/trip-notes/settings", { storyUse: yes });
      setSettings((s) => (typeof r?.tidy === "boolean" ? (r as NoteSettings) : s ? { ...s, storyUse: yes } : s));
      // (the card went away with no word that the answer was kept — tester t2)
      setStoryAnswer(yes ? "Got it — trip stories may use what your notes say about places. You can change this in Settings."
        : "Got it — your notes stay out of others' trip stories. You can change this in Settings.");
    } catch { /* asked again next time */ }
  }

  async function changeNote(n: TripNote, change: { text?: string; visibility?: "private" | "trip"; city?: string; dayDate?: string | null }) {
    setBusy(n.id);
    try {
      const r = await api.patch<{ note?: TripNote }>(`/trip-notes/${n.id}`, change);
      // (no signal: the change waits on the phone and is sent when signal is back, so no note comes back. The note here
      // shows the change meanwhile and its line says it waits. That missing note used to go into the list as an empty
      // entry, and every screen that reads the phone's notes broke; Batch 263's fresh reader, Dec 31 2026)
      const waits = !r?.note;
      const changed: TripNote = r?.note ?? {
        ...n,
        ...(change.text !== undefined ? { text: change.text, tidied: null, wordCount: wordCount(change.text) } : {}),
        ...(change.visibility ? { visibility: change.visibility } : {}),
        ...(change.city !== undefined ? { city: change.city } : {}),
        ...(change.dayDate !== undefined ? { dayDate: change.dayDate } : {}),
      };
      setNotes((all) => { const next = all.map((x) => (x.id === n.id ? changed : x)); if (tripId) keepCopy(tripId, next); return next; });
      setEditing(null);
      setAdding(null);
      setLine((l) => ({ ...l, [n.id]: waits ? "No signal. This change is sent once there's signal." : change.visibility === "trip" ? "Shared with everyone on the trip" : change.visibility === "private" ? "Just you again"
        : change.dayDate !== undefined && !change.text ? (change.dayDate ? `Now for ${dayWords(change.dayDate)}` : "Now for no particular day") : change.city && !change.text ? `Now about ${change.city}` : "" }));
    } catch {
      setLine((l) => ({ ...l, [n.id]: navigator.onLine === false ? "No signal — that change waits until there's a bar or two." : "That didn't change. Try again?" }));
    } finally {
      setBusy(null);
    }
  }

  // An addition goes under the note's words, with when it was added: "2:40 PM — …" (and its day, when that's another day
  // than the note was written)
  function addTo(n: TripNote, more: string) {
    const now = new Date();
    const sameDay = new Date(n.createdAt).toDateString() === now.toDateString();
    const at = now.toLocaleString("en-US", { ...(sameDay ? {} : { weekday: "short", month: "short", day: "numeric" }), hour: "numeric", minute: "2-digit" });
    return changeNote(n, { text: `${(n.tidied || n.text).replace(/\s+$/, "")}\n\n${at} — ${more.trim()}` });
  }

  async function removeNote(n: TripNote) {
    setBusy(n.id);
    try {
      await api.delete(`/trip-notes/${n.id}`);
      setNotes((all) => { const next = all.filter((x) => x.id !== n.id); if (tripId) keepCopy(tripId, next); return next; });
      setConfirmRemove(null);
    } catch {
      setLine((l) => ({ ...l, [n.id]: navigator.onLine === false ? "No signal — the note stays until there's a bar or two." : "That didn't go. Try again?" }));
    } finally {
      setBusy(null);
    }
  }

  async function copyOut(n: TripNote) {
    const when = n.dayDate ? `${dayWords(n.dayDate)}${n.city ? `, ${n.city}` : ""}` : "";
    const r = await sendCopy(`${n.tidied || n.text}\n\n— ${n.authorName}${when ? `, ${when}` : ""}`, "A note from the trip");
    if (r === "copied") setLine((l) => ({ ...l, [n.id]: "The words are copied. Paste them into a message." }));
    if (r === "failed") setLine((l) => ({ ...l, [n.id]: "This phone wouldn't share or copy it. Press and hold the words to copy them instead." }));
  }

  async function exportAll(withScout = true) {
    if (!tripId) return;
    setExportLine(null);
    setExportChoice(false);
    try {
      const all = await exportText(tripId, withScout);
      const file = new File([all], `${tripName || "Trip"} notes — ${me}.txt`, { type: "text/plain" });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: `${tripName} — trip notes` }); return; }
      const url = URL.createObjectURL(file);
      const a = document.createElement("a");
      a.href = url; a.download = file.name; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      setExportLine("Saved as a text file — every word of your notes.");
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
      setExportLine(navigator.onLine === false ? "Exporting needs signal — your notes are safe; try when there's a bar or two." : "That didn't export. Try again?");
    }
  }

  const shown = useMemo(() => {
    const q = query.trim();
    // (Mine and Others' are people's own words; Scout is what Scout kept at someone's asking)
    const fromScout = (n: TripNote) => n.source === "scout-answer";
    const whose = notes.filter((n) => view.whose === "all" || (view.whose === "scout" ? fromScout(n) : !fromScout(n) && (view.whose === "mine" ? n.mine : !n.mine)));
    // (and who wrote it — "Julie" found none of Julie's notes; fresh re-check, Oct 17)
    // (each word, accents aside, as Home's search reads them: "hoan kiem" finds "Hoàn Kiếm"; Batch 184)
    return q ? whose.filter((n) => scoreOf(q, [n.text, n.original, n.tidied || "", n.mine ? "" : n.authorName || ""].map((text) => ({ text, weight: 1 }))) > 0) : whose;
  }, [notes, query, view.whose]);
  // Newest first: one list, the newest note on top. Trip order: Japan overall first, then each place in the order the
  // trip reaches it, and within a place the notes in the order they were written — the trip read as it happened.
  const groups = useMemo<{ place: string | null; list: TripNote[] }[]>(() => {
    if (view.order === "newest") return [{ place: null, list: START_SIMPLE ? newestByDay(shown, phoneDay) : [...shown].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) }];
    const by = new Map<string, TripNote[]>();
    for (const n of shown) { const k = placeOf(n); by.set(k, [...(by.get(k) || []), n]); }
    const rank = (name: string) => { const i = places.findIndex((p) => p.name === name); return i < 0 ? places.length : i; };
    return Array.from(by.entries())
      .sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0]))
      .map(([place, list]) => ({ place, list: list.sort((a, b) => (a.dayDate || "").localeCompare(b.dayDate || "") || a.createdAt.localeCompare(b.createdAt)) }));
  }, [shown, view.order, places]);
  const spanOf = (name: string) => {
    const p = places.find((x) => x.name === name);
    if (!p?.first || !p.last) return "";
    const short = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    return p.first === p.last ? short(p.first) : `${short(p.first)}–${p.first.slice(5, 7) === p.last.slice(5, 7) ? Number(p.last.slice(8)) : short(p.last)}`;
  };
  const othersCount = notes.filter((n) => !n.mine).length;

  const myCount = notes.filter((n) => n.mine).length;
  // (Batch 226: the two sentences under the heading until a first note; the days drawn open: the two newest with notes,
  // the day this page was opened for, the day a note was just saved to, any day tapped open; a search opens all)
  const intro = START_SIMPLE ? introShows(myCount, !!usedNow().notes) : true;
  const openSet = START_SIMPLE ? openDays(shown.map((n) => dayOfNote(n, phoneDay)), [params.get("day"), result?.kind === "saved" ? result.note.dayDate : null, ...(fold?.opened || [])], !!query.trim(), today) : null;
  const myScoutCount = notes.filter((n) => n.mine && n.source === "scout-answer").length;
  const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  // (a note filed on a trip day that wasn't the phone's own date when it was written — at home, before the trip — says
  // when it was written by the phone's clock, with its date; Sweep A: "Sun, Oct 11 · 8:18 AM" paired Japan's date with
  // California's clock, a moment that never happened for her)
  const whenOf = (n: { createdAt: string; dayDate?: string | null }) => {
    const d = new Date(n.createdAt);
    const phoneDay = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return n.dayDate && n.dayDate !== phoneDay
      ? `written ${d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}, ${timeOf(n.createdAt)}`
      : timeOf(n.createdAt);
  };

  return (
    <div className="min-h-[100dvh] bg-[#faf8f5] pb-28">
      {/* (solid — words scrolling under it showed through; Oct 10 audit) */}
      {/* (opened from a day: a Back to it, as People has; Nov 29 2026) */}
      <header className={`sticky top-0 z-10 bg-[#faf8f5] border-b border-[#e0d8cc] top-bar pb-2 ${openedForDay.current ? "px-2 flex items-center" : "px-4"}`}>
        {openedForDay.current && (
          <button onClick={() => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate("/"))} aria-label="Back" className="min-h-[44px] min-w-[44px] px-2 text-[#514636] text-sm">‹ Back</button>
        )}
        <h1 className={`text-center text-base font-medium text-[#3a3128] min-h-[44px] flex items-center justify-center ${openedForDay.current ? "flex-1 pr-11" : ""}`}>Trip notes</h1>
      </header>

      <main className="px-4 pt-4 max-w-xl mx-auto">
        {state === "loading" && <p className="text-sm text-[#6b5d4a] text-center mt-10">Finding your notes…</p>}
        {state === "unreachable" && (
          <div className="text-center mt-10">
            <p className="text-sm text-[#6b5d4a]">Wander can't reach the trip right now, and this phone hasn't saved your notes yet.</p>
            <button onClick={() => window.location.reload()} className="mt-3 min-h-[44px] px-5 rounded-xl bg-[#514636] text-white text-sm">Try again</button>
          </div>
        )}
        {state === "ready" && (
          <>
            {savedAt && (
              <p className="mb-3 text-sm text-[#6b5d4a] bg-white/70 border border-[#e0d8cc] rounded-lg px-3 py-2" role="status">
                No signal — showing the notes this phone saved. New notes are kept here and sent when there's signal.
              </p>
            )}

            {/* What the notes are for, first (Ken, Dec 3 2026: "I don't want a lot of new words on the notes page, but the
                promise of the notes page should be more obvious at the top… it needs to be supported and true"). Batch 259
                keeps it: the summary itself, one row above the notes, in place of the promise that one could be written
                elsewhere after the trip. */}
            <SummaryWayIn tripId={tripId} where="notes" />

            {/* ── Write ── */}
            <section className="bg-white rounded-xl border border-[#e0d8cc] p-3">
              {fromEvening
                ? <p className="text-[15px] text-[#3a3128]"><span className="text-[#6b5d4a]">Scout asks · </span>Anything worth remembering from today?</p>
                : START_SIMPLE
                ? (intro ? <p className="text-[13px] text-[#6b5d4a]">Every word you write or say is kept exactly as you put it. Only you see a note unless you share it.</p> : null)
                : <p className="text-[13px] text-[#6b5d4a]">Every word you write or say is kept exactly as you put it. Only you see a note unless you share it.</p>}

              {/* What it's about: where you are (once you're in Japan), the Backroads week, another place, or the trip as a
                  whole — the phone's own list, one tap (Ken, Oct 2) */}
              {/* Which day it's about: today, or any trip day — a note written later about an earlier day (Ken, Oct 13: a
                  day's "+ Add a note for this day", "a date picker on the notes page", or Scout). The place follows the day. */}
              {!whenOpen && (
                <p className="mt-1 text-[13px] text-[#6b5d4a] flex flex-wrap items-center gap-x-1.5">
                  <span>{day ? `For ${dayWords(day)}${day === today ? ", today" : ""}` : "For no particular day"} · {aboutPlace}</span>
                  <button type="button" onClick={() => setWhenOpen(true)} aria-label="Change the day or place this note is about"
                    className="min-h-[44px] text-[#514636] underline underline-offset-2">change</button>
                </p>
              )}
              {whenOpen && days.length > 0 && (
                <label className="flex items-center gap-2 mt-2 text-[13px] text-[#514636]">
                  <span className="text-[#6b5d4a]">Day</span>
                  <select value={day ?? ""} onChange={(e) => { setDay(e.target.value || null); noDayChosen.current = !e.target.value; setPlace(null); }} aria-label="Which day this note is about"
                    className="min-h-[44px] text-[16px] bg-[#f0ebe3] rounded-lg px-2 text-[#3a3128]">
                    <option value="">No particular day</option>
                    {days.map((d) => <option key={d.date} value={d.date}>{dayWords(d.date)}{d.city ? ` · ${d.city}` : ""}{d.date === today ? " — today" : ""}</option>)}
                  </select>
                </label>
              )}
              {whenOpen && (
                <label className="flex items-center gap-2 mt-1 text-[13px] text-[#514636]">
                  <span className="text-[#6b5d4a]">Place</span>
                  <select value={aboutPlace} onChange={(e) => setPlace(e.target.value)} aria-label="Which place this note is about"
                    className="min-h-[44px] text-[16px] bg-[#f0ebe3] rounded-lg px-2 text-[#3a3128]">
                    {places.map((p) => <option key={p.name} value={p.name}>{p.name}{p.name === herePlace && inJapan ? " — where you are" : ""}</option>)}
                    {!places.some((p) => p.name === aboutPlace) && <option value={aboutPlace}>{aboutPlace}</option>}
                  </select>
                </label>
              )}

              {/* (typing while it listens stops the listening: the two ran together mid-word — "We fo Dinner at seven…und
                  a tiny…"; fresh notes audit, Oct 17) */}
              <textarea ref={boxRef} value={text} onChange={(e) => {
                  if (listening && voiceLiveRef.current) { stopVoice(recognitionRef.current ?? undefined); voiceLiveRef.current = false; setListening(false); }
                  setText(e.target.value); if (result?.kind !== "error") setResult(null);
                }}
                rows={4} placeholder={listening ? "Listening — tap Stop when you're done" : "What's worth remembering?"}
                aria-label="Your note"
                // (answering Scout's evening question: ready to write — tester t4)
                autoFocus={fromEvening || !!params.get("day")}
                // (…and a kept draft's cursor at its end, once, on that arrival: it waited at the draft's start, where a
                // person adding to it doesn't write; Dec 19 2026)
                onFocus={(e) => {
                  if (arrivalCaret.current || !(fromEvening || params.get("day"))) return;
                  arrivalCaret.current = true;
                  const end = e.currentTarget.value.length;
                  try { e.currentTarget.setSelectionRange(end, end); } catch { /* ignore */ }
                }}
                className="mt-1 w-full min-h-[120px] bg-[#f0ebe3] rounded-xl px-3.5 py-2.5 text-[16px] leading-relaxed text-[#3a3128] placeholder:text-[#6b5d4a] outline-none focus:ring-2 focus:ring-[#514636]/20 resize-none" />
              {text.trim() && <p className="text-xs text-[#6b5d4a] mt-1">{wordCount(text)} word{wordCount(text) === 1 ? "" : "s"} · kept on this phone until you save</p>}
              {listening && voiceQuiet && <p role="status" className="text-[13px] text-[#6b5d4a] mt-1">I'm not hearing any words yet. Tap Stop, then try again — or type.</p>}

              <div className="flex flex-wrap items-center gap-2 mt-2">
                {hasVoice && (
                  <button onClick={toggleVoice} type="button" aria-label={listening ? "Stop listening" : "Talk instead of typing"}
                    className={`min-h-[44px] min-w-[44px] px-3 rounded-xl flex items-center gap-1.5 text-sm ${listening ? "bg-red-500 text-white animate-pulse" : "bg-[#f0ebe3] text-[#514636]"}`}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" y1="19" x2="12" y2="23" />
                    </svg>
                    {listening ? "Stop" : "Talk"}
                  </button>
                )}
                <div role="radiogroup" aria-label="Who sees this note" className="flex rounded-xl bg-[#f0ebe3] p-0.5 text-sm">
                  <button role="radio" aria-checked={!shareWithTrip} onClick={() => setShareWithTrip(false)} className={`min-h-[44px] px-3 rounded-lg ${!shareWithTrip ? "bg-white text-[#3a3128] shadow-sm" : "text-[#6b5d4a]"}`}>Just me</button>
                  <button role="radio" aria-checked={shareWithTrip} onClick={() => setShareWithTrip(true)} className={`min-h-[44px] px-3 rounded-lg ${shareWithTrip ? "bg-white text-[#3a3128] shadow-sm" : "text-[#6b5d4a]"}`}>Share with the trip</button>
                </div>
                <button onClick={save} disabled={!text.trim() || saving} className="ml-auto min-h-[44px] px-5 rounded-xl bg-[#514636] text-white text-sm disabled:opacity-40">
                  {saving ? "Saving…" : "Save note"}
                </button>
              </div>

              {/* The read-back: what was kept, counted */}
              {result?.kind === "saved" && (
                <div className="mt-3 rounded-lg bg-[#f3f7ef] border border-[#cfe0c2] px-3 py-2" role="status">
                  <p className="text-sm text-[#3f5a2a]">
                    {/* ("spoken" said here too — on the note's own line below it went unseen; Ken, Oct 2) */}
                    {/* (the day it's filed under, when it isn't today — fresh re-check, Oct 17) */}
                    Saved{result.note.dayDate && result.note.dayDate !== today ? ` for ${dayWords(result.note.dayDate)}` : ""} — {result.note.wordCount} word{result.note.wordCount === 1 ? "" : "s"}, every one kept{result.note.visibility === "trip" ? ", shared with the trip" : ", just for you"}.
                    {result.note.wordCount !== result.sentWords && ` (This phone counted ${result.sentWords} — tap below and check the words.)`}
                  </p>
                  {/* (behind the start-simple switch, the words themselves, in sight where the person is: Batch 230, the
                      second judge found them behind "Show the saved words") */}
                  {START_SIMPLE ? null : <button onClick={() => setShowSaved((s) => !s)} className="min-h-[44px] text-sm text-[#514636] underline underline-offset-2">{showSaved ? "Hide the saved words" : "Show the saved words"}</button>}
                  {(START_SIMPLE || showSaved) && <p className="text-sm text-[#3a3128] whitespace-pre-wrap [overflow-wrap:anywhere] pb-1">{result.note.text}</p>}
                </div>
              )}
              {result?.kind === "queued" && (
                <p className="mt-3 rounded-lg bg-[#fff8ec] border border-[#e8c98f] px-3 py-2 text-sm text-[#8a5a1a]" role="status">
                  Kept on this phone — {result.words} word{result.words === 1 ? "" : "s"}. It goes to Wander when there's signal; you'll see it below as waiting until then.
                </p>
              )}
              {result?.kind === "error" && <p className="mt-3 text-sm text-[#8a3a1a]" role="alert">{result.message}</p>}
            </section>

            {/* The photos of the day the note is about, under the words (Ken, Dec 17 2026: "Adding a picture on TODAY and add
                notes should be integrated"): the same strip the day's own page has, so a note and its pictures are added
                in one visit. Kept as they're added; a day still ahead, or no day, has none. */}
            {tripId && day && days.length > 0 && day >= days[0].date && day <= days[days.length - 1].date && (
              <DayPhotos key={day} tripId={tripId} date={day} canAdd={day <= today} trip={{ first: days[0].date, last: days[days.length - 1].date }} showSamples={false}
                heading={day === today ? "Photos from today" : `Photos from ${dayWords(day)}`} />
            )}

            {/* Asked once, after a first note: may others' trip stories use what this person says about places? */}
            {settings && settings.storyUse === null && myCount > 0 && hadNoteAtOpen.current === true && !storyLater && !settingsLate.current && (
              // (its own card with a heading, apart from the Saved line — under it, the question read as more of the
              // same and Ken answered it only after he went looking; Oct 2)
              <section className="mt-4 rounded-xl border-2 border-[#e8c98f] bg-[#fff8ec] p-3" aria-labelledby="story-q">
                <h2 id="story-q" className="text-sm font-semibold text-[#3a3128]">One question, asked once</h2>
                <p className="text-sm text-[#3a3128] mt-1">If someone on the trip later asks Scout to write the story of the trip, may it use what your notes say about places — the food, the sights, how a place felt — even from notes you keep to yourself?</p>
                <p className="text-sm text-[#6b5d4a] mt-1">Never anything personal about you or anyone else.</p>
                <div className="flex flex-wrap gap-2 mt-2">
                  {/* (two equal choices — neither is the "right" answer; tester t1) */}
                  <button onClick={() => answerStoryUse(true)} className="min-h-[44px] px-4 rounded-xl bg-[#f0ebe3] text-[#514636] text-sm">Yes, what I say about places</button>
                  <button onClick={() => answerStoryUse(false)} className="min-h-[44px] px-4 rounded-xl bg-[#f0ebe3] text-[#514636] text-sm">No, keep my notes to me</button>
                  <button onClick={() => { try { localStorage.setItem(STORY_LATER, String(Date.now() + 24 * 3600_000)); } catch { /* this visit only */ } setStoryLater(true); }}
                    className="min-h-[44px] px-3 text-sm text-[#6b5d4a] underline underline-offset-2">Not now</button>
                </div>
                <p className="text-xs text-[#6b5d4a] mt-1.5">You can change this any time in Settings.</p>
              </section>
            )}
            {storyAnswer && <p className="mt-3 text-sm text-[#3f5a2a]" role="status">{storyAnswer}</p>}

            {/* ── Papers: receipts, tickets, bills, kept by day (Ken, Oct 12) ── */}
            {tripId && <PapersKeep tripId={tripId} />}

            {/* ── Waiting for signal ── */}
            {waiting.length > 0 && (
              <section className="mt-5">
                <h2 className="text-xs uppercase tracking-wide text-[#8a5a1a] mb-2">On this phone, waiting for signal</h2>
                <ul className="space-y-2">
                  {waiting.map((w) => (
                    <li key={w.clientId} className="rounded-xl border border-dashed border-[#e8c98f] bg-[#fffdf8] p-3">
                      <p className="text-xs text-[#8a5a1a]">{w.dayDate ? `${dayWords(w.dayDate)} · ` : ""}{wordCount(w.text)} words · {w.visibility === "trip" ? "to be shared with the trip · " : ""}sends when there's signal</p>
                      {changing?.cid === w.clientId ? (
                        <>
                          <textarea value={changing.text} onChange={(e) => setChanging({ cid: w.clientId, text: e.target.value })} rows={Math.min(12, Math.max(4, changing.text.split("\n").length + 2))}
                            aria-label="Change this note" autoFocus
                            className="w-full mt-1.5 p-2 rounded-lg border border-[#e0d8cc] bg-white text-[16px] leading-relaxed text-[#3a3128]" />
                          <div className="flex gap-2 mt-1.5">
                            <button disabled={!changing.text.trim()} onClick={async () => {
                              const words = changing.text;
                              await changeWaitingNote(tripId!, w.clientId, words);
                              setChanging(null);
                              // (the "Kept on this phone — 11 words" line above says the words as they are now; Oct 10 audit)
                              setResult((r) => (r?.kind === "queued" ? { kind: "queued", words: wordCount(words) } : r));
                              setWaiting(await waitingNotes(tripId!));
                              // (and try now — it may go straight away)
                              if (navigator.onLine !== false) replayQueue().catch(() => null).then(() => load(tripId!)).catch(() => { /* next time */ });
                            }} className="min-h-[44px] px-4 rounded-lg bg-[#514636] text-white text-sm disabled:opacity-40">Save the change</button>
                            <button onClick={() => setChanging(null)} className="min-h-[44px] px-3 text-sm text-[#514636]">Cancel</button>
                          </div>
                        </>
                      ) : (
                        <>
                          <p className="text-sm text-[#3a3128] whitespace-pre-wrap [overflow-wrap:anywhere] mt-1">{w.text}</p>
                          <button onClick={() => setChanging({ cid: w.clientId, text: w.text })} className="min-h-[44px] text-sm text-[#514636] underline underline-offset-2">Change it</button>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* ── The notes ── */}
            <section className="mt-6">
              <div className="flex items-center gap-2">
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find words in the notes" aria-label="Find words in the notes"
                  className="flex-1 min-h-[44px] bg-white border border-[#e0d8cc] rounded-xl px-3 text-[16px] text-[#3a3128] placeholder:text-[#6b5d4a]" />
                {myCount > 0 && <button onClick={() => (myScoutCount > 0 ? setExportChoice((c) => !c) : exportAll())} aria-expanded={myScoutCount > 0 ? exportChoice : undefined}
                  className="min-h-[44px] px-3 text-sm text-[#514636] underline underline-offset-2 whitespace-nowrap">Export mine</button>}
              </div>
              {exportChoice && (
                <div className="mt-1 flex flex-wrap items-center gap-x-4 text-sm">
                  <button onClick={() => exportAll(false)} className="min-h-[44px] text-[#514636] underline underline-offset-2">Just my words</button>
                  <button onClick={() => exportAll(true)} className="min-h-[44px] text-[#514636] underline underline-offset-2">With Scout's notes too</button>
                </div>
              )}
              {exportLine && <p className="text-sm text-[#6b5d4a] mt-1" role="status">{exportLine}</p>}

              {notes.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
                  <div role="radiogroup" aria-label="Whose notes" className="flex rounded-xl bg-[#f0ebe3] p-0.5">
                    {/* ("Others'" read oddly as a button — fresh notes audit; "Shared" left out your own shared notes — the
                        re-check: it's the others' notes shared with you) */}
                    {([["all", "Everyone's"], ["mine", "Mine"], ["others", "From others"], ["scout", "Scout"]] as const).map(([k, label]) => (
                      <button key={k} role="radio" aria-checked={view.whose === k} onClick={() => changeView({ whose: k })}
                        className={`min-h-[44px] px-3 rounded-lg ${view.whose === k ? "bg-white text-[#3a3128] shadow-sm" : "text-[#6b5d4a]"}`}>{label}</button>
                    ))}
                  </div>
                  <div role="radiogroup" aria-label="In what order" className="flex rounded-xl bg-[#f0ebe3] p-0.5">
                    {([["newest", "Newest first"], ["trip", "Trip order"]] as const).map(([k, label]) => (
                      <button key={k} role="radio" aria-checked={view.order === k} onClick={() => changeView({ order: k })}
                        className={`min-h-[44px] px-3 rounded-lg ${view.order === k ? "bg-white text-[#3a3128] shadow-sm" : "text-[#6b5d4a]"}`}>{label}</button>
                    ))}
                  </div>
                </div>
              )}

              {/* (not above Ken's sample notes: "Nothing here yet." over four notes read as a contradiction; fresh judge, Nov 17) */}
              {notes.length === 0 && waiting.length === 0 && !samples.some((s) => s.kind === "note") && (
                <p className="text-sm text-[#6b5d4a] mt-4">Nothing here yet. A note can be a line or a page — the potter's hands, a smell at the market, what someone said at dinner.</p>
              )}
              {notes.length > 0 && shown.length === 0 && (
                <p className="text-sm text-[#6b5d4a] mt-4">
                  {query.trim() ? `No ${view.whose === "mine" ? "note of yours" : view.whose === "others" ? "shared note" : view.whose === "scout" ? "note from Scout" : "note"} has “${query.trim()}” in it.`
                    : view.whose === "scout" ? "Nothing from Scout yet. Ask Scout anything, then say “remember that”, and its answer is kept here. Later, ask Scout to bring it back."
                    : view.whose === "mine" ? "You haven't written a note yet — the box above is yours."
                    : othersCount === 0 ? "Nobody else has shared a note with the trip yet." : "Nothing here."}
                </p>
              )}
              {/* (search looks for those letters; Scout finds a note by what it's about — "the knife shop" found a note of
                  hers about Kama-asa; fresh notes audit, Oct 17: the empty search was a dead end) */}
              {notes.length > 0 && shown.length === 0 && query.trim() && (
                <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("wander:ask-scout", { detail: { question: `Find my note about ${query.trim()}` } }))}
                  className="mt-1 min-h-[44px] text-sm text-[#514636] underline underline-offset-2 text-left">
                  Ask Scout — it finds a note by what it's about ›
                </button>
              )}

              {groups.map(({ place: g, list }) => (
                <div key={g || "newest"} className={g ? "mt-5" : "mt-3"}>
                  {g && (
                    <h2 className="text-xs uppercase tracking-wide text-[#6b5d4a] mb-1 min-h-[24px]">
                      {g}{spanOf(g) ? ` · ${spanOf(g)}` : ""}
                    </h2>
                  )}
                  <ul className="space-y-2">
                    {list.map((n) => {
                      // (Batch 226: a closed day draws one row at its first note, that opens it in place)
                      if (START_SIMPLE && fold && openSet) {
                        const f = foldRow(n, list, (x) => dayOfNote(x, phoneDay), openSet);
                        if (f.kind === "hide") return null;
                        if (f.kind === "row") {
                          const city = view.order === "newest" ? (days.find((d) => d.date === f.day)?.city ?? placeOf(n)) : null;
                          return (
                            <li key={`day-${f.day}`} data-notes-day={f.day} className="bg-white rounded-xl border border-[#e0d8cc]">
                              <button onClick={() => fold.openDay(f.day)} aria-expanded={false} className="w-full min-h-[44px] px-3 flex items-center justify-between gap-2 text-left text-sm text-[#514636]">
                                <span>{dayRowWords(dayWords(f.day), city, f.count)}</span>
                                <span aria-hidden className="text-[#6b5d4a]">›</span>
                              </button>
                            </li>
                          );
                        }
                      }
                      const words = n.tidied || n.text;
                      const isEditing = editing?.id === n.id;
                      return (
                        <li key={n.id} className="bg-white rounded-xl border border-[#e0d8cc] p-3">
                          {/* who, about where, which day (the day itself one tap away), when — the place left out under its own
                              heading in trip order */}
                          <p className="text-xs text-[#6b5d4a]">
                            {START_SIMPLE
                              ? (
                                <>
                                  {/* (Batch 226: the note's corner, beside its heading: "⋯" opens its buttons in place; a note
                                      still "Just you" keeps a small "Share with the trip" beside it) */}
                                  <span data-note-corner style={{ float: "right", display: "flex", alignItems: "center", margin: "-14px -8px -14px 8px" }}>
                                    {n.mine && n.visibility !== "trip" && fold?.more !== n.id && (
                                      <button onClick={() => changeNote(n, { visibility: "trip" })} disabled={busy === n.id}
                                        className="min-h-[44px] px-2 text-[13px] text-[#514636] underline underline-offset-2 whitespace-nowrap">Share with the trip</button>
                                    )}
                                    <button onClick={() => fold?.toggleMore(n.id)} aria-label="More for this note" aria-expanded={fold?.more === n.id}
                                      className="min-h-[44px] min-w-[44px] text-xl leading-none text-[#514636]">⋯</button>
                                  </span>
                                  {!n.mine && <span className="text-[#3a3128] font-medium">{n.authorName} · </span>}
                                </>
                              )
                              : !n.mine && <span className="text-[#3a3128] font-medium">{n.authorName} · </span>}
                            {view.order === "newest" && `${placeOf(n)} · `}
                            {n.dayDate
                              ? <button onClick={() => navigate(`/day/${n.dayDate}`)} className="inline-block py-3.5 -my-3.5 underline underline-offset-2">{dayWords(n.dayDate)}</button>
                              : new Date(n.createdAt).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                            {` · ${whenOf(n)} · ${n.visibility === "trip" ? (n.mine ? "Shared with the trip" : "shared with the trip") : "Just you"}`}
                            {n.source === "voice" ? " · spoken" : n.source === "evening" ? " · Scout's evening question" : n.source === "scout" ? " · told to Scout" : n.source === "scout-answer" ? " · kept from Scout" : ""}
                            {n.editedAt ? " · changed" : ""}
                          </p>
                          {isEditing ? (
                            <>
                              {/* (the whole note in view, the cursor at its end — to add a line in the middle of a visit; Oct 18) */}
                              <textarea value={editing.text} onChange={(e) => setEditing({ ...editing, id: n.id, text: e.target.value })} aria-label="Edit the words"
                                rows={Math.min(14, Math.max(4, editing.text.split("\n").length + Math.ceil(editing.text.length / 40)))} autoFocus
                                onFocus={(e) => {
                                  const el = e.currentTarget, end = el.value.length;
                                  try { el.setSelectionRange(end, end); } catch { /* ignore */ }
                                  // (as the box opens, its end in sight: a note longer than its 14 rows opened at its top
                                  // with the cursor out of sight below, and no cursor showed; Dec 19 2026)
                                  if (!el.dataset.opened) { el.dataset.opened = "1"; el.scrollTop = el.scrollHeight; }
                                }}
                                className="mt-1 w-full bg-[#f0ebe3] rounded-xl px-3 py-2 text-[16px] text-[#3a3128] outline-none resize-y" />
                              <p className="text-xs text-[#6b5d4a]">The words as first saved are kept too.</p>
                              {days.length > 0 && (
                                <label className="flex items-center gap-2 mt-1 text-[13px] text-[#514636]">
                                  <span className="text-[#6b5d4a]">Day</span>
                                  <select value={editing.day ?? n.dayDate ?? ""} onChange={(e) => setEditing({ ...editing, day: e.target.value })} aria-label="Which day this note is about"
                                    className="min-h-[44px] text-[16px] bg-[#f0ebe3] rounded-lg px-2 text-[#3a3128]">
                                    <option value="">No particular day</option>
                                    {days.map((d) => <option key={d.date} value={d.date}>{dayWords(d.date)}{d.city ? ` · ${d.city}` : ""}{d.date === today ? " — today" : ""}</option>)}
                                  </select>
                                </label>
                              )}
                              <label className="flex items-center gap-2 mt-1 text-[13px] text-[#514636]">
                                <span className="text-[#6b5d4a]">Place</span>
                                <select value={editing.place ?? placeOf(n)} onChange={(e) => setEditing({ ...editing, place: e.target.value })} aria-label="What this note is about"
                                  className="min-h-[44px] text-[16px] bg-[#f0ebe3] rounded-lg px-2 text-[#3a3128]">
                                  {places.map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
                                  {!places.some((p) => p.name === placeOf(n)) && <option value={placeOf(n)}>{placeOf(n)}</option>}
                                </select>
                              </label>
                              <div className="flex gap-2 mt-1">
                                {(() => {
                                  const dayMoved = editing.day !== undefined && editing.day !== (n.dayDate ?? "");
                                  const same = editing.text === (editing.start ?? n.text) && (!editing.place || editing.place === placeOf(n)) && !dayMoved;
                                  return (
                                    <button onClick={() => changeNote(n, { ...(editing.text !== (editing.start ?? n.text) ? { text: editing.text } : {}), ...(editing.place && editing.place !== placeOf(n) ? { city: editing.place } : {}), ...(dayMoved ? { dayDate: editing.day || null } : {}) })}
                                      disabled={!editing.text.trim() || busy === n.id || same} className="min-h-[44px] px-4 rounded-xl bg-[#514636] text-white text-sm disabled:opacity-40">Save the change</button>
                                  );
                                })()}
                                <button onClick={() => setEditing(null)} className="min-h-[44px] px-4 text-sm text-[#514636]">Cancel</button>
                              </div>
                            </>
                          ) : (() => {
                            // A long note shows its first lines, then "Show all" (a 1,500-word note filled eight screens,
                            // with its buttons at the bottom); a search shows it whole, the words found marked (tester t2)
                            const q = query.trim();
                            const long = words.length > 700 && !q && !expanded[n.id];
                            const foundEarlier = !!q && n.mine && !words.toLowerCase().includes(q.toLowerCase())
                              && [n.text, n.original].some((w) => w.toLowerCase().includes(q.toLowerCase()));
                            return (
                              <>
                                <p className={`text-[15px] leading-relaxed text-[#3a3128] whitespace-pre-wrap [overflow-wrap:anywhere] mt-1 ${long ? "line-clamp-6" : ""}`}>
                                  <Marked text={words} q={q} />
                                </p>
                                {words.length > 700 && !q && (
                                  <button onClick={() => setExpanded((s) => ({ ...s, [n.id]: !s[n.id] }))} className="min-h-[44px] mr-5 text-sm text-[#514636] underline underline-offset-2">
                                    {expanded[n.id] ? "Show less" : `Show all ${n.wordCount.toLocaleString()} words`}
                                  </button>
                                )}
                                {foundEarlier && <p className="text-xs text-[#8a5a1a] mt-1">“{q}” is in the words as first saved — tap below to see them.</p>}
                                {/* "Tidy my dictation" said nothing when it couldn't tidy (tester t5) */}
                                {n.mine && n.tidyStatus === "pending" && <p className="text-xs text-[#6b5d4a] mt-1">Tidying — your words are saved as you said them.</p>}
                                {n.mine && (n.tidyStatus === "failed" || n.tidyStatus === "kept-original") && (
                                  // ("…would have changed more than a few words" was said of clean notes too — tidy keeps the same
                                  // status for "nothing to change"; Oct 10 audit — so only what's true either way)
                                  <p className="text-xs text-[#6b5d4a] mt-1">Left exactly as you said it{n.tidyStatus === "failed" ? " — tidying wasn't possible just now" : ""}.</p>
                                )}
                              </>
                            );
                          })()}
                          {/* Tidied or changed: what was actually said, one tap away */}
                          {!isEditing && (n.tidied || n.text !== n.original) && (
                            <>
                              <button onClick={() => setShowOriginal((s) => ({ ...s, [n.id]: !s[n.id] }))} className="min-h-[44px] text-xs text-[#514636] underline underline-offset-2">
                                {showOriginal[n.id] ? "Hide" : n.tidied ? "Tidied — show exactly what was said" : "Show the words as first saved"}
                              </button>
                              {showOriginal[n.id] && <p className="text-sm text-[#514636] whitespace-pre-wrap [overflow-wrap:anywhere] bg-[#faf8f5] rounded-lg px-2 py-1"><Marked text={n.tidied ? n.text : n.original} q={query.trim()} /></p>}
                            </>
                          )}
                          {line[n.id] && <p className="text-xs text-[#6b5d4a] mt-1" role="status">{line[n.id]}</p>}
                          {n.mine && !isEditing && adding?.id === n.id && (
                            <div className="mt-2">
                              <textarea value={adding.text} onChange={(e) => setAdding({ id: n.id, text: e.target.value })} autoFocus rows={3}
                                aria-label="Add to this note" placeholder="What else? It goes under the note, with the time."
                                className="w-full bg-[#f0ebe3] rounded-xl px-3 py-2 text-[16px] text-[#3a3128] placeholder:text-[#6b5d4a] outline-none resize-y" />
                              <div className="flex gap-2">
                                <button onClick={() => addTo(n, adding.text)} disabled={!adding.text.trim() || busy === n.id}
                                  className="min-h-[44px] px-4 rounded-xl bg-[#514636] text-white text-sm disabled:opacity-40">Add it</button>
                                <button onClick={() => setAdding(null)} className="min-h-[44px] px-4 text-sm text-[#514636]">Cancel</button>
                              </div>
                            </div>
                          )}
                          {n.mine && !isEditing && (START_SIMPLE ? adding?.id !== n.id && (fold?.more === n.id || confirmRemove === n.id) : adding?.id !== n.id) && (
                            confirmRemove === n.id ? (
                              // (the question, then both answers side by side — "Keep it" sat alone far below; tester t4)
                              <div className="mt-1">
                                <p className="text-sm text-[#3a3128]">Remove this note? Its words go for good.</p>
                                <div className="flex gap-2">
                                  <button onClick={() => removeNote(n)} disabled={busy === n.id} className="min-h-[44px] px-3 text-sm text-[#8a3a1a]">Remove it</button>
                                  <button onClick={() => setConfirmRemove(null)} className="min-h-[44px] px-3 text-sm text-[#514636]">Keep it</button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex flex-wrap gap-x-4 -mb-1">
                                {/* (the two used mid-visit first, and easy to see — Ken, Oct 18: "so I can change after saving") */}
                                {n.source !== "scout-answer" && (
                                  <button onClick={() => { setEditing(null); setAdding({ id: n.id, text: "" }); }} className="min-h-[44px] text-sm font-medium text-[#514636] underline underline-offset-2">Add to it</button>
                                )}
                                <button onClick={() => { setAdding(null); setEditing({ id: n.id, text: n.tidied || n.text, start: n.tidied || n.text }); }} className="min-h-[44px] text-sm font-medium text-[#514636] underline underline-offset-2">Edit</button>
                                <button onClick={() => changeNote(n, { visibility: n.visibility === "trip" ? "private" : "trip" })} disabled={busy === n.id} className="min-h-[44px] text-sm text-[#514636]">
                                  {n.visibility === "trip" ? "Make it just me" : "Share with the trip"}
                                </button>
                                <button onClick={() => copyOut(n)} className="min-h-[44px] text-sm text-[#514636]">Send a copy</button>
                                <button onClick={() => setConfirmRemove(n.id)} className="min-h-[44px] text-sm text-[#6b5d4a]">Remove</button>
                              </div>
                            )
                          )}
                          {(START_SIMPLE ? !n.mine && fold?.more === n.id : !n.mine) && (
                            <div className="-mb-1"><button onClick={() => copyOut(n)} className="min-h-[44px] text-sm text-[#514636]">Send a copy</button></div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
              {/* Ken's sample notes, after the real ones in either order (S2c): drawn here and only here; never in `notes`, the kept
                  copy, a count, a search (a search hides them), a copy or the export */}
              {(() => {
                const sampleNotes = query.trim() ? [] : mergeSamples<never>("note", [], samples) as SampleItem[];
                return sampleNotes.length ? <ul className="space-y-2 mt-3">{sampleNotes.map((s) => <SampleRow key={s.id} sample={s} under={s.date ? dayWords(s.date) : null} />)}</ul> : null;
              })()}
              <p className="text-xs text-[#6b5d4a] mt-6">
                Settings has two choices for notes: tidying your dictation, and whether others' trip stories may use what you say about places.{" "}
                <button onClick={() => navigate("/settings#notes")} className="underline underline-offset-2 inline-flex items-center min-h-[44px] -my-[14px]">Open Settings</button>
              </p>
            </section>

            {/* ── The papers kept (after the notes, so nothing above them moves as they load; verify21) ── */}
            {tripId && <PapersList tripId={tripId} />}
          </>
        )}
      </main>
    </div>
  );
}

/** The words, with what was searched for marked */
// (each typed word marked, accents aside — the same as Home's search; Batch 184)
function Marked({ text, q }: { text: string; q: string }) {
  return <MarkedWords text={text} q={q} />;
}
