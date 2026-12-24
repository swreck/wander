/**
 * Home below the calendar: the pages one tap away, in one design (Ken, Dec 11 2026: "The lower home page attached looks
 * like what it is: build built over time without a plan. I'd forgotten there were to do items and see that's where the
 * new items went. Reconsider, try a few things, test with an agent, pick the best.")
 * The to-dos row says how many are yours and which comes first (lib/todoSummary, the same reckoning as the to-dos screen).
 */
import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth, viewerOf } from "../contexts/AuthContext";
import { guideData, savedGuideData, planInHand, PLAN_ARRIVED } from "../lib/guideData";
import { loadMarks, savedMarks } from "../lib/actionMarks";
import { todoSummary, type TodoRow, type TodoSummary } from "../lib/todoSummary";
import { homeRows, newHomeRows, oneLine } from "../lib/homeSimple";
import { usePapersRow } from "./BorderPapers";
import { useActivity, activityWords } from "./ActivityFeed";
import { START_SIMPLE } from "../lib/startSimple";
import { timesChanged, rowTimeChange, type TimeChanged } from "../lib/timesChanged";
import { ideasUnseen } from "../lib/wanderIdeas";
import { useHomePhotoRow, PhotoThumbs } from "./PhotoBits";
import type { TripPhoto } from "../lib/tripPhotos";

/** The to-dos row's numbers, from this phone's copies first so Home never waits, then fresh */
function useTodoSummary(tripId: string): TodoSummary | null {
  const { user } = useAuth();
  const me = viewerOf(user) || null;
  const work = (rows: TodoRow[] | null, marks = savedMarks(tripId)) => {
    const g = savedGuideData(tripId);
    if (!rows) return null;
    // (the plan's own deadlines are counted too: until it is on the phone, "Nothing for you to do right now" was said
    // before anyone knew. Reader-14, Batch 232p's 1d: refused, production's Home said it at 3 seconds)
    if (!g && !planInHand(tripId)) return null;
    return todoSummary(rows, g?.items || [], marks, me, g?.trip.timeZone || "Asia/Tokyo");
  };
  const savedRows = (): TodoRow[] | null => { try { const raw = localStorage.getItem(`wander:actions-copy:${tripId}`); return raw ? JSON.parse(raw).list : null; } catch { return null; } };
  const [s, setS] = useState<TodoSummary | null>(() => work(savedRows()));
  useEffect(() => {
    let live = true;
    setS(work(savedRows()));
    const get = () => Promise.all([
      api.get<TodoRow[]>(`/sheets-sync/actions/${tripId}`).then((list) => { try { localStorage.setItem(`wander:actions-copy:${tripId}`, JSON.stringify({ list, savedAt: new Date().toISOString() })); } catch { /* full */ } return list; }).catch(() => savedRows()),
      loadMarks(tripId).catch(() => savedMarks(tripId)),
      guideData(tripId).catch(() => null),
    ]).then(([rows, marks]) => { if (live) setS(work(rows, marks)); });
    get();
    window.addEventListener("wander:marks-changed", get);
    window.addEventListener("wander:actions-changed", get);
    window.addEventListener("focus", get);
    // (and when the plan reaches a phone that had been refused it, with no tap: lib/guideData)
    window.addEventListener(PLAN_ARRIVED, get);
    return () => { live = false; window.removeEventListener("wander:marks-changed", get); window.removeEventListener("wander:actions-changed", get); window.removeEventListener("focus", get); window.removeEventListener(PLAN_ARRIVED, get); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId, me]);
  return s;
}

/** Ken's: each person's short story today (pages/EggsOthersPage), on a trip that has the stories. The trip's organizer
 *  only (backend routes/tellKen organizer); with the switch on, reached from Settings (MintsSettingsRow), not Home */
export function useMintsShown(tripId: string | null): boolean {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!tripId) return;
    let live = true;
    api.get<{ organizer?: boolean }>(`/tell-ken/trip/${tripId}/organizer`)
      .then((r) => { if (!r?.organizer) return; return api.get<{ people: unknown[] }>(`/eggs/trip/${tripId}/others?today=2000-01-01`).then((o) => { if (live) setShow(Array.isArray(o?.people) && o.people.length > 0); }); })
      .catch(() => { /* no signal: the row waits for the next open */ });
    return () => { live = false; };
  }, [tripId]);
  return show;
}

const dayWords = (ymd: string) => new Date(`${ymd}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" });
const short = (t: string, n = 64) => (t.length > n ? `${t.slice(0, n - 2).trimEnd()}…` : t);

export function todoWords(s: TodoSummary | null): string {
  if (!s) return "What needs doing, and by when";
  // (the lead, Dec 20: true beside a deadline that asks nothing, which the count leaves out and Home lists)
  if (!s.count) return "Nothing for you to do right now";
  // (the title as it was written; the judge's "3 for you. First, by Tue, Jan 5:" — "by" fits a deadline, not a reminder)
  const next = s.next ? `${s.next.day ? `${dayWords(s.next.day)}: ` : ""}${short(s.next.title)}` : "";
  return s.count === 1 ? `One for you. ${next}` : `${s.count} for you. First, ${next}`;
}

// Line icons, drawn in the page's brown (no emoji: they render differently on each phone)
const I = ({ children }: { children: ReactNode }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
);
export const ICONS = {
  todos: <I><path d="M9 6h11M9 12h11M9 18h11" /><path d="M3.5 6l1.2 1.2L7 5M3.5 12l1.2 1.2L7 11M3.5 18l1.2 1.2L7 17" /></I>,
  weather: <I><circle cx="8" cy="8" r="3" /><path d="M8 2v1.5M2 8h1.5M3.8 3.8l1 1M12.2 3.8l-1 1" /><path d="M8 20h10a4 4 0 0 0 0-8 5 5 0 0 0-9.6 1.5A3.3 3.3 0 0 0 8 20z" /></I>,
  whole: <I><rect x="3.5" y="4.5" width="17" height="16" rx="2" /><path d="M3.5 9h17M8 3v3M16 3v3M7 13h3M7 16.5h3M13 13h4M13 16.5h4" /></I>,
  people: <I><circle cx="9" cy="8" r="3.2" /><path d="M3 20c.6-3.3 3-5 6-5s5.4 1.7 6 5" /><circle cx="17" cy="9" r="2.4" /><path d="M16.5 14.2c2.5 0 4 1.5 4.5 4.3" /></I>,
  mints: <I><path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4z" /><path d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" /></I>,
  story: <I><path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" /><path d="M5 17a3 3 0 0 1 3-3h10" /></I>,
  // (Batch 221: a picture, with a hill and the sun)
  photos: <I><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="1.7" /><path d="M21 16l-5-5-9 8" /></I>,
  // (Batch 224's rows: a passport, a clock turned back, and a list with its newest line)
  papers: <I><rect x="5" y="3" width="14" height="18" rx="2" /><circle cx="12" cy="10" r="3" /><path d="M8.5 17h7" /></I>,
  history: <I><path d="M3.5 12a8.5 8.5 0 1 0 2.5-6" /><path d="M3 4v4h4" /><path d="M12 7.5V12l3 2" /></I>,
  activity: <I><path d="M4 6h16M4 12h10M4 18h7" /><circle cx="18.5" cy="16.5" r="2.5" /></I>,
  // (Batch 236: the "?" that stood at Home's top; for Ideas for Wander a light bulb, nothing like the WanderMints' sparkle)
  help: <I><circle cx="12" cy="12" r="9" /><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.8" /><path d="M12 17h.01" /></I>,
  ideas: <I><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z" /></I>,
};

export interface HomeLink { key: keyof typeof ICONS; title: string; sub: string; onOpen: () => void; strong?: boolean; quiet?: boolean; open?: boolean; thumbs?: TripPhoto[] }

/** The rows Home offers, in the order people reach for them: what's yours to do, then the trip's pages, then people */
export function useHomeLinks({ tripId, showWeather, showWholeTrip, showStory, onTodos }: { tripId: string; showWeather: boolean; showWholeTrip: boolean; showStory: boolean; onTodos: () => void }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isPlanner = user?.role === "planner";
  // (someone following from home: the weather and the whole trip; to-dos, the story, People and WanderMints are the travelers')
  const fromHome = !!user?.follows;
  const todos = useTodoSummary(tripId);
  const mints = useMintsShown(tripId);
  // (Batch 221; Ken, Dec 19 2026, on photos: "the dramatic improvement in the usability, feasibility, visibility". The four
  // newest this person may see; no row when there are none. Someone following from home has theirs under the line that
  // says whom they follow: components/PhotoBits FollowerPhotosRow. Batch 222: the row in three forms, PhotoBits
  // useHomePhotoRow — new photos from others, something new on yours, or Photos)
  const photos = useHomePhotoRow(fromHome ? null : tripId);
  const links: HomeLink[] = [
    ...(fromHome ? [] : [{ key: "todos" as const, title: "To-dos and deadlines", sub: todoWords(todos), onOpen: onTodos, strong: !!todos?.count, quiet: todos?.count === 0 }]),
    ...(showWeather ? [{ key: "weather" as const, title: "Weather, day by day", sub: `Highs, lows and rain where ${fromHome ? "they" : "you"} sleep each night`, onOpen: () => navigate("/weather") }] : []),
    ...(showWholeTrip ? [{ key: "whole" as const, title: "The whole trip on one page", sub: "Every day: beds, booked meals, flights and trains", onOpen: () => navigate("/whole-trip") }] : []),
    ...(photos && !fromHome ? [{ key: "photos" as const, title: photos.title, sub: photos.sub, onOpen: photos.onOpen, strong: photos.strong, thumbs: photos.thumbs }] : []),
    ...(showStory && !fromHome ? [{ key: "story" as const, title: "The story so far", sub: "Each day so far, with its photos and the notes people shared", onOpen: () => navigate("/story") }] : []),
    ...(fromHome ? [] : [{ key: "people" as const, title: "People on this trip", sub: isPlanner ? "Who's in, and letting someone in" : "Who's using Wander on this trip", onOpen: () => navigate("/people") }]),
    ...(mints && !fromHome ? [{ key: "mints" as const, title: "Everyone's WanderMints today", sub: "Each person's short story, and whether they saw it", onOpen: () => navigate("/stories") }] : []),
  ];
  return { links, todos };
}

/** Ideas for Wander's members (Ken and Andy) and what is new there since they last looked; null until Wander knows */
function useIdeasMember(tripId: string): { member: boolean; unseen: number } | null {
  const [state, setState] = useState<{ member: boolean; unseen: number } | null>(null);
  useEffect(() => {
    let live = true;
    ideasUnseen(tripId).then((r) => { if (live) setState({ member: !!r.member, unseen: r.unseen || 0 }); }).catch(() => { /* no signal: the row waits */ });
    return () => { live = false; };
  }, [tripId]);
  return state;
}

/**
 * Home's list under the start-simple switch (Batch 224; lib/homeSimple homeRows): a row shows only when it is this
 * person's now. The papers walk-through is a plain row under People for someone with a border ahead and nothing kept; to-dos for a
 * planner always, for anyone else only with one open. Batch 236 A (lib/homeSimple newHomeRows): Home's top keeps two rows,
 * so its last rows are "How Wander works" and "What changed", for a planner too (their newest line under it, as the
 * "Recent activity" row that gives way to it had), and the Ideas row at the foot for Ken and Andy.
 */
function useSimpleLinks({ tripId, showWeather, showWholeTrip, showStory, onTodos, on }: { tripId: string; showWeather: boolean; showWholeTrip: boolean; showStory: boolean; onTodos: () => void; on: boolean }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isPlanner = user?.role === "planner";
  const papers = usePapersRow(tripId, on);
  // (everyone's, not a planner's only: Batch 241 E3, the lead. A traveler's row read "Notes, plans and additions people
  // made here" while Ken's named the newest addition; the feed was fetched for a planner alone)
  const feed = useActivity(tripId, on);
  // (a time the plan moved, on a line still to come for this person, names the row ahead of the log: Batch 241 E3, the
  // lead's ruling, lib/timesChanged. Read from the lines; nothing written)
  const [moved, setMoved] = useState<TimeChanged | null>(null);
  useEffect(() => {
    if (!on || !START_SIMPLE) return;
    let live = true;
    const from = (g: { items?: import("../lib/guideData").GuideItem[] } | null) => { if (g && live) setMoved(rowTimeChange(timesChanged(tripId, g.items || [], user?.displayName))); };
    from(savedGuideData(tripId));
    const fresh = () => { guideData(tripId).then(from).catch(() => { /* the phone's copy stands */ }); };
    fresh();
    window.addEventListener(PLAN_ARRIVED, fresh);
    return () => { live = false; window.removeEventListener(PLAN_ARRIVED, fresh); };
  }, [tripId, on, user?.displayName]);
  const ideas = useIdeasMember(tripId);
  const base = useHomeLinks({ tripId, showWeather, showWholeTrip, showStory, onTodos });
  const byKey = new Map(base.links.map((l) => [l.key, l] as const));
  const keys = newHomeRows(homeRows({ planner: isPlanner, openTodos: base.todos ? base.todos.count : null, papersOwed: papers.owed, mints: byKey.has("mints"), activity: feed.length > 0 || !!moved },
    { weather: byKey.has("weather"), wholeTrip: byKey.has("whole"), story: byKey.has("story"), photos: byKey.has("photos") }), { ideas: !!ideas?.member });
  const links: HomeLink[] = keys.map((k): HomeLink => {
    if (k === "papers") return { key: "papers", title: "A backup of your travel papers", sub: "Pictures of your passport and what you'll show at immigration, kept on this phone", onOpen: papers.open };
    // (Batch 230: one name for this, and its newest line said once. Batch 236 A: a planner's row opens What changed as
    // everyone's does; the newest line of what people did stays under its name)
    if (k === "history") return { key: "history", title: "What changed", sub: START_SIMPLE && moved ? moved.words : START_SIMPLE && feed[0] ? oneLine(activityWords(feed[0])) : "Notes, plans and additions people made here", onOpen: () => navigate("/history"), quiet: true };
    if (k === "help") return { key: "help", title: "How Wander works", sub: "What each screen is for", onOpen: () => navigate("/guide") };
    if (k === "ideas") return { key: "ideas", title: "Ideas for Wander", sub: ideas?.unseen ? `${ideas.unseen} new since you last looked` : "Screenshots and ideas to make Wander better. Just Ken and Andy.", onOpen: () => navigate("/ideas-for-wander"), strong: !!ideas?.unseen };
    return byKey.get(k)!;
  });
  return { links, sheet: papers.sheet };
}

/** One card, every row alike (Ken, Dec 11 2026: three layouts tried, a fresh judge picked this one: "the only trial where
 * every row looks and works the same, and the person gets a plain line about each page before tapping") */
export default function HomeLinks(props: { tripId: string; showWeather: boolean; showWholeTrip: boolean; showStory: boolean; onTodos: () => void; budget?: ReactNode; simple?: boolean }) {
  if (props.simple) return <SimpleHomeLinks {...props} />;
  return <PlainHomeLinks {...props} />;
}

function SimpleHomeLinks(props: { tripId: string; showWeather: boolean; showWholeTrip: boolean; showStory: boolean; onTodos: () => void; budget?: ReactNode }) {
  const { links, sheet } = useSimpleLinks({ ...props, on: true });
  return (
    // (the cards' one step above the list, 13 pt drawn: with no plan on the phone it stands right under the card that says
    // so, 21 pt apart before; Batch 236 round five, the lead: between two cards 12 to 16 pt)
    <div data-home-links="list" data-home-links-simple className="mt-[13px] mb-6">
      {props.budget}
      <div className="rounded-xl bg-white border border-[#e0d8cc] overflow-hidden">
        {links.map((l, i) => <Row key={l.key} l={l} last={i === links.length - 1} />)}
      </div>
      {/* (a planner's Recent activity, opened in place under its row, gave way to "What changed" in Batch 236 A) */}
      {sheet}
    </div>
  );
}

function PlainHomeLinks(props: { tripId: string; showWeather: boolean; showWholeTrip: boolean; showStory: boolean; onTodos: () => void; budget?: ReactNode }) {
  const { links } = useHomeLinks(props);
  return (
    // (clear of the "with Backroads" line above it, which otherwise read as the card's title)
    <div data-home-links="list" className="mt-6 mb-6">
      {props.budget}
      <div className="rounded-xl bg-white border border-[#e0d8cc] overflow-hidden">
        {links.map((l, i) => <Row key={l.key} l={l} last={i === links.length - 1} />)}
      </div>
    </div>
  );
}

function Row({ l, last }: { l: HomeLink; last: boolean }) {
  return (
    <button type="button" onClick={l.onOpen} data-home-link={l.key} aria-expanded={l.open}
      className={`w-full min-h-[56px] flex items-center gap-3 pl-3.5 pr-3 py-2.5 text-left ${last ? "" : "border-b border-[#efe9df]"}`}>
      <span className="text-[#8a7a62] shrink-0">{ICONS[l.key]}</span>
      <span className="flex-1 min-w-0">
        <span className="block text-[15px] text-[#3a3128]">{l.title}</span>
        <span className={`block text-xs mt-0.5 leading-snug ${l.strong ? "text-[#8a5a1a]" : l.quiet ? "text-[#8a7a62]" : "text-[#6b5d4a]"}`}>{l.sub}</span>
        {l.thumbs && l.thumbs.length > 0 && <PhotoThumbs photos={l.thumbs} />}
      </span>
      <span className="text-[#a89880] shrink-0" aria-hidden>›</span>
    </button>
  );
}

/**
 * "Everyone's WanderMints today" in Settings, with the switch on (Batch 236 round three: it left the new Home's list, where
 * only the trip's organizer ever had it): the organizer only, on a trip that has the stories. Its line keeps "whether
 * they saw it", which only the organizer reads.
 */
export function MintsSettingsRow() {
  const navigate = useNavigate();
  const [tripId] = useState<string | null>(() => { try { return localStorage.getItem("wander:last-trip-id"); } catch { return null; } });
  const show = useMintsShown(tripId);
  if (!show) return null;
  return (
    <section>
      <button onClick={() => navigate("/stories")} data-settings-mints
        className="w-full min-h-[52px] flex items-center justify-between px-4 rounded-xl bg-white border border-[#e0d8cc] text-left">
        <span>
          <span className="block text-sm font-medium text-[#3a3128]">Everyone's WanderMints today</span>
          <span className="block text-xs text-[#6b5d4a] mt-0.5">Each person's short story, and whether they saw it</span>
        </span>
        <span className="text-[#6b5d4a]" aria-hidden>›</span>
      </button>
    </section>
  );
}
