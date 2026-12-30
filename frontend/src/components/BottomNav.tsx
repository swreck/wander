import { useState, useEffect, useRef, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { phoneReport } from "../lib/phoneReport";
import { screenShift } from "../lib/screenShift";
import PhraseCard from "./PhraseCard";
import NowButton from "./NowButton";
import ConvertCard from "./ConvertCard";
import { loadLedger, savedLedger, payNextOf, MONEY_CHANGED, type Ledger } from "../lib/expenses";
import PayNextBadge, { familyColor } from "./PayNextBadge";
import { BAR_ICON, BAR_LABEL, BAR_SLOT, barTone, barWeight } from "./barSlot";
import useScoutDocked from "../hooks/useScoutDocked";
import { api } from "../lib/api";
// (the traveler's own today: lib/todayPath.ts since Dec 4 2026, so the old Next address opens the same page)
import { todayPath } from "../lib/todayPath";
import { isPlanTrip } from "../lib/planTrip";
import { useFollowing, useAuth } from "../contexts/AuthContext";
import { START_SIMPLE, SWITCH_LIST, SIGNED_IN_AT_LOAD, simpleFor } from "../lib/startSimple";
import { markUsed } from "../lib/used";
import { SCOUT_BUBBLE_PATH, SCOUT_TAB_WORDS } from "../lib/scoutBubble";
import type { BarKey, MoreKey } from "../lib/barFor";
import { useSimpleBar, MoreButton, MoreSheet, BarLine, OPEN_CONVERT, OPEN_PHRASES } from "./SimpleBar";

/** Each tab's key in lib/barFor */
const KEY_OF: Record<string, BarKey> = { "/": "home", __today__: "today", "/notes": "notes", __scout__: "scout", "/money": "budget" };
/** Something to do once a sheet's own step in the phone's history has come off (useBackToClose takes it back when the
 *  sheet closes another way): a page opened from More lands after that, so Back from it returns where they were */
const afterClose = (fn: () => void) => {
  let done = false;
  const go = () => { if (done) return; done = true; window.removeEventListener("popstate", go); setTimeout(fn, 0); };
  window.addEventListener("popstate", go);
  setTimeout(go, 350);
};

interface Props {
  pendingChanges?: number;
  actionsNeedAttention?: boolean;
}

// The bar's icons, one family: 22 pt line glyphs, and a filled one for the tab that's selected (Apple's own rule for tab
// bars: a selected tab's symbol is filled). The filled glyph's inner lines are drawn in the selection pill's colour.
const PILL = "#ece4d6";
const line = (paths: ReactNode, mark?: Record<string, string>) => (
  <svg {...mark} width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths}</svg>
);
const COIN_YEN = <path d="M8.5 7.5 12 12l3.5-4.5M12 12v5M9 13h6M9 15.5h6" />;
const COIN_DOLLAR = <path d="M12 6.5v11M14.8 9.3c-.4-.9-1.5-1.5-2.8-1.5-1.6 0-2.8.8-2.8 2 0 2.9 5.6 1.5 5.6 4.4 0 1.2-1.2 2-2.8 2-1.4 0-2.5-.6-2.9-1.6" />;
const coinFilled = (inner: ReactNode, mark?: Record<string, string>) => line(<><circle cx="12" cy="12" r="9.5" fill="currentColor" stroke="none" /><g stroke={PILL}>{inner}</g></>, mark);

const tabs = [
  {
    path: "/",
    label: "Home",
    icon: line(<><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></>),
    iconOn: (
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
        <path fill="currentColor" d="M12 1.6c.3 0 .6.1.9.3l8.2 6.4c.4.3.6.7.6 1.2V20a2 2 0 0 1-2 2h-4.2a.5.5 0 0 1-.5-.5V15a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v6.5a.5.5 0 0 1-.5.5H4.3a2 2 0 0 1-2-2V9.5c0-.5.2-.9.6-1.2l8.2-6.4c.3-.2.6-.3.9-.3z" />
      </svg>
    ),
  },
  // Today's full day where Maybes was — Ken (Oct 16): "Replace 'maybes' with 'full itinerary for today'". "Today" fits the
  // bar; it opens the traveler's own today (Japan's date once landed). Maybes moved to a row on Home.
  {
    path: "__today__",
    label: "Today",
    icon: line(<><rect x="3" y="4.5" width="18" height="16.5" rx="2" /><path d="M3 9.5h18M8 2.5v4M16 2.5v4" /><path d="M7.5 13.5h4M7.5 17h7" /></>),
    iconOn: line(<><rect x="2.5" y="4" width="19" height="17.5" rx="2.5" fill="currentColor" stroke="none" /><path d="M8 2.5v4M16 2.5v4" /><path d="M2.5 9.5h19M7.5 13.5h4M7.5 17h7" stroke={PILL} /></>),
  },
  // (Next was a button here from Oct 2 to Dec 4 2026. Ken, Dec 3: "I see there is still a today button and a next button
  // on the nav bar. I still think those probably can be intelligently combined, maybe with a today page that has a
  // floating and always visible now button"; Dec 4: "today is supposed to completely include the functionality of
  // next". Today holds it all now; the Now button above the bar takes you to the line: NowButton)
  // Trip notes (Oct 1 2026): always one tap away, whatever the screen
  {
    path: "/notes",
    label: "Notes",
    icon: line(<><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></>),
    iconOn: line(<><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" fill="currentColor" /></>),
  },
  // Scout between Notes and Budget (Ken's order, Nov 25 2026): on a small capsule of the bar's darkest ink, the one
  // filled-colour item in the bar, so the way to ask is found at a glance. Ink, never a bright colour: Budget's badge
  // beside it wears a family's colour, and two coloured discs side by side would read as two badges.
  {
    path: "__scout__",
    label: "Scout",
    icon: (
      <span className="w-9 h-[26px] rounded-[13px] bg-[#3a3128] text-white flex items-center justify-center">
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
          <path fill="currentColor" d="M5.5 3h13A2.5 2.5 0 0 1 21 5.5v9a2.5 2.5 0 0 1-2.5 2.5H8.2l-4.4 3.8A.5.5 0 0 1 3 20.4V5.5A2.5 2.5 0 0 1 5.5 3z" />
        </svg>
      </span>
    ),
    iconOn: null,
  },
  // Budget where Actions was — Ken (Oct 15): "There seems to be no need for the [Actions] button in the main navigation
  // menu, so you can replace that with budget" (the to-dos open from Home's "To-dos and deadlines" line)
  {
    path: "/money",
    label: "Budget",
    icon: line(<><circle cx="12" cy="12" r="9" />{COIN_YEN}</>),
    iconOn: coinFilled(COIN_YEN),
  },
];

/** Budget's coin on a trip whose payers are families, which counts in dollars: the same coin with "$" for "¥" */
/** Scout's tab at rest on the new Home (Batch 241 H1): its speech bubble drawn as the other tabs' icons are, the same
 *  shape as the dark capsule's, which it wears only while Scout's panel is open (lib/scoutBubble) */
const SCOUT_AT_REST = line(<path d={SCOUT_BUBBLE_PATH} />, { "data-scout-at-rest": "" });
const DOLLAR_ICON = line(<><circle cx="12" cy="12" r="9" />{COIN_DOLLAR}</>, { "data-dollar-coin": "" });
const DOLLAR_ICON_ON = coinFilled(COIN_DOLLAR, { "data-dollar-coin": "" });
// What Budget's tab shows, from one copy of the ledger: who pays next, and whether the trip counts in dollars (a trip whose
// payers are families). Held together, so the ledger's answer redraws the tab even when no one pays next yet (Nov 24)
type Bar = { next: { party: string; index: number } | null; dollars: boolean };
const barOf = (l: Ledger | null): Bar => ({ next: payNextOf(l), dollars: !!l?.family });
const sameBar = (a: Bar, b: Bar) => a.dollars === b.dollars && a.next?.party === b.next?.party && a.next?.index === b.next?.index;

export default function BottomNav({ pendingChanges }: Props) {
  const location = useLocation();
  const navigate = useNavigate();
  const [actionsNeedAttention, setActionsNeedAttention] = useState(false);
  // Home tells us when its Actions panel is open, so the right tab is highlighted
  const [actionsOpen, setActionsOpen] = useState(false);
  const [scoutOpen, setScoutOpen] = useState(false);
  // Someone following the trip from home (Batch 220): Home and Today, and Scout once it answers them. No Notes, Budget,
  // Convert or Phrases, and Budget's badge is never asked for.
  const following = useFollowing();
  const followingNow = useRef(false);
  followingNow.current = !!following;
  // The bar grows (Batch 224, behind the start-simple switch): this person's buttons in Ken's order, and More while any
  // of Notes, Budget, Convert or Phrases is off the bar (components/SimpleBar, lib/barFor). Followers keep their bar.
  const { user } = useAuth();
  const simple = useSimpleBar({ id: user?.travelerId ?? null, me: user?.displayName, planner: user?.role === "planner", following: following ? { scout: !!following.scout } : null, path: location.pathname });
  const [moreOpen, setMoreOpen] = useState(false);
  useEffect(() => { setMoreOpen(false); }, [location.pathname]);
  const growing = START_SIMPLE && !following;
  // (Batch 232n: a build whose start-simple switch holds a list of names decided it when Wander loaded, for the person
  // signed in then. Someone else signing in on this phone, whose answer is not the same, loads Wander again; a person
  // signing in where no one was loads it again from the sign-in page itself (pages/LoginPage, Batch 232o; the invitation
  // loads it again as it always has). Here, where the bar already reads
  // the switch: a build without a list has none of it, and the build with the switch unset stays production's)
  SWITCH_LIST && useEffect(() => {
    const now = user?.displayName;
    if (!SIGNED_IN_AT_LOAD || !now || now === SIGNED_IN_AT_LOAD) return;
    if (simpleFor(now) !== START_SIMPLE) window.location.reload();
  }, [user?.displayName]);
  const onBar = (k: BarKey) => !growing || simple.bar.includes(k);
  const pick = (k: MoreKey) => {
    markUsed(k);
    setMoreOpen(false);
    afterClose(() => {
      if (k === "notes") navigate("/notes");
      else if (k === "budget") navigate("/money");
      else window.dispatchEvent(new Event(k === "convert" ? OPEN_CONVERT : OPEN_PHRASES));
    });
  };
  const shownTabs = following ? tabs.filter((t) => t.path === "/" || t.path === "__today__" || (t.path === "__scout__" && following.scout)) : growing ? tabs.filter((t) => onBar(KEY_OF[t.path])) : tabs;
  // Who pays next, for Budget's icon: "AJ" in orange or "KL" in purple — "so it can be done in a glance or tapped to see
  // the total" (Ken, Oct 15). From the phone's copy first; again when money changes or Wander comes back to the front.
  const tripIdNow = () => { try { return localStorage.getItem("wander:last-trip-id"); } catch { return null; } };
  // (a couple, or on a trip whose payers are families, a family with its place among them, for its colour)
  const [bar, setBar] = useState<Bar>(() => { const t = tripIdNow(); return barOf(t ? savedLedger(t) : null); });
  const showBar = (b: Bar) => setBar((was) => (sameBar(was, b) ? was : b));
  // (the trip the badge is showing for)
  const payNextFor = useRef<string | null>(tripIdNow());
  // (a counter: two asks on the way, the older answer never covers the newer; Nov 29 2026, the badge read "DE" while Budget said Ken & Larisa)
  const askNo = useRef(0);
  useEffect(() => {
    let live = true;
    // (the trip from the phone's note of it, else asked — on a phone just signed in there's no note yet, and production
    // showed the plain coin while Julie & Andy paid next; Oct 16)
    const get = async () => {
      if (followingNow.current) { showBar({ next: null, dollars: false }); return; }
      let t = tripIdNow();
      if (!t && localStorage.getItem("wander_token")) { try { t = (await api.get<{ id?: string } | null>("/trips/active"))?.id || null; } catch { t = null; } }
      if (!t || !live) return;
      const asked = t;
      // Another trip than the badge shows for: the phone's copy of the new one at once, never the old trip's couple
      // while the answer is on its way
      if (payNextFor.current !== asked) { payNextFor.current = asked; showBar(barOf(savedLedger(asked))); }
      // (an answer about a trip that's no longer the open one changes nothing: on a weak signal Japan's came back after
      // December's, and December's bar said "KL" until Budget was opened; Nov 22 2026)
      const mine = ++askNo.current;
      loadLedger(asked).then((l) => { if (live && mine === askNo.current && l && payNextFor.current === asked && (tripIdNow() || asked) === asked) showBar(barOf(l)); });
    };
    get();
    const onShow = () => { if (document.visibilityState === "visible") get(); };
    window.addEventListener(MONEY_CHANGED, get);
    document.addEventListener("visibilitychange", onShow);
    return () => { live = false; window.removeEventListener(MONEY_CHANGED, get); document.removeEventListener("visibilitychange", onShow); };
  // (and on each new screen: cheap, and it catches a sign-in that happened since)
  }, [location.pathname]);
  // Budget counts in dollars on a trip whose payers are families: its coin says "$" (Japan's ledger has no families, so its
  // "¥" never changes)
  const payNext = bar.next, dollarTrip = bar.dollars;
  // (the new Home on a trip built from a plan, which counts in dollars: the "$" always, from the first draw, before the
  // ledger has loaded; Batch 241 D3 and round two. Japan's trip is not one, and keeps its mark as before)
  const dollarsAlways = START_SIMPLE && isPlanTrip();

  useEffect(() => {
    const onPanel = (e: Event) => setActionsOpen(!!(e as CustomEvent).detail?.open);
    const onChat = (e: Event) => setScoutOpen(!!(e as CustomEvent).detail?.open);
    window.addEventListener("wander:actions-panel", onPanel);
    window.addEventListener("wander:chat-panel", onChat);
    return () => { window.removeEventListener("wander:actions-panel", onPanel); window.removeEventListener("wander:chat-panel", onChat); };
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      setActionsNeedAttention((e as CustomEvent).detail?.needsAttention || false);
    };
    window.addEventListener("wander:actions-attention", handler);
    // Check initial value from window (set before this component mounts)
    if ((window as any).__actionsNeedAttention) setActionsNeedAttention(true);
    return () => window.removeEventListener("wander:actions-attention", handler);
  }, []);

  // The bar floated mid-screen (Ken's iPhone, iOS 27, Oct 11 8:43 AM Japan, 33 min after typing a note): a Home Screen
  // app's iOS keeps the page's screen keyboard-short after the keyboard has been up, until the app is force-quit, and
  // "bottom: 0" sits on that false bottom (his screenshot: 244 pt short of 874). Two steps, only in that state — an
  // iPhone Home Screen app, upright, no box being typed in, the page's height well short of the phone's: first ask iOS
  // to measure the page again (the page's scroll put back); if it's still short, the bar places itself from the top by
  // the phone's own height. Everywhere else it's exactly as before. Nothing here reads or changes what Scout's panel
  // uses (Oct 9: a page-wide bar change broke Scout).
  const navRef = useRef<HTMLElement>(null);
  const [placedAt, setPlacedAt] = useState<number | null>(null);
  // (Scout's slim bar sits on the bar's box: while it shows, the box is painted the slim bar's own paper, so the two
  // read as one sheet and no strip of the page shows between them)
  const scoutDocked = useScoutDocked();
  useEffect(() => {
    if ((navigator as any).standalone !== true) return;
    let healedAt = 0;
    // (what it did, told to Wander's server — the only way to know the fix acted on a real phone: phoneReport)
    let healedShort = 0, placedFor = 0;
    // (the screen by its first part only — "/day", never a date or a name)
    const tell = (result: string, short: number) => phoneReport("tabbar", { result, short, page: window.innerHeight, phone: screen.height, at: `/${location.pathname.split("/")[1] || ""}` });
    let wait: ReturnType<typeof setTimeout> | undefined;
    const typing = () => {
      const a = document.activeElement as HTMLElement | null;
      return !!a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.isContentEditable);
    };
    const heal = () => {
      const root = document.getElementById("root");
      if (!root) return;
      const y = window.scrollY;
      root.style.display = "none";
      void root.offsetHeight;
      root.style.display = "";
      void root.offsetHeight;
      window.scrollTo(0, y);
    };
    // Placed from the top by the phone's own screen height, always, on an upright iPhone Home Screen app (Ken, Oct 13
    // 10:53: the bar and Scout's slim bar mid-screen after typing, while iOS reported the page its full height — the
    // screen's top stayed right, its bottom came up short, and "bottom: 0" sat on that false bottom). Normally the very
    // same place; Scout's slim bar is told where, to sit right above it.
    const place = (top: number | null) => {
      setPlacedAt(top);
      (window as any).__wanderNavTop = top;
      window.dispatchEvent(new CustomEvent("wander:nav-top", { detail: { top } }));
    };
    // (plus how far iOS has left the screen moved down the page — Ken's Home, Oct 13 11:29: the bar at 595 of 874, placed
    // right for an unmoved screen; lib/screenShift. 0 normally. Told once a minute at most, to see it act on his phone.)
    let toldShift = 0;
    const byScreen = () => {
      const shift = screenShift();
      if (shift && Date.now() - toldShift > 60000) { toldShift = Date.now(); tell("placed-for-moved-screen", shift); }
      return screen.height - (navRef.current?.offsetHeight || 90) + shift;
    };
    const check = () => {
      // (an iPad, or a phone on its side: as before)
      if (screen.width >= 700 || window.innerWidth !== screen.width) { place(null); return; }
      // (the keyboard really is up: leave the bar where it is until typing ends)
      if (typing()) return;
      const short = screen.height - window.innerHeight;
      if (short < 40) {
        if (healedShort) { tell("measured-again-fixed-it", healedShort); healedShort = 0; }
        place(byScreen()); healedAt = 0; placedFor = 0; return;
      }
      if (healedAt !== window.innerHeight) {
        healedAt = window.innerHeight;
        healedShort = short;
        heal();
        clearTimeout(wait);
        wait = setTimeout(check, 250);
        return;
      }
      if (placedFor !== window.innerHeight) { placedFor = window.innerHeight; healedShort = 0; tell("bar-placed-at-real-bottom", short); }
      place(byScreen());
    };
    const soon = () => { clearTimeout(wait); wait = setTimeout(check, 350); };
    const onShow = () => { if (document.visibilityState === "visible") soon(); };
    check();
    window.addEventListener("resize", soon);
    window.addEventListener("focusout", soon);
    window.addEventListener("pageshow", soon);
    window.addEventListener("orientationchange", soon);
    // (and when they scroll, which anyone does on seeing it: Ken's day page, Oct 12 8:50 PM Japan — the bar mid-screen and
    // no report at all, so iOS had shrunk the page without any of the events above; once scrolling stops, checked again)
    window.addEventListener("scroll", soon, { passive: true });
    document.addEventListener("visibilitychange", onShow);
    // (the screen moved down the page, or back: placed again on the next frame, not after a pause)
    let frame = 0;
    const onView = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(check); };
    window.visualViewport?.addEventListener("scroll", onView);
    window.visualViewport?.addEventListener("resize", onView);
    return () => {
      cancelAnimationFrame(frame);
      window.visualViewport?.removeEventListener("scroll", onView);
      window.visualViewport?.removeEventListener("resize", onView);
      clearTimeout(wait);
      window.removeEventListener("scroll", soon);
      window.removeEventListener("resize", soon);
      window.removeEventListener("focusout", soon);
      window.removeEventListener("pageshow", soon);
      window.removeEventListener("orientationchange", soon);
      document.removeEventListener("visibilitychange", onShow);
    };
  // (and on every screen change — Ken's was on Next, after a note typed on Notes)
  }, [location.pathname]);

  // Hide on login and join pages; everywhere else the same four tabs, always
  if (location.pathname === "/login" || location.pathname.startsWith("/join")) return null;
  // (the page the Today button opens: where the Now button shows)
  const todayAt = todayPath();

  return (
    // The bar floats on glass, as iOS's own tab bar does (batch 116; Ken, Nov 25 2026: "Build it to the standard for
    // apple. do your best to specifically mitigate the risk"). The risk is Oct 9's, when a change to this bar's box
    // broke Scout's panel. So this <nav>'s BOX is what it always was, to the point, on every device: the same place,
    // the same 1 pt top edge (now clear), the same 56 pt row, the same safe-area room, the same placement code above.
    // Only what is painted inside the box changed: nothing behind it, and a glass capsule drawn within it (index.css,
    // .wander-bar). Scout's slim bar, the notices and every page's room at its foot still measure from the same box.
    <nav
      ref={navRef}
      className="wander-bar fixed bottom-0 left-0 right-0 z-50 border-t border-transparent"
      data-docked={scoutDocked ? "" : undefined}
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)", ...(placedAt != null ? { top: placedAt, bottom: "auto" } : {}) }}
    >
      {/* (the 56 pt row the box has always had; the capsule and its items are placed inside it and reach down into the
          safe-area room below it) */}
      <div className="relative h-14 max-w-lg mx-auto">
      {/* The glass: a layer BESIDE the items, never around them. A blurred backdrop on a parent would make that parent
          the frame for anything fixed inside it. */}
      <div data-bar-glass aria-hidden className="wander-bar-glass" />
      {/* On Today, the Now button just above the bar (Dec 4 2026): placed absolutely above this row, so the box is
          unchanged */}
      <NowButton onToday={location.pathname === todayAt} path={location.pathname} scoutUp={scoutOpen || scoutDocked} />
      {/* Ken's order (Nov 25 2026): Home, Today, Next, Notes, Scout, Budget, Convert, Phrases; Next left the bar on Dec 4
          2026 (it opens from Today's Now button). Every item an equal slot (barSlot.ts), so a trip without Convert or
          Phrases has fewer, wider ones */}
      <div className="wander-bar-row">
        {shownTabs.map((tab) => {
          const isActive = tab.path === "__scout__"
            ? scoutOpen
            : scoutOpen
            ? false
            : tab.path === "__actions__"
            ? actionsOpen
            // (Home stays lit under its to-dos: the bar has no to-dos tab to light instead, and with none lit, Scout's
            // ink capsule read as the chosen tab — Ken's screenshot of a reminder's to-dos, Dec 12 2026)
            : tab.path === "/"
            ? location.pathname === "/"
            : tab.path === "__today__"
            ? location.pathname === todayAt
            // (a summary of the trip is written from the notes, and its way in is on Notes: Notes stays lit there, so
            // Scout's ink is never read as the chosen tab, Batch 260's reader)
            : tab.path === "/notes" && (location.pathname === "/summaries" || location.pathname.startsWith("/summaries/"))
            ? true
            // (the tab's own screen or one under it — "/ideas-for-wander" isn't Maybes' "/ideas"; verify62)
            : location.pathname === tab.path || location.pathname.startsWith(`${tab.path}/`);

          return (
            <button
              key={tab.path}
              data-tour={tab.label}
              aria-current={isActive ? "page" : undefined}
              onClick={() => {
                if (tab.path === "__today__") {
                  navigate(todayPath());
                } else if (tab.path === "__scout__") {
                  window.dispatchEvent(new CustomEvent("wander-open-chat", { detail: {} }));
                } else if (tab.path === "__actions__") {
                  // Actions opens over Home — from any screen, go Home and open it there
                  if (location.pathname === "/") window.dispatchEvent(new Event("wander-open-actions"));
                  else navigate("/", { state: { openActions: true } });
                } else if (tab.path === "/" && location.pathname === "/") {
                  // Already Home: the tab still does something — it closes Actions (or Scout) over it
                  window.dispatchEvent(new Event("wander-close-actions"));
                  window.dispatchEvent(new Event("wander-close-chat"));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                } else {
                  navigate(tab.path);
                }
              }}
              // Equal slots share the width — at Safari's larger zoom, 64-point tabs pushed "Scout" off a small phone
              className={`${BAR_SLOT} ${barTone(isActive)} ${tab.path === "__actions__" && actionsNeedAttention ? "text-amber-600" : ""}`}
            >
              <span className={BAR_ICON}>
                {/* (the new Home, Batch 241 D3: on a trip that counts in dollars Budget's tab is the "$" always; a family's
                    initials there read as a person. A trip that counts in yen keeps its mark exactly as before 241:
                    241 round two, from the code review) */}
                {tab.path === "/money" && payNext && !dollarsAlways ? (
                  <span aria-label={`${payNext.party} pay next`} className="inline-flex"><PayNextBadge party={payNext.party} color={payNext.index >= 0 ? familyColor(payNext.index) : undefined} /></span>
                ) : tab.path === "/money" && (dollarTrip || dollarsAlways) ? (isActive ? DOLLAR_ICON_ON : DOLLAR_ICON)
                  // (the new Home, Batch 241 H1: Scout's tab is drawn dark only while its panel is open; at rest, like the
                  // other tabs, with its own speech bubble, so no screen shows two tabs chosen)
                  : tab.path === "__scout__" && START_SIMPLE ? (isActive ? tab.icon : SCOUT_AT_REST)
                  : isActive && tab.iconOn ? tab.iconOn : tab.icon}
              </span>
              {/* (Scout's word is always the darker, heavier one, with its ink capsule; on the new Home it is a tab like the
                  others, "Ask Scout", the words Home's Scout row begins with: Batch 241 H1 and H2) */}
              <span className={`${BAR_LABEL} ${tab.path === "__scout__" && !START_SIMPLE ? "font-semibold text-[#3a3128]" : barWeight(isActive)}`}>{tab.path === "__scout__" && START_SIMPLE ? SCOUT_TAB_WORDS : tab.label}</span>
              {/* Badge dot for pending sync changes on Home */}
              {tab.path === "/" && pendingChanges && pendingChanges > 0 ? (
                <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-amber-500" />
              ) : null}
              {/* Glow dot for Actions needing attention */}
              {tab.path === "__actions__" && actionsNeedAttention ? (
                <span className="absolute top-1 right-2 w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
              ) : null}
            </button>
          );
        })}
        {/* Convert, while the trip is under way or still to come (nothing once it's over) */}
        {!following && (growing ? <ConvertCard onBar={onBar("convert")} onOffered={simple.report.convert} /> : <ConvertCard />)}
        {/* The phrases at the bar's end on every screen (Ken, Oct 13: "a clear convenient but subtle way to have phrase
            button always available"); its room kept while the trip is read */}
        {!following && (growing ? <PhraseCard mode="bar" onBar={onBar("phrases")} onOffered={simple.report.phrases} /> : <PhraseCard mode="bar" />)}
        {/* More, last, while anything is off this person's bar (Batch 224) */}
        {growing && simple.more.length > 0 && <MoreButton open={moreOpen} onOpen={() => setMoreOpen(true)} rows={simple.more} />}
      </div>
      {/* The one line when a button joins the bar, above it for six seconds (Batch 224); higher on Today, over its Now button */}
      {growing && simple.said && <BarLine words={simple.said} high={location.pathname === todayAt} />}
      </div>
      {growing && moreOpen && simple.more.length > 0 && <MoreSheet rows={simple.more} onClose={() => setMoreOpen(false)} onPick={pick} />}
    </nav>
  );
}
