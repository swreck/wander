import { useState, useEffect, useRef, useMemo, type ReactNode } from "react";
import { flushSync } from "react-dom";
import TripSearch from "../components/TripSearch";
import { useCalendarWeather, skyFor, squareWeatherWords } from "../lib/calendarWeather";
import { squareNumber, usualWords, type SquareNumber } from "../lib/usualHighs";
import type { DayForecast } from "../lib/forecast";
import SkyIcon from "../components/SkyIcon";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth, viewerOf, namesAnd } from "../contexts/AuthContext";
import { api } from "../lib/api";
import CreateTrip from "../components/CreateTrip";
import { useToast } from "../contexts/ToastContext";
import { getCityPastel } from "../components/MapCanvas";
import HomeTripMap from "../components/HomeTripMap";
import { cityInTrip, cityAccent } from "../lib/cityColors";
import type { Trip, City, Day, Experience, ChangeLogEntry, Decision } from "../lib/types";
import useKeyboardShortcuts from "../hooks/useKeyboardShortcuts";
import useBackToClose from "../hooks/useBackToClose";
import { getContributorColor, getContributorInitial } from "../lib/travelerProfiles";
import ContributorView from "../components/ContributorView";
import ApprovalQueue from "../components/ApprovalQueue";
import LearningsPanel from "../components/LearningsPanel";
import ActivityFeed from "../components/ActivityFeed";
import SheetNotesCard from "../components/SheetNotesCard";
import SyncAlert from "../components/SyncAlert";
import ActionsPanel from "../components/ActionsPanel";
import FaceIdSetup from "../components/FaceIdSetup";
import { guideData, savedGuideData, planInHand, PLAN_ARRIVED } from "../lib/guideData";
import { myDays } from "../lib/planScreens";
import { cityRowFor, ownCityIds, ownTrip } from "../lib/cityFor";
import { namesInWords } from "../lib/papers";
import { finishedLastDay } from "../lib/tripPhase";
import { zoneOfLastDay, livedDay } from "../lib/dayZone";
import TripGlance from "../components/TripGlance";
import { START_SIMPLE, SIMPLE_HOME } from "../lib/startSimple";
import { rowDates } from "../lib/homeFirst";
import EveningQuestion from "../components/EveningQuestion";
import EveningNudgeOffer from "../components/EveningNudgeOffer";
import WelcomeOnce from "../components/WelcomeOnce";
import LeavingSoonCard from "../components/LeavingSoonCard";
import SafetyTipsNote from "../components/SafetyTipsNote";
import HomeLinks from "../components/HomeLinks";
import { FollowerPhotosRow } from "../components/PhotoBits";
import { guideOwnerOf } from "../lib/tellGuideOwner";
import { voiceFor } from "../lib/guideDisplay";
import { notePlanTrip, isPlanTrip } from "../lib/planTrip";
import { changeRest } from "../lib/changeWords";
import AddToHomeScreen, { isIPhoneSafari, isHomeScreenApp } from "../components/AddToHomeScreen";
import { signedInWithPasskeyHere } from "../lib/passkeys";
import IdeasLink from "../components/IdeasLink";
import WhoPaysNextLine from "../components/WhoPaysNextLine";
import { HomeTop, ScoutUnit, OfferSpot, NewHomeNote, HomeBarFade } from "../components/HomeFirst";
import { noteFirstCity } from "../lib/signInPhoto";

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";

// Module-level cache so return visits don't flash "Finding your trip..."
let _cachedTrip: Trip | null = null;
let _cachedDays: Day[] = [];
let _cachedExperiences: Experience[] = [];
// (true only while Home itself announces that the open trip changed under it: its own listener sits that one out)
let _tellingOthers = false;
/** The same contents (a fresh copy from Wander that changed nothing) */
const sameAs = (a: unknown, b: unknown) => { try { return JSON.stringify(a) === JSON.stringify(b); } catch { return false; } };

// The phone's own copy of Home from the last good load: opens Home instantly, and keeps the trip
// on screen with no signal. Labelled with whose it is, so a phone switched to another person
// never shows the previous person's trip.
const SAVED_HOME_KEY = "wander:home-copy";
/** Under the start-simple switch, the room under Home's last line (Batch 232f): with the page's own 80 pt, 8 pt more than the
 *  phone's home strip, so the last line ends about 30 pt above the bar (57 pt plus that strip) on every phone */
const FOOT_ROOM = "pb-[calc(env(safe-area-inset-bottom,0px)+8px)]";
interface SavedHome { owner: string; savedAt: string; trip: Trip; days: Day[]; allTrips: Trip[] }

function homeOwner(): string {
  try { return localStorage.getItem("wander_user") || ""; } catch { return ""; }
}

function readSavedHome(): SavedHome | null {
  try {
    const raw = localStorage.getItem(SAVED_HOME_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as SavedHome;
    return saved.owner && saved.owner === homeOwner() && saved.trip ? saved : null;
  } catch {
    return null;
  }
}

function saveHome(trip: Trip, days: Day[], allTrips: Trip[]) {
  try {
    const copy: SavedHome = { owner: homeOwner(), savedAt: new Date().toISOString(), trip, days, allTrips };
    localStorage.setItem(SAVED_HOME_KEY, JSON.stringify(copy));
  } catch { /* storage full or unavailable — the live load still works */ }
}

function savedAtWords(iso: string) {
  const d = new Date(iso);
  const sameDay = d.toDateString() === new Date().toDateString();
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return sameDay ? `today at ${time}` : `${d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} at ${time}`;
}

/** What a person who was only ever invited reads when they are on no trip (Batch 232r PART TWO) */
const NO_TRIP_INVITED = {
  head: "You're not on a trip in Wander right now.",
  line: "Whoever planned your trip can add you back. When they do, it opens here.",
  button: "Look again",
};

export default function TripOverview() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const [savedHome] = useState(() => (_cachedTrip ? null : readSavedHome()));
  const [trip, setTrip] = useState<Trip | null>(_cachedTrip || savedHome?.trip || null);
  const [allTrips, setAllTrips] = useState<Trip[]>(savedHome?.allTrips || []);
  const [days, setDays] = useState<Day[]>(_cachedTrip ? _cachedDays : savedHome?.days || []);
  // (counts up only when a fresh copy of the trip changes which days are yours: the calendar below reads the phone's copy)
  const [, setOwnDaysSeen] = useState(0);
  const [experiences, setExperiences] = useState<Experience[]>(_cachedExperiences);
  const [loading, setLoading] = useState(!_cachedTrip && !savedHome);
  const [showCreate, setShowCreate] = useState(false);
  // When the last load couldn't reach Wander: the saved copy's time, "never" if there's no copy, null when fine
  const [unreachableSince, setUnreachableSince] = useState<string | null>(null);
  const [editingTrip, setEditingTrip] = useState(false);
  const [editName, setEditName] = useState("");
  const [editTagline, setEditTagline] = useState("");
  const [recentActivity, setRecentActivity] = useState<ChangeLogEntry[]>([]);
  const [showTripSwitcher, setShowTripSwitcher] = useState(false);
  const [savingTrip, setSavingTrip] = useState(false);
  const [contributorViewCode, setContributorViewCode] = useState<string | null>(null);
  const [pendingApprovals, setPendingApprovals] = useState(0);
  const [showApprovals, setShowApprovals] = useState(false);
  const [showLearnings, setShowLearnings] = useState(false);
  const [showActions, setShowActions] = useState(false);
  // Search the trip (components/TripSearch; Ken, Dec 12 2026)
  const [showSearch, setShowSearch] = useState(false);
  // The phone's Back closes these panels instead of leaving Wander
  useBackToClose(showTripSwitcher, () => setShowTripSwitcher(false));
  useBackToClose(showActions, () => setShowActions(false));
  const [openDecisions, setOpenDecisions] = useState<Decision[]>([]);

  const isPlanner = user?.role === "planner";
  // Following from home (Batch 220): Home is the followed person's, less what belongs to the people on the trip
  const fromHome = !!user?.follows;
  // Home shows what's next first (Batch 224, behind the start-simple switch; off in production). Someone following from
  // home keeps the Home Batch 220 gave them.
  const simple = START_SIMPLE && !fromHome;
  const followed = namesAnd(user?.followsNames?.length ? user.followsNames : user?.follows ? [user.follows] : []);

  useKeyboardShortcuts();

  // Listen for bottom nav actions trigger (on Home), or arrive from another tab asking for it
  useEffect(() => {
    const handler = () => setShowActions(true);
    const close = () => setShowActions(false);
    window.addEventListener("wander-open-actions", handler);
    window.addEventListener("wander-close-actions", close);
    if ((location.state as { openActions?: boolean } | null)?.openActions) {
      setShowActions(true);
      navigate(".", { replace: true, state: null });
    }
    return () => { window.removeEventListener("wander-open-actions", handler); window.removeEventListener("wander-close-actions", close); };
  }, []);
  // A to-do's reminder, tapped on the lock screen, opens the to-dos (backend services/todoReminders.ts)
  useEffect(() => {
    if (new URLSearchParams(location.search).get("actions") !== "open") return;
    setShowActions(true);
    navigate(".", { replace: true, state: null });
  }, [location.search]);

  // Tell the tab bar when Actions is open, so Actions (not Home) is highlighted
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("wander:actions-panel", { detail: { open: showActions } }));
    return () => { window.dispatchEvent(new CustomEvent("wander:actions-panel", { detail: { open: false } })); };
  }, [showActions]);

  // Signal to BottomNav whether actions need attention
  useEffect(() => {
    const needsInput = openDecisions.filter(dec => !dec.votes.some(v => v.userCode === user?.code)).length > 0;
    (window as any).__actionsNeedAttention = needsInput;
    window.dispatchEvent(new CustomEvent("wander:actions-attention", { detail: { needsAttention: needsInput } }));
  }, [openDecisions, user?.code]);

  async function loadTrips(silent = false) {
    if (!silent) setLoading(true);
    let active: Trip | null;
    let all: Trip[];
    try {
      [active, all] = await Promise.all([
        api.get<Trip | null>("/trips/active"),
        api.get<Trip[]>("/trips"),
      ]);
      setUnreachableSince(null);
      // (which trips are built from a plan: remembered before anything is drawn from them — S2d)
      for (const t of [active, ...all]) if (t) notePlanTrip(t.id, t.plan);
    } catch {
      // No signal (or the server didn't answer). Never conclude "no trip" from a failed request:
      // show the copy this phone kept from its last good load, and say so.
      const saved = readSavedHome();
      if (saved) {
        setTrip(saved.trip); _cachedTrip = saved.trip;
        setDays(saved.days); _cachedDays = saved.days;
        setAllTrips(saved.allTrips);
        setUnreachableSince(saved.savedAt);
      } else {
        setUnreachableSince("never");
      }
      setLoading(false);
      return;
    }
    try {

      // The trip shown is this person's own current trip, as Wander keeps it for them (Nov 16 2026). Opening the app
      // never switches a trip: it used to pick the trip with the newest Guide copy and switch all of Wander to it, for
      // everyone. Every other screen reads this phone's note of the current trip, kept equal to it here.
      const effectiveActive = active;
      let noteChanged = false;
      try {
        const noted = localStorage.getItem("wander:last-trip-id");
        if (active) localStorage.setItem("wander:last-trip-id", active.id);
        else localStorage.removeItem("wander:last-trip-id");
        noteChanged = noted !== (active ? active.id : null);
      } catch { /* storage unavailable */ }
      // The note just changed under everything that reads it: the trip was chosen on another phone or a Mac, or this
      // phone has just signed in. The bar (Convert, Phrases, who pays next) and Scout had read the old note and kept the
      // old trip until the next screen, so they're told, exactly as after a switch from the trip menu here (Nov 22 2026:
      // December on screen with no Convert; Japan on screen with December's). Home is already loading: it doesn't again.
      if (noteChanged) {
        _tellingOthers = true;
        try {
          window.dispatchEvent(new CustomEvent("wander:data-changed"));
          window.dispatchEvent(new CustomEvent("wander:trip-switched"));
        } finally { _tellingOthers = false; }
      }

      // A fresh copy the same as the one shown is not swapped in — nothing on Home is redrawn for it (Ken, Oct 9: "there
      // is almost never a change in those items"; Oct 10 audit: each identical copy had the map's layout worked out again)
      const keptTrip = sameAs(_cachedTrip, effectiveActive) ? _cachedTrip : effectiveActive;
      setTrip(keptTrip);
      _cachedTrip = keptTrip;
      setAllTrips((prev) => (sameAs(prev, all) ? prev : all));
      if (!effectiveActive) { setShowCreate(true); }
      else {
        // Fetch the Guide's day-by-day items now, so tapping a day opens at once
        // (a first open has no copy on the phone yet: when the fresh one says your days differ, the calendar is drawn again)
        // (…or when there was no copy at all: each square's own city comes from it too, lib/cityFor; Batch 155)
        const hadCopy = !!savedGuideData(effectiveActive.id);
        const mineBefore = JSON.stringify(savedGuideData(effectiveActive.id)?.status?.mine ?? null);
        guideData(effectiveActive.id)
          .then((g) => { if (!hadCopy || JSON.stringify(g.status?.mine ?? null) !== mineBefore) setOwnDaysSeen((n) => n + 1); })
          .catch(() => { /* the Day screen will retry and explain */ });
        const [d, e] = await Promise.all([
          api.get<Day[]>(`/days/trip/${effectiveActive.id}`),
          api.get<Experience[]>(`/experiences/trip/${effectiveActive.id}`),
        ]);
        const keptDays = sameAs(_cachedDays, d) ? _cachedDays : d;
        setDays(keptDays); _cachedDays = keptDays;
        const keptIdeas = sameAs(_cachedExperiences, e) ? _cachedExperiences : e;
        setExperiences(keptIdeas); _cachedExperiences = keptIdeas;
        saveHome(effectiveActive, d, all);
        // Home is drawn now: the trip and its days are here. The three lines below fill in after, side by side
        // (Nov 21 2026: they were asked one after another before Home showed at all, about 0.9 s of a 4 s trip switch)
        setLoading(false);
        await Promise.all([
          api.get<{ logs: ChangeLogEntry[]; total: number }>(`/change-logs/trip/${effectiveActive.id}?limit=50`).then(({ logs }) => {
            const latest = logs.slice(0, 5);
            setRecentActivity((prev) => (sameAs(prev, latest) ? prev : latest));
            // (A first-visit overlay — "X has already started the itinerary… everyone will see your
            // changes" — was removed: it covered Home on first open and wasn't true; the plan is Larisa's Guide.)
          }).catch(() => { /* ignore */ }),
          // pending approvals count for planners
          api.get<{ count: number }>(`/approvals/${effectiveActive.id}/pending`).then(({ count }) => setPendingApprovals(count)).catch(() => { /* ignore */ }),
          // open decisions for the nudge
          api.get<Decision[]>(`/decisions/trip/${effectiveActive.id}`).then((decs) => setOpenDecisions(decs.filter((d) => d.status === "open"))).catch(() => { /* ignore */ }),
        ]);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // First load shows spinner; subsequent navigations reuse cached data
    if (trip) loadTrips(true);
    else loadTrips();
  }, []);

  useEffect(() => {
    const handler = () => { if (!_tellingOthers) loadTrips(true); };
    window.addEventListener("wander:data-changed", handler);
    return () => window.removeEventListener("wander:data-changed", handler);
  }, []);
  // The plan reached a phone that had been refused it (lib/guideData asks again by itself): the heading, its dates and the
  // calendar become the person's own, with no reload and no tap (Batch 232p)
  useEffect(() => {
    const came = () => setOwnDaysSeen((n) => n + 1);
    window.addEventListener(PLAN_ARRIVED, came);
    return () => window.removeEventListener(PLAN_ARRIVED, came);
  }, []);

  async function handleSaveTrip() {
    if (!trip) return;
    setSavingTrip(true);
    try {
      await api.patch(`/trips/${trip.id}`, {
        name: editName,
        tagline: editTagline || null,
      });
      setEditingTrip(false);
      showToast("Got it");
      loadTrips();
    } catch {
      showToast("Couldn't save — check your connection and try again", "error");
    } finally {
      setSavingTrip(false);
    }
  }

  function formatDate(d: string) {
    return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  }
  /** "Oct 5–29, 2026" (or "Oct 25 – Nov 2, 2026" across months) */
  function shortRange(a: string, b: string) {
    const o = { timeZone: "UTC" } as const;
    const s = new Date(a), e = new Date(b);
    const sm = s.toLocaleDateString("en-US", { month: "short", ...o }), em = e.toLocaleDateString("en-US", { month: "short", ...o });
    return sm === em
      ? `${sm} ${s.getUTCDate()}–${e.getUTCDate()}, ${e.getUTCFullYear()}`
      : `${sm} ${s.getUTCDate()} – ${em} ${e.getUTCDate()}, ${e.getUTCFullYear()}`;
  }

  function nights(arrival: string | null, departure: string | null): number {
    if (!arrival || !departure) return 0;
    return Math.round((new Date(departure).getTime() - new Date(arrival).getTime()) / 86400000);
  }

  // Backroads days: days with dayType "guided" (set during import)
  // NOTE: useMemo must be called before any early returns to maintain hook order
  const backroadsDays = useMemo(() => {
    if (!trip) return new Set<string>();
    const set = new Set<string>();
    for (const day of trip.days) {
      if (day.dayType === "guided") set.add(day.id);
    }
    return set;
  }, [trip]);

  // Derive visit order from the actual day sequence (not city arrivalDates).
  // Walk through days sorted by date. Each time the city changes, that's a new visit.
  // This correctly handles return visits (e.g., Kyoto Oct 5-7 then Kyoto Oct 20-23 = visits 2 and 8).
  // NOTE: useMemo must be called before any early returns to maintain hook order
  const cities = trip?.cities || [];
  // The map is the trip's country — the city you fly from (San Francisco) would shrink Japan to a speck (Oct 1 2026)
  // (a trip built from a plan goes to several countries, and every one of its cities is on the map: Nov 17 2026)
  const planTrip = !!trip && isPlanTrip(trip.id);
  const inTripCountry = (c: City) => cityInTrip(c, cities, planTrip);
  const cityMarkers = useMemo(() => {
    if (!cities.length || !days.length) return [];
    const sortedDays = [...days].sort((a, b) =>
      new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    // Build visit sequence: each city transition = new visit number
    const visits: { cityId: string; visitNumber: number }[] = [];
    let lastCityId: string | null = null;
    let visitCount = 0;
    // (only cities the map shows are counted — numbers run 1, 2, 3… with no gaps for the city you fly from or one whose
    // place isn't confirmed; Oct 1 2026)
    const onMap = (id: string) => { const c = cities.find((x) => x.id === id); return !!c && !!c.latitude && !!c.longitude && !c.hidden && inTripCountry(c); };
    for (const day of sortedDays) {
      if (day.cityId && day.cityId !== lastCityId && onMap(day.cityId)) {
        visitCount++;
        visits.push({ cityId: day.cityId, visitNumber: visitCount });
        lastCityId = day.cityId;
      }
    }

    // Group by city: collect all visit numbers for each city
    const cityMap = new Map<string, { city: City; visitNumbers: number[] }>();
    for (const { cityId, visitNumber } of visits) {
      const city = cities.find((c) => c.id === cityId);
      if (!city || !city.latitude || !city.longitude || city.hidden || !inTripCountry(city)) continue;
      const existing = cityMap.get(cityId);
      if (existing) {
        existing.visitNumbers.push(visitNumber);
      } else {
        cityMap.set(cityId, { city, visitNumbers: [visitNumber] });
      }
    }
    return Array.from(cityMap.values());
  }, [days, cities]);
  // (the trip's first city, for the photo behind the sign-in screen: lib/signInPhoto, Batch 232q)
  const firstCityId = cityMarkers[0]?.city.id;
  useEffect(() => { noteFirstCity(firstCityId); }, [firstCityId]);

  // Face ID set up on this phone (now or before) → the Home Screen step can follow
  const [faceIdHere, setFaceIdHere] = useState(signedInWithPasskeyHere);
  // In iPhone Safari (not the Home Screen app): where someone new sets up this phone
  const [settingUpHere] = useState(() => isIPhoneSafari() && !isHomeScreenApp());
  useEffect(() => {
    const on = () => setFaceIdHere(true);
    window.addEventListener("wander:faceid-ready", on);
    return () => window.removeEventListener("wander:faceid-ready", on);
  }, []);

  // Unlocking the phone in the morning redraws Home, so the calendar rings today — not yesterday
  const [, setWakeTick] = useState(0);
  useEffect(() => {
    const bump = () => { if (document.visibilityState === "visible") setWakeTick((n) => n + 1); };
    document.addEventListener("visibilitychange", bump);
    window.addEventListener("focus", bump);
    const every = setInterval(() => setWakeTick((n) => n + 1), 60000);
    return () => { document.removeEventListener("visibilitychange", bump); window.removeEventListener("focus", bump); clearInterval(every); };
  }, []);

  // Coming back to Home (Back from a day) lands where you left it: App.tsx's ScrollKeeper does that for every screen.

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-[#6b5d4a] bg-[#faf8f5]">
        Finding your trip...
      </div>
    );
  }

  // Couldn't reach Wander and there's no copy on this phone yet: say so — never offer a new trip
  if (!trip && unreachableSince) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#faf8f5] p-6 text-center">
        <p className="text-base text-[#3a3128] mb-1">Wander can't reach the trip right now.</p>
        <p className="text-sm text-[#6b5d4a] mb-5">It looks like there's no signal. Once this phone has opened the trip with a signal, it keeps a copy for times like this.</p>
        <button onClick={() => loadTrips()} className="min-h-[44px] px-5 rounded-xl bg-[#514636] text-white text-sm">Try again</button>
      </div>
    );
  }

  // A person who was only ever invited and is on no trip now (taken off it, or their account's row is gone): plain words,
  // never the screen for making a trip, which asked them for a PDF. Batch 232r PART TWO; the server tells (invitedNoTrip)
  if (!showCreate && !trip && allTrips.length === 0 && user?.invitedNoTrip) {
    return (
      <div data-no-trip-invited className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#faf8f5] p-6 text-center">
        <p className="text-base text-[#3a3128] mb-1">{NO_TRIP_INVITED.head}</p>
        <p className="text-sm text-[#6b5d4a] mb-5">{NO_TRIP_INVITED.line}</p>
        <button onClick={() => loadTrips()} className="min-h-[44px] px-5 rounded-xl bg-[#514636] text-white text-sm">{NO_TRIP_INVITED.button}</button>
      </div>
    );
  }

  if (showCreate || (!trip && allTrips.length === 0)) {
    return (
      <CreateTrip
        onCreated={() => { setShowCreate(false); loadTrips(); }}
        existingTrips={allTrips}
        onSwitchTrip={async (tripId) => {
          try {
            notePlanTrip(tripId, (await api.post<Trip>(`/trips/${tripId}/activate`, {}))?.plan);
            localStorage.setItem("wander:last-trip-id", tripId);
            setShowCreate(false);
            setLoading(true); // (the event below loads the trip, once)
            window.dispatchEvent(new CustomEvent("wander:data-changed"));
            window.dispatchEvent(new CustomEvent("wander:trip-switched"));
          } catch {
            showToast("Couldn't switch — check your connection and try again", "error");
          }
        }}
      />
    );
  }

  // Active trip failed to load but trips exist — show trip switcher
  if (!trip && allTrips.length > 0) {
    return (
      <CreateTrip
        onCreated={() => { loadTrips(); }}
        existingTrips={allTrips}
        onSwitchTrip={async (tripId) => {
          try {
            notePlanTrip(tripId, (await api.post<Trip>(`/trips/${tripId}/activate`, {}))?.plan);
            localStorage.setItem("wander:last-trip-id", tripId);
            setLoading(true); // (the event below loads the trip, once)
            window.dispatchEvent(new CustomEvent("wander:data-changed"));
            window.dispatchEvent(new CustomEvent("wander:trip-switched"));
          } catch {
            showToast("Couldn't switch — check your connection and try again", "error");
          }
        }}
      />
    );
  }

  async function handleSwitchTrip(tripId: string) {
    try {
      notePlanTrip(tripId, (await api.post<Trip>(`/trips/${tripId}/activate`, {}))?.plan);
      localStorage.setItem("wander:last-trip-id", tripId);
      setShowTripSwitcher(false);
      const switched = allTrips.find(t => t.id === tripId);
      showToast(switched?.name || "Switched");
      // Home's own listener for the event below loads the new trip; it ends the wait set here (Nov 21 2026: Home also
      // called loadTrips itself, so every call was made twice during a switch)
      setLoading(true);
      // Notify ChatOverlay to update its trip context
      window.dispatchEvent(new CustomEvent("wander:data-changed"));
      // (and the sign-in's role, which is this person's role on their current trip — a planner on one trip may be a
      // traveler on another)
      window.dispatchEvent(new CustomEvent("wander:trip-switched"));
    } catch {
      showToast("Couldn't switch — check your connection and try again", "error");
    }
  }

  const archivedTrips = allTrips.filter((t) => t.status === "archived");
  // Always show trip switcher — "Plan a new trip" inside is the planner-gated action
  const showSwitcherArrow = true;
  // The trip menu lists the trips this person is on (GET /trips is only theirs), except ones set aside — April's
  // placeholders (Nov 16 2026: it listed only trips read from Larisa's Guide, so a trip from another source vanished)
  const menuTrips = allTrips.filter((t) => t.id === trip?.id || t.status !== "archived");
  const selectedPerDay: Record<string, number> = {};
  const possiblePerCity: Record<string, number> = {};
  for (const exp of experiences) {
    if (exp.removedAt) continue; // taken off the Maybes list
    if (exp.state === "selected" && exp.dayId) {
      selectedPerDay[exp.dayId] = (selectedPerDay[exp.dayId] || 0) + 1;
    }
    if (exp.state === "possible") {
      possiblePerCity[exp.cityId] = (possiblePerCity[exp.cityId] || 0) + 1;
    }
  }

  // The cities the Home map shows: located, in the trip's country (not the city you fly from), not hidden
  const mapCities = cities.filter((c) => c.latitude && c.longitude && !c.hidden && inTripCountry(c));
  const hasMap = API_KEY && cityMarkers.length > 0;
  // The heading is this person's own trip (Batch 162, Dec 9 2026; Ken, Dec 8: "only countries the person visits"): someone
  // home before Japan reads "Vietnam and Cambodia" over their own days. Ken and Larisa, and everyone on her Guide's trip,
  // read the trip's name and dates. The trip menu's row says the same (the walk of Batch 162: under a Home that read
  // "Vietnam and Cambodia", joining in 16 days, the menu read "Vietnam, Cambodia and Japan · Showing · starts in 5 days").
  const ownHeading = trip ? ownTrip(savedGuideData(trip.id), viewerOf(user)) : null;
  const tripTitle = ownHeading?.countries ? namesInWords(ownHeading.countries) : trip?.name;
  // (the new Home's top is two rows, the same for a planner and for everyone else: components/HomeTop, Batch 236 A. It
  // replaced Batch 232l-2's dates at the left of the row of controls)
  // The person's own plan is on this phone (Batch 232p). Until it is, nothing of the whole group's is shown as theirs: no
  // dates under the trip's name, no calendar (the map draws no stops: HomeTripMap; today's card says the plan hasn't
  // reached the phone: TripGlance). Reader-13, Batch 232o's 2a: refused, a person who joins Dec 20 and leaves Jan 1 read
  // "Dec 14 – Jan 8" and a calendar of Ho Chi Minh City and Tokyo as their trip.
  const planHere = !!trip && planInHand(trip.id);
  // (…nor the trip's name above them, which names the whole group's countries: refused, a traveler who never goes to
  // Japan read "Vietnam, Cambodia and Japan" until the plan came. Reader-14, Batch 232p's 1d. The line keeps its height,
  // so nothing moves when the plan comes. The trips menu's arrow comes with it: alone, a "▾" over nothing read as
  // something broken)
  const headingTitle = planHere ? tripTitle : null;

  return (
    <div className="min-h-screen bg-[#faf8f5] pb-20">
      {/* Trip switcher bottom sheet */}
      {showTripSwitcher && (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/20 backdrop-blur-sm"
          onClick={() => setShowTripSwitcher(false)}>
          <div
            className="w-full sm:max-w-md sm:mx-4 bg-white rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[60vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
            style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 16px)" }}
          >
            <div className="px-4 pt-4 pb-2 border-b border-[#f0ece5] flex items-center justify-between">
              <h3 className="text-sm font-medium text-[#3a3128]">Your Trips</h3>
              <button onClick={() => setShowTripSwitcher(false)} aria-label="Close" className="min-h-[44px] min-w-[44px] text-[#6b5d4a] hover:text-[#6b5d4a] text-lg">&times;</button>
            </div>
            {/* All trips — sorted by last opened */}
            <TripSwitcherList
              trips={menuTrips}
              currentTripId={trip.id}
              onSwitch={handleSwitchTrip}
              onRename={(id, newName) => {
                setAllTrips(prev => prev.map(t => t.id === id ? { ...t, name: newName } : t));
                if (trip && trip.id === id) setTrip({ ...trip, name: newName });
              }}
            />
          </div>
        </div>
      )}

      {/* Hero map */}
      {hasMap && (
        // (the new Home: the map in a layer of its own, so the top's search and gear, 4 pt over its foot, are above it;
        // components/HomeFirst HomeTop, round three)
        <div className={simple ? "relative isolate" : undefined}>
          {/* The trip's cities in order; a tap opens a city's first day (charm item C1). Under the start-simple switch it
              stays the first thing on Home, 180 pt tall (Batch 232j; Ken, Dec 20 2026: "such a beautiful trip overview. It's
              hard for me to do anything that makes it secondary"), and design B keeps its 150 pt */}
          <HomeTripMap tripId={trip.id} cities={mapCities} allCities={cities} days={days}
            onOpenDay={(d) => navigate(`/day/${d}`)} capHeight={simple ? (SIMPLE_HOME === "B" ? 150 : 180) : undefined} />
          {/* The trip's name, below the map — over it, it hid the map's lower part and Google's logo and credit */}
          {/* (the new Home's name and dates are the small second row of its top, components/HomeTop; Batch 236 A) */}
          {simple ? null : <div className="px-4 pt-3">
            <div className="max-w-2xl mx-auto">
              <button
                onClick={() => showSwitcherArrow && setShowTripSwitcher(true)}
                className="text-left group min-h-[44px]"
              >
                <h1 className="text-2xl font-light text-[#3a3128] inline">
                  {headingTitle ?? "\u00a0"}
                </h1>
                {showSwitcherArrow && !!headingTitle && (
                  <span className="ml-2 text-[#6b5d4a] group-hover:text-[#514636] transition-colors text-base">&#9662;</span>
                )}
              </button>
              {/* (no line under the name: Ken, Dec 5 2026, on "The plan Larisa and Ken are building": "get rid of the
                  line… It's time to start looking at Wander as it will be used." The trip picker still names the source.) */}
              <p className="text-sm text-[#6b5d4a] mt-1">
                {/* Just the trip's dates: the Today card says where each person is in it (Julie's trip
                    starts later than Ken's; a "Day 12 of 25" count was wrong for her and went stale overnight) */}
                {/* (the line keeps its height while the plan isn't here, so nothing moves when the dates come; Batch 232p) */}
                {!planHere ? " " : trip.startDate && trip.endDate ? (
                  <>{formatDate(ownHeading?.dates?.from || trip.startDate)} — {formatDate(ownHeading?.dates?.to || trip.endDate)}</>
                ) : (
                  <span>{days.length} days planned · Dates TBD</span>
                )}
              </p>
              {/* A stop the map can't show, said plainly — Shirakabeso was simply missing while the calendar showed it
                  (tester t2) */}
              {cities.filter((c) => !c.hidden && inTripCountry(c) && (!c.latitude || !c.longitude) && days.some((d) => d.cityId === c.id)).map((c) => {
                const ds = days.filter((d) => d.cityId === c.id).map((d) => d.date.slice(0, 10)).sort();
                const fmt = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
                return (
                  <p key={c.id} className="text-xs text-[#6b5d4a] mt-1">
                    {c.name} ({fmt(ds[0])}{ds.length > 1 ? `–${fmt(ds[ds.length - 1]).replace(/^[A-Za-z]+ /, "")}` : ""}) isn't on the map — Wander doesn't know exactly where it is yet.
                  </p>
                );
              })}
            </div>
          </div>}
        </div>
      )}

      {/* (a traveler's first screen under the start-simple switch: its top's first row starts at the map's foot, its 44 pt
          leaving 8 above the greeting's words; Batch 236 round two, 4 pt in A, 12 pt in Batch 232) */}
      {/* (and under it, Batch 232f, the foot: the page's last line ends a little above the bar on every phone, FOOT_ROOM; the
          switch's bar has Scout in it, so no bubble floats there. 144 pt under it read as about 150 pt of empty page) */}
      <div className={simple ? `max-w-2xl mx-auto px-4 pt-0 ${FOOT_ROOM}` : "max-w-2xl mx-auto px-4 pt-6 pb-36"}>{/* room at the bottom so nothing ends under the tab bar or Scout's bubble */}
        {/* Header and controls in one row, so Today starts near the top (delight audit: the trip's name, its source and
            its dates took a third of a small screen before Today; the designer and Andy both flagged it) */}
        {/* The day's weather and "Go to today ›", one line under the trip's dates — filled by the Today card
            (TripGlance → TodayWeather), only on the days it shows (Ken, Oct 13) */}
        <div data-today-weather-slot />
        {/* (the older Home's and a follower's row of controls; the new Home's top is components/HomeTop, below, Batch 236 A) */}
        {simple ? null : <div className="flex items-center gap-1 mb-3">
          {!hasMap && (
            <button
              onClick={() => showSwitcherArrow && setShowTripSwitcher(true)}
              className="text-left group min-h-[44px] mr-auto min-w-0"
            >
              <h1 className="text-lg font-normal text-[#3a3128] inline">{headingTitle ?? "\u00a0"}</h1>
              {showSwitcherArrow && !!headingTitle && (
                <span className="ml-1 text-[#6b5d4a] group-hover:text-[#514636] transition-colors text-sm">&#9662;</span>
              )}
              <span className="block text-xs text-[#6b5d4a]">
                {!planHere ? " " : trip.startDate && trip.endDate ? shortRange(ownHeading?.dates?.from || trip.startDate, ownHeading?.dates?.to || trip.endDate) : `${days.length} days planned · Dates TBD`}
              </span>
            </button>
          )}
          {hasMap && <span className="mr-auto" />}
          {/* Search the trip: opened and its box focused in the same tap, so the iPhone's keyboard comes up with it */}
          <button
            onClick={() => { flushSync(() => setShowSearch(true)); document.getElementById("trip-search-input")?.focus(); }}
            className="text-[#6b5d4a] hover:text-[#3a3128] transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Search the trip"
            data-search-open
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          </button>
          {!fromHome && (<>
          <button
            onClick={() => navigate("/guide")}
            className="text-sm text-[#6b5d4a] hover:text-[#3a3128] transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="How Wander works"
          >
            <span className="w-6 h-6 rounded-full border border-[#c8bba8] flex items-center justify-center text-xs">?</span>
          </button>
          {/* Ideas for Wander — Ken and Andy only (components/IdeasLink.tsx) */}
          <IdeasLink tripId={trip?.id} />
          {/* (on the new Home it is the list's last row, for a planner too: Batch 236 A) */}
          <button
            onClick={() => navigate("/history")}
            className={START_SIMPLE ? "text-sm text-[#6b5d4a] hover:text-[#6b5d4a] transition-colors px-2 py-2.5 min-h-[44px] flex items-center whitespace-nowrap" : "text-sm text-[#6b5d4a] hover:text-[#6b5d4a] transition-colors px-2 py-2.5 min-h-[44px] flex items-center"}
          >
            {/* (one name for it, Batch 230; "What changed", on one line, Batch 231) */}
            {START_SIMPLE ? "What changed" : "History"}
          </button>
          </>)}
          <button
            onClick={() => navigate("/settings")}
            className="text-[#6b5d4a] hover:text-[#6b5d4a] transition-colors p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Settings"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.32 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
            </svg>
          </button>
          {isPlanner && pendingApprovals > 0 && (
            <button
              onClick={() => setShowApprovals(true)}
              className="text-xs bg-[#514636] text-white px-2.5 py-2 rounded-full hover:bg-[#3a3128] transition-colors min-h-[44px] flex items-center"
            >
              {pendingApprovals} to review
            </button>
          )}
          
          <button onClick={() => navigate(fromHome ? "/settings" : "/profile")} className="text-sm text-[#6b5d4a] hover:text-[#514636] transition-colors underline decoration-dotted underline-offset-2 px-1 py-2.5 min-h-[44px] min-w-[44px] justify-center flex items-center">{user?.displayName}</button>
          {/* (no ☑ here — the Actions tab below opens the same list; delight audit: an unlabelled second way in) */}
        </div>}

        {/* Edit trip form */}
        {editingTrip && (
          <div className="mb-6 p-4 bg-white rounded-lg border border-[#e0d8cc] space-y-2">
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full text-lg font-light text-[#3a3128] border-b border-[#e0d8cc]
                         focus:outline-none focus:border-[#a89880] bg-transparent"
            />
            <input
              type="text"
              value={editTagline}
              onChange={(e) => setEditTagline(e.target.value)}
              placeholder="Trip tagline"
              className="w-full text-sm text-[#6b5d4a] border-b border-[#e0d8cc]
                         focus:outline-none focus:border-[#a89880] bg-transparent placeholder-[#c8bba8]"
            />
            <p className="text-sm text-[#6b5d4a]">
              Dates are set automatically from your city schedules
            </p>
            <div className="flex gap-2">
              <button onClick={handleSaveTrip} disabled={savingTrip}
                className="px-3 py-1 text-xs bg-[#514636] text-white rounded hover:bg-[#3a3128] disabled:opacity-40">
                {savingTrip ? "Saving..." : "Save"}
              </button>
              <button onClick={() => setEditingTrip(false)}
                className="px-3 py-1 text-sm text-[#6b5d4a] hover:text-[#3a3128]">
                Cancel
              </button>
            </div>
          </div>
        )}


        {/* Sync alert — planner-only, shows conflicts/errors with PWA badge */}
        <SyncAlert />

        {/* Actions panel (full screen overlay) — subtitle reads sync source from tagline */}
        {showSearch && trip && <TripSearch tripId={trip.id} onClose={() => setShowSearch(false)} onTodos={() => setShowActions(true)} />}
        {showActions && <ActionsPanel tripId={trip.id} onClose={() => { setShowActions(false); window.dispatchEvent(new Event("wander:actions-changed")); }} decisions={openDecisions} userCode={user?.code || ""} onNavigate={(path) => { setShowActions(false); navigate(path); }} syncSourceName={trip.tagline?.match(/^Synced with (.+?)(?:\s*·.*)?$/)?.[1]} />}

        {/* Decisions moved to Actions panel — overview stays clean */}

        {/* [REMOVED: decision nudge cards — they now live in the Actions panel] */}
        {false && openDecisions.length > 0 && (
          <div className="mb-4 space-y-2">
            {openDecisions.map((dec) => {
              const myVote = dec.votes.find((v) => v.userCode === user?.code);
              const totalVotes = new Set(dec.votes.map((v) => v.userCode)).size;
              const totalThoughts = dec.options.reduce((s, o) => s + (o.notes?.length || 0), 0);
              return (
                <button
                  key={dec.id}
                  onClick={() => navigate(`/plan?city=${dec.cityId}`)}
                  className="w-full text-left p-3 rounded-xl border border-amber-200 bg-amber-50/50 hover:bg-amber-50 transition-colors"
                >
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-amber-600 text-sm">●</span>
                    <span className="text-sm font-medium text-[#3a3128]">{dec.title}</span>
                  </div>
                  <div className="text-xs text-[#6b5d4a] ml-5">
                    {dec.options.length} option{dec.options.length !== 1 ? "s" : ""}
                    {totalVotes > 0 && ` · ${totalVotes} weighing in`}
                    {totalThoughts > 0 && ` · ${totalThoughts} thought${totalThoughts !== 1 ? "s" : ""} shared`}
                    {myVote ? "" : " — your turn?"}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* What the Guide says matters now — today, tomorrow, deadlines (or the start / welcome home) */}
        {unreachableSince && unreachableSince !== "never" && (
          <p className="mb-3 text-sm text-[#6b5d4a] bg-white/70 border border-[#e0d8cc] rounded-lg px-3 py-2" role="status">
            No signal — showing what this phone saved {savedAtWords(unreachableSince)}.
          </p>
        )}
        {/* (a traveler's first screen under the start-simple switch, Batch 232: the tour's offer, Face ID's card and the evening
            question draw in the one spot under Scout's card instead. Each written as a ternary on the child that was here,
            so the switch-off build is unchanged) */}
        {/* (it says "This is the plan for the trip, day by day, on your phone": it waits for the plan, Batch 232p) */}
        {simple ? null : planHere && <WelcomeOnce owner={guideOwnerOf(trip.tagline)} />}
        {/* Before Julie and Andy leave home: the days left and a fact a day (and Ken's preview of it) — not while
            someone new is setting up Face ID, the step that matters more */}
        {trip && <LeavingSoonCard tripId={trip.id} hold={settingUpHere} />}
        {/* Someone new, in iPhone Safari from their invite: Face ID first, then the Home Screen icon — at the top,
            where it can't be missed (Oct 2: Larisa's icon, added first, opened signed out with no Face ID to use; a
            Face ID key made here in Safari is the one the Home Screen app signs in with — proven on her iPhone) */}
        {simple ? null : settingUpHere && <FaceIdSetup variant="card" />}
        {simple ? null : settingUpHere && faceIdHere && <AddToHomeScreen variant="card" />}
        {/* Scout's evening question — after 6 PM on a trip day, once (Oct 1 2026) */}
        {simple ? null : !fromHome && <EveningQuestion tripId={trip?.id} className="mb-3" />}
        {/* (Batch 221: under that line, what Ken and Larisa shared, the four newest, components/PhotoBits FollowerPhotosRow;
            no row until there is one) */}
        {/* Someone following from home: whose trip this is, said once, above their day. (A traveler under the switch: the
            top's two rows, "Good morning, Andy." with search and the gear, then the trip's name and dates; Batch 236 A) */}
        {/* (and under them, Scout's one card: "Ask Scout anything about the trip" and its questions together, where Batch
            232j's row was; the "Try asking Scout" card that stood under today's card is gone. Batch 236 B) */}
        {simple ? <><NewHomeNote /><HomeBarFade />
          <HomeTop tripId={trip!.id} title={headingTitle ?? null}
            dates={planHere ? (trip.startDate && trip.endDate ? rowDates(ownHeading?.dates?.from || trip.startDate, ownHeading?.dates?.to || trip.endDate) : `${days.length} days planned · Dates TBD`) : null}
            onPicker={() => setShowTripSwitcher(true)} review={isPlanner ? pendingApprovals : 0} onReview={() => setShowApprovals(true)}
            onSearch={() => { flushSync(() => setShowSearch(true)); document.getElementById("trip-search-input")?.focus(); }}
            onSettings={() => navigate("/settings")}>
            {/* A stop the map can't show, said plainly, under the trip's name and dates (as under the older Home's) */}
            {hasMap && cities.filter((c) => !c.hidden && inTripCountry(c) && (!c.latitude || !c.longitude) && days.some((d) => d.cityId === c.id)).map((c) => {
              const ds = days.filter((d) => d.cityId === c.id).map((d) => d.date.slice(0, 10)).sort();
              const fmt = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
              return (
                <p key={c.id} className="text-xs text-[#6b5d4a] mt-1">
                  {c.name} ({fmt(ds[0])}{ds.length > 1 ? `–${fmt(ds[ds.length - 1]).replace(/^[A-Za-z]+ /, "")}` : ""}) isn't on the map — Wander doesn't know exactly where it is yet.
                </p>
              );
            })}
          </HomeTop>
          <ScoutUnit tripId={trip!.id} /></> : fromHome && <><p data-following-line className="text-sm text-[#514636] mb-3">You're following {followed} from home.</p><FollowerPhotosRow tripId={trip!.id} names={followed} /></>}
        <TripGlance tripId={trip.id} simple={simple} />
        {/* The visit's one offer under today's card, in the page's flow and never above it: the tour's offer, Face ID's card,
            the evening question, Scout's nightly ask and Scout's tips, in that order, one a visit (lib/visitAsks), none on a
            person's first visit (Batch 232, behind the start-simple switch). The day's WanderMint floats, as it does with the
            switch off (components/EggCard). (Scout's card stood between them until Batch 236 B put it at the top) */}
        {/* (the map under today's card, Batch 224's design A, is gone: one map on the page, at its top; Batch 232j. The offer
            took its place among the page's children, so the switch-off build is unchanged) */}
        {simple && <OfferSpot tripId={trip!.id}>
            <WelcomeOnce owner={guideOwnerOf(trip!.tagline)} />
            <FaceIdSetup variant="card" />
            {settingUpHere && faceIdHere && <AddToHomeScreen variant="card" />}
            {/* (the evening question and the nightly ask are decided here, in the visit's order, and stand in Scout's one card
                at the top: lib/scoutAsk, Batch 236 round three) */}
            <EveningQuestion tripId={trip!.id} className="mb-3" inScout />
            <EveningNudgeOffer className="mb-3" inScout today={trip!.startDate && trip!.endDate ? (() => {
              // (as below: the date on the trip's own clock, on the person's own days, from this phone's copy)
              const copy = savedGuideData(trip!.id);
              if (!copy) return null;
              const d = livedDay(copy.days, copy.trip.timeZone || "Asia/Tokyo").date;
              const own = myDays(copy.status?.mine, String(trip!.startDate).slice(0, 10), String(trip!.endDate).slice(0, 10));
              return d >= own.first && d < own.last ? d : null;
            })() : null} />
            {/* (no Scout tip here: Scout's one card is at this Home's top, and a second word from Scout further down the page
                read as a second Scout; Batch 236, after reader 236-A. Batch 224's tips stood last in this spot) */}
          </OfferSpot>}
        {/* Scout asks, on the next opening, whether it may ask each night (Ken, Oct 17: "Ask for notification permission
            when anyone opens next… Options: yes, no, ask me again tomorrow") — during the trip, its last day aside.
            (Below Today's card: the dark card above it filled the top half of Home; Nov 29 2026) */}
        {simple ? null : <EveningNudgeOffer className="mb-3" today={!fromHome && trip?.startDate && trip?.endDate ? (() => {
          // (the date on the trip's own clock, as the evening question reads it: on Japan's clock a "tomorrow" tapped after
          // 10 PM in Vietnam waited two days. And your own days when you're on part of the trip: the 9 PM question is sent
          // on those only, and five days before joining this asked about days that weren't yours; Nov 30 2026)
          // (a phone with no copy of the trip yet doesn't know whose days these are: it offers on a later opening, as the
          // evening question does)
          const copy = savedGuideData(trip.id);
          if (!copy) return null;
          const d = livedDay(copy.days, copy.trip.timeZone || "Asia/Tokyo").date;
          const own = myDays(copy.status?.mine, String(trip.startDate).slice(0, 10), String(trip.endDate).slice(0, 10));
          return d >= own.first && d < own.last ? d : null;
        })() : null} />}
        {/* The calendar sits just above the Budget line (Ken, Dec 3 2026: "the overview is very important, so I hate
            to see it buried"): the map and photo, then today, then the whole trip at a glance */}
        {/* Calendar / At-a-Glance toggle — after the trip too: it's how anyone finds "that place on the 16th"
            (round 9: Home after the trip had no calendar, and the Guide's note still said "the days above") */}
        {/* (only once the person's own plan is on the phone: Batch 232p, planHere above. Until then Home's list of rows
            stands alone, without the weather's and the whole trip's rows, which are the calendar's) */}
        {trip.datesKnown !== false && !planHere ? (
          <HomeLinks tripId={trip!.id} showWeather={false} showWholeTrip={false} showStory={tripUnderway(trip!)}
            onTodos={() => setShowActions(true)} budget={<WhoPaysNextLine tripId={trip!.id} />} simple={simple} />
        ) : (trip.datesKnown !== false ? (
          <HomeViewToggle
            simple={simple}
            days={days}
            finished={!!trip && !!finishedLastDay([...days.map((d) => d.date), trip.endDate], zoneOfLastDay(days, trip.endDate, savedGuideData(trip.id)?.trip.timeZone || "Asia/Tokyo"))}
            cities={trip.cities}
            ownDays={(() => {
              // Your own days, from this phone's copy of the trip's status (the same copy the line above reads): only when
              // they differ from the trip's. With the cities that are theirs: a square outside their days names a city only
              // when it is one of these (Ken, Dec 7 2026: a person not going somewhere should not see it as theirs)
              const copy = trip ? savedGuideData(trip.id) : null;
              const mine = copy?.status?.mine;
              const dates = days.map((d) => d.date.slice(0, 10)).sort();
              if (!mine || !dates.length) return null;
              const own = myDays(mine, dates[0], dates[dates.length - 1]);
              return own.first === dates[0] && own.last === dates[dates.length - 1] ? null : { first: own.first, last: own.last, cities: ownCityIds(copy, viewerOf(user), days) };
            })()}
            cityOfDay={(() => {
              // (this person's own city on each day, lib/cityFor: Dec 19–21 read "Ho Chi Minh" for all ten, though eight
              // sleep in Hanoi; Batch 155. Japan: none, and each square keeps its day's city)
              const copy = trip ? savedGuideData(trip.id) : null;
              return copy ? (date: string) => cityRowFor(copy, viewerOf(user), date) : undefined;
            })()}
            selectedPerDay={selectedPerDay}
            backroadsDays={backroadsDays}
            experiences={experiences}
            routeSegments={trip.routeSegments || []}
            accommodations={trip.accommodations || []}
            decisions={openDecisions}
            onDayClick={(cityId, dayId) => {
              // Tapping a day opens that day
              const day = dayId ? days.find((d) => d.id === dayId) : null;
              if (day) navigate(`/day/${day.date.slice(0, 10)}`);
              else navigate(`/plan?city=${cityId}`);
            }}
            onCityClick={(cityId) => navigate(`/plan?city=${cityId}`)}
            links={(show) => (
              <HomeLinks tripId={trip!.id} showWeather={show.weather} showWholeTrip={show.wholeTrip}
                showStory={tripUnderway(trip!)} onTodos={() => setShowActions(true)}
                budget={<WhoPaysNextLine tripId={trip!.id} />} simple={simple} />
            )}
          />
        ) : (
          <DatelessTripView
            cities={trip.cities}
            days={days}
            onCityClick={(cityId) => navigate(`/city/${cityId}`)}
          />
        ))}
        {/* (who pays next, the to-dos, the story so far and Ken's WanderMints: rows of Home's one list under the
            calendar, components/HomeLinks; Ken, Dec 11 2026) */}
        {trip?.datesKnown === false && (
          <HomeLinks tripId={trip!.id} showWeather={false} showWholeTrip={false} showStory={tripUnderway(trip!)}
            onTodos={() => setShowActions(true)} budget={<WhoPaysNextLine tripId={trip!.id} />} simple={simple} />
        )}
        {/* Safety tips, Japan's warning app — a quiet note for Larisa, Andy and Julie from Ken (Oct 13 2026); after
            the day's own news (Andy's "You leave tomorrow" and his flight came second when it sat above) */}
        <SafetyTipsNote />

        {/* Elsewhere, the Face ID offer sits right under Today — it only shows until it's set up or dismissed. Above
            Today it arrived a moment late and shoved the day's plan half a screen down (round 6). */}
        {simple ? null : !settingUpHere && <FaceIdSetup variant="card" />}

        {/* Larisa's original tabs — the Guide's own words, for anyone who wants the source */}
        {trip && <SheetNotesCard tripId={trip.id} />}

        {/* Activity feed — recent actions from the group (under the start-simple switch, a planner's last row of the list,
            opening in place; Batch 224) */}
        {trip && !simple && <ActivityFeed tripId={trip.id} />}
        {/* "The plan was last updated …", last on the page and small (Batch 224; TripGlance draws it here) */}
        {simple && <div data-plan-fresh-slot className="[&>p]:mt-0" />}

        {/* Past trips removed — accessible via CreateTrip screen if needed */}
      </div>

      {/* Approval Queue Panel */}
      {trip && isPlanner && (
        <ApprovalQueue
          tripId={trip.id}
          isOpen={showApprovals}
          onClose={() => setShowApprovals(false)}
          onReviewed={() => {
            loadTrips();
            setPendingApprovals((p) => Math.max(0, p - 1));
          }}
        />
      )}

      {/* Learnings Panel */}
      {trip && isPlanner && user?.travelerId && (
        <LearningsPanel
          tripId={trip.id}
          travelerId={user.travelerId}
          isOpen={showLearnings}
          onClose={() => setShowLearnings(false)}
        />
      )}
    </div>
  );
}


// ── Dateless trip view (city cards instead of calendar) ──────────

function DatelessTripView({
  cities,
  days,
  onCityClick,
}: {
  cities: City[];
  days: Day[];
  onCityClick: (cityId: string) => void;
}) {
  const visibleCities = cities.filter((c) => !c.hidden);
  const daysByCity = new Map<string, Day[]>();
  for (const d of days) {
    const arr = daysByCity.get(d.cityId) || [];
    arr.push(d);
    daysByCity.set(d.cityId, arr);
  }

  if (visibleCities.length === 0) {
    return (
      <div className="mb-6 text-center py-8">
        <p className="text-sm text-[#6b5d4a] mb-2">Your trip is a blank canvas.</p>
        <p className="text-xs text-[#6b5d4a]">Add cities below, or tell Scout what you're thinking.</p>
      </div>
    );
  }

  return (
    <section className="mb-6 space-y-2">
      <div className="text-xs text-[#6b5d4a] uppercase font-medium mb-2">Your cities</div>
      {visibleCities.map((city, i) => {
        const cityDays = daysByCity.get(city.id) || [];
        const pastel = getCityPastel(visibleCities, city.id);
        return (
          <button
            key={city.id}
            onClick={() => onCityClick(city.id)}
            className="w-full flex items-center gap-3 p-3 rounded-lg border border-[#f0ece5] bg-white hover:border-[#e0d8cc] transition-colors text-left"
          >
            <div
              className="w-2 h-8 rounded-full shrink-0"
              style={{ backgroundColor: pastel }}
            />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-[#3a3128] truncate">{city.name}</div>
              <div className="text-xs text-[#6b5d4a]">
                {cityDays.length > 0
                  ? `${cityDays.length} day${cityDays.length !== 1 ? "s" : ""}`
                  : "No days yet"
                }
                {city.country ? ` · ${city.country}` : ""}
              </div>
            </div>
            <span className="text-[#6b5d4a] text-sm">→</span>
          </button>
        );
      })}
      <p className="text-xs text-[#6b5d4a] text-center pt-2">
        When dates are ready, tell Scout: "Day 1 is December 25"
      </p>
    </section>
  );
}


/** A trip's dates with its year, and where it is in time on its own clock: "Oct 5 – 29, 2026 · past trip",
 *  "Dec 15, 2026 – Jan 8, 2027 · under way", "Dec 15 – 21, 2026 · starts in 29 days" (Nov 16 2026: Ken moves between trips
 *  "for ideas and comparison"; the menu said "Now" on Japan after it ended) */
function tripWhen(t: Trip): string {
  const a = String(t.startDate).slice(0, 10), b = String(t.endDate).slice(0, 10);
  const d = (s: string, o: Intl.DateTimeFormatOptions) => new Date(`${s}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", ...o });
  const range = a.slice(0, 4) !== b.slice(0, 4)
    ? `${d(a, { month: "short", day: "numeric", year: "numeric" })} – ${d(b, { month: "short", day: "numeric", year: "numeric" })}`
    : a.slice(0, 7) === b.slice(0, 7)
      ? `${d(a, { month: "short", day: "numeric" })} – ${d(b, { day: "numeric" })}, ${b.slice(0, 4)}`
      : `${d(a, { month: "short", day: "numeric" })} – ${d(b, { month: "short", day: "numeric" })}, ${b.slice(0, 4)}`;
  let today: string;
  try { today = new Intl.DateTimeFormat("en-CA", { timeZone: (t as any).timeZone || "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()); }
  catch { today = new Date().toISOString().slice(0, 10); }
  if (today > b) return `${range} · past trip`;
  if (today >= a) return `${range} · under way`;
  // (days to go counted on the phone's own date, as Home's "The trip starts in N days" counts them — before a trip the
  // person is still at home)
  const now = new Date();
  const here = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const n = Math.max(1, Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${here}T00:00:00Z`)) / 86400000));
  return `${range} · ${n === 1 ? "starts tomorrow" : `starts in ${n} days`}`;
}

function TripSwitcherList({
  trips, currentTripId, onSwitch, onRename,
}: {
  trips: Trip[];
  currentTripId: string;
  onSwitch: (id: string) => void | Promise<void>;
  onRename: (id: string, newName: string) => void;
}) {
  const { user } = useAuth();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  // (the row tapped says so at once: choosing a trip waits on the server for about a second, and the menu sat still)
  const [opening, setOpening] = useState<string | null>(null);
  const savingRef = useRef(false);

  async function saveName(tripId: string) {
    if (savingRef.current) return;
    const trimmed = editName.trim();
    if (!trimmed) { setEditingId(null); return; }
    savingRef.current = true;
    try {
      await api.patch(`/trips/${tripId}`, { name: trimmed });
      onRename(tripId, trimmed);
    } catch { /* ignore */ }
    setEditingId(null);
    savingRef.current = false;
  }

  // The one this person chose most recently first (their own choices — Nov 16 2026), then by when anyone opened it
  const opened = (t: Trip) => {
    const at = (t as any).myOpenedAt || (t as any).lastOpenedAt;
    return at ? new Date(at).getTime() : 0;
  };
  const sorted = [...trips].sort((a, b) => (b.id === currentTripId ? 1 : 0) - (a.id === currentTripId ? 1 : 0) || opened(b) - opened(a));

  return (
    <>
      <div className="px-4 pt-2 max-h-[50vh] overflow-y-auto">
        {sorted.map((t) => {
          const isCurrent = t.id === currentTripId;
          // (this person's own countries and days, as Home's title has them; null for Ken, Larisa and her Guide's trip)
          const own = ownTrip(savedGuideData(t.id), viewerOf(user));

          return (
            <div
              key={t.id}
              className={`py-3 border-b border-[#f0ece5] last:border-0 ${!isCurrent ? "cursor-pointer hover:bg-[#faf8f5]" : ""}`}
              onClick={async () => {
                if (isCurrent || opening) return;
                setOpening(t.id);
                try { await onSwitch(t.id); } finally { setOpening(null); }
              }}
              aria-busy={opening === t.id || undefined}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  {/* Name — largest, darkest, double-click to edit */}
                  {editingId === t.id ? (
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onBlur={() => saveName(t.id)}
                      onKeyDown={(e) => { if (e.key === "Enter") saveName(t.id); if (e.key === "Escape") setEditingId(null); }}
                      className="text-[15px] font-semibold text-[#3a3128] w-full border-b border-[#a89880] outline-none bg-transparent"
                      autoFocus
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <div
                      className="text-[15px] font-semibold text-[#3a3128] truncate cursor-text"
                      onDoubleClick={(e) => { e.stopPropagation(); setEditingId(t.id); setEditName(t.name); }}
                      title="Double-click to rename"
                    >
                      {own?.countries ? namesInWords(own.countries) : t.name}
                      {/* (the trip on screen — "Now" read as "happening now" on Japan after it ended; Nov 16 2026) */}
                      {isCurrent && <span className="ml-2 text-[10px] font-normal px-1.5 py-0.5 rounded-full bg-green-100 text-green-700">Showing</span>}
                      {opening === t.id && <span role="status" className="ml-2 text-[10px] font-normal px-1.5 py-0.5 rounded-full bg-[#f0ebe3] text-[#514636]">Opening…</span>}
                    </div>
                  )}
                  {/* Tagline — shows the sync source so planners can tell trips apart */}
                  {t.tagline && (
                    // Where it comes from, to the person looking — without her copy's file name (delight audit)
                    <p className="text-[11px] text-[#6b5d4a] italic truncate mt-0.5">{/^From Larisa's Guide/.test(t.tagline)
                      ? (voiceFor(user?.displayName).mine ? "From your Guide" : "From Larisa's Guide") : t.tagline}</p>
                  )}
                  {/* Metadata line — smaller, muted */}
                  {/* The trip's own dates, and how fresh Wander's copy of the Guide is */}
                  <div className="text-xs text-[#6b5d4a] mt-0.5 flex items-center gap-1 flex-wrap">
                    {t.startDate && t.endDate && <span>{tripWhen(own?.dates ? { ...t, startDate: own.dates.from, endDate: own.dates.to } : t)}</span>}
                    {/* (no "Guide read …" here: it was an old sync setting's time, a different moment from the copy
                        Wander reads — Home says that one; round 12 found three different dates) */}
                  </div>
                </div>
                {/* No delete button: removing a trip wipes every day, place, and its history,
                    with no undo. Too dangerous for a one-tap control. */}
              </div>
            </div>
          );
        })}
      </div>
      {/* No "+ Plan a new trip" here: a trip comes from Larisa's Guide now, and that button opened the old PDF-import
          screen with no way back but a reload (round 12). */}
    </>
  );
}

// ── Home View Toggle (Calendar ↔ At a Glance) ──────────────────

/** The person's own days when they differ from the trip's, and the cities that are theirs (lib/cityFor `ownCityIds`):
 *  outside their days a square names a city only when it is one of these */
interface OwnDaysView { first: string; last: string; cities?: Set<string> | null }
/** A square outside the person's days whose city is not theirs: the calendar's blank-cell colour, no edge colour */
const PLAIN_SQUARE = "#f5f3f0";
/** The phone's own date, as the calendar's squares count today */
/** The trip is under way on Japan's date (the story so far is offered then; user-julie1, Oct 16: she found no way to it) */
const tripUnderway = (trip: { startDate?: string | Date | null; endDate?: string | Date | null }) => {
  if (!trip.startDate || !trip.endDate) return false;
  const d = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tokyo" });
  return d >= String(trip.startDate).slice(0, 10) && d <= String(trip.endDate).slice(0, 10);
};
const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

function HomeViewToggle({
  days, finished, cities, selectedPerDay, backroadsDays, experiences,
  routeSegments, accommodations, decisions, ownDays, cityOfDay,
  onDayClick, onCityClick, links, simple = false,
}: {
  /** the new Home (Batch 236 round three: one dash for a range on the page) */
  simple?: boolean;
  days: Day[];
  /** Home's rows under the calendar (components/HomeLinks), told whether the weather and whole-trip pages apply */
  links?: (show: { weather: boolean; wholeTrip: boolean }) => ReactNode;
  /** this person's own city on a date (lib/cityFor), when it is known */
  cityOfDay?: (date: string) => City | null;
  /** the person's own days when they differ from the trip's: the squares outside them are paler */
  ownDays?: OwnDaysView | null;
  /** the trip's last day is past: each day's square in its city's color (Nov 15) */
  finished?: boolean;
  cities: City[];
  selectedPerDay: Record<string, number>;
  backroadsDays: Set<string>;
  experiences: Experience[];
  routeSegments: any[];
  accommodations: any[];
  decisions: Decision[];
  onDayClick: (cityId: string, dayId?: string) => void;
  onCityClick: (cityId: string) => void;
}) {
  const [view, setView] = useState<"trip" | "details">(
    () => (localStorage.getItem("wander:home-view") as any) || "trip"
  );

  function toggleView(v: "trip" | "details") {
    setView(v);
    localStorage.setItem("wander:home-view", v);
  }

  return (
    <>
      {/* Calendar grid — transport icons always shown, no toggle needed */}
      <CalendarGrid
        simple={simple}
        days={days}
        finished={finished}
        cities={cities}
        selectedPerDay={selectedPerDay}
        backroadsDays={backroadsDays}
        experiences={experiences}
        onDayClick={onDayClick}
        showDetails={view === "details"}
        routeSegments={routeSegments}
        accommodations={accommodations}
        decisions={decisions}
        ownDays={ownDays}
        cityOfDay={cityOfDay}
      />
      {/* What the "B" means, said once (round 9: it had no legend on screen) */}
      {backroadsDays.size > 0 && (
        <p className="text-xs text-[#6b5d4a] -mt-2 mb-3 flex items-center gap-1.5">
          <span className="font-bold text-white rounded-sm leading-none" style={{ fontSize: 10, backgroundColor: "#c0392b", padding: "1px 3px" }} aria-hidden>B</span>
          with Backroads
        </p>
      )}
      {/* The calendar's weather in full (Ken, Dec 11 2026: "a single tap somewhere off of the overview that gives detailed
          high and low temperatures"), so long as one of your own days is still ahead; every day, stay, booked meal, flight
          and train on one page (round 16): both now rows of Home's one list (components/HomeLinks) */}
      {links?.({
        weather: !finished && days.some((d) => { const k = new Date(d.date).toISOString().slice(0, 10); return k >= localToday() && (!ownDays || (k >= ownDays.first && k <= ownDays.last)); }),
        wholeTrip: days.length > 0,
      })}
      {false && (
        <AtAGlanceView
          days={days}
          cities={cities}
          routeSegments={routeSegments}
          accommodations={accommodations}
          decisions={decisions}
          backroadsDays={backroadsDays}
          onCityClick={onCityClick}
        />
      )}
    </>
  );
}

// ── At a Glance — operational summary per city ──────────────────

function AtAGlanceView({
  days, cities, routeSegments, accommodations, decisions, backroadsDays, onCityClick,
}: {
  days: Day[];
  cities: City[];
  routeSegments: any[];
  accommodations: any[];
  decisions: Decision[];
  backroadsDays: Set<string>;
  onCityClick: (cityId: string) => void;
}) {
  // Guard against undefined arrays
  if (!cities?.length || !days?.length) return null;

  // Group days by city, in sequence order
  const sortedCities = [...cities].sort((a, b) => a.sequenceOrder - b.sequenceOrder);

  return (
    <section className="mb-6 space-y-2">
      {sortedCities.map((city) => {
        const cityDays = (days || [])
          .filter(d => d.cityId === city.id)
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

        if (cityDays.length === 0) return null;

        const arrival = new Date(cityDays[0].date);
        const departure = cityDays.length > 1 ? new Date(cityDays[cityDays.length - 1].date) : arrival;
        const nights = cityDays.length;
        const isBackroads = cityDays.some(d => backroadsDays.has(d.id));

        // Find transport to this city
        const segment = (routeSegments || []).find((s: any) =>
          s.destinationCity?.toLowerCase().includes(city.name.toLowerCase().substring(0, 4))
        );

        // Find accommodation
        const acc = (accommodations || []).find((a: any) => a.cityId === city.id);

        // Find hotel decision
        const hotelDecision = decisions.find(d =>
          d.cityId === city.id && d.title.toLowerCase().includes("hotel")
        );

        // Day highlights (non-empty notes)
        const highlights = cityDays
          .filter(d => d.notes && !d.notes.includes("TBD"))
          .map(d => d.notes!)
          .slice(0, 2);

        const pastel = getCityPastel(sortedCities, city.id);

        const arrivalStr = arrival.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        const departureStr = departure.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        const dateRange = nights === 1 ? arrivalStr : `${arrivalStr}–${departureStr}`;

        return (
          <button
            key={city.id}
            onClick={() => onCityClick(city.id)}
            className="w-full text-left rounded-xl border border-[#e8e0d4] hover:border-[#d0c9be] transition-colors overflow-hidden"
          >
            {/* City header bar — same color as calendar */}
            <div
              className="px-3 py-2 flex items-center justify-between"
              style={{ backgroundColor: pastel }}
            >
              <div>
                <span className="text-sm font-medium text-[#3a3128]">{city.name}</span>
                {isBackroads && <span className="ml-1.5 text-[10px] text-[#6b5d4a]">🚐 Backroads</span>}
              </div>
              <span className="text-xs text-[#6b5d4a]">{dateRange} · {nights} night{nights !== 1 ? "s" : ""}</span>
            </div>

            {/* Details */}
            <div className="px-3 py-2 space-y-1 bg-white">
              {segment && (
                <div className="text-xs text-[#6b5d4a]">
                  {segment.transportMode === "train" ? "🚃" : segment.transportMode === "flight" ? "✈️" : "🚐"}{" "}
                  From {segment.originCity}
                  {segment.departureTime ? ` · ${segment.departureTime}` : ""}
                </div>
              )}

              {acc ? (
                <div className="text-xs text-[#3a3128]">
                  🏨 {acc.name}
                </div>
              ) : hotelDecision ? (
                <div className="text-xs text-[#6b5d4a]">
                  🏨 Deciding — {hotelDecision.options?.length} option{hotelDecision.options?.length !== 1 ? "s" : ""}
                </div>
              ) : null}

              {highlights.map((h, i) => (
                <div key={i} className="text-[11px] text-[#6b5d4a] italic">{h}</div>
              ))}

              {!segment && !acc && !hotelDecision && highlights.length === 0 && (
                <div className="text-[11px] text-[#6b5d4a]">Wide open</div>
              )}
            </div>
          </button>
        );
      })}
    </section>
  );
}

// ── Calendar grid (week view) ───────────────────────────────────

/**
 * A day's square as this person sees it: its date, whether it falls outside their own days, the town it shows (none
 * when the town is never theirs), and whether the day is lived away from that town (a flight day that starts at home).
 */
function squareTown(day: Day, cities: City[], ownDays?: OwnDaysView | null, cityOfDay?: (date: string) => City | null) {
  const dayKey = new Date(day.date).toISOString().slice(0, 10);
  // (before you join or after you leave: still there to open, only paler)
  const outside = !!ownDays && (dayKey < ownDays.first || dayKey > ownDays.last);
  // (this person's own city that day, when known; else the day's)
  const cityId = cityOfDay?.(dayKey)?.id || day.cityId;
  // Outside your days, a city that is never yours isn't named: the date alone on the calendar's blank-cell
  // colour, with no town, picture, edge colour or forecast; tapping still opens the day (Ken, Dec 7 2026: a
  // person not going somewhere should not see it as theirs. Dec 19 read "HCMC" to the eight who never go; the seven home after
  // Jan 1 saw Shiga Kogen and Tokyo)
  const plain = outside && !!ownDays?.cities && !ownDays.cities.has(cityId);
  const city = plain ? undefined : cities.find((c) => c.id === cityId);
  const away = !!day.country?.trim() && !!city?.country && day.country.trim().toLowerCase() !== city.country.toLowerCase();
  return { dayKey, outside, cityId, plain, city, away };
}

function CalendarGrid({
  days,
  finished,
  cities,
  selectedPerDay,
  backroadsDays,
  experiences,
  onDayClick,
  showDetails,
  routeSegments,
  accommodations,
  decisions,
  ownDays,
  cityOfDay,
  simple = false,
}: {
  simple?: boolean;
  days: Day[];
  finished?: boolean;
  ownDays?: OwnDaysView | null;
  cityOfDay?: (date: string) => City | null;
  cities: City[];
  selectedPerDay: Record<string, number>;
  backroadsDays: Set<string>;
  experiences: Experience[];
  onDayClick: (cityId: string, dayId?: string) => void;
  showDetails?: boolean;
  routeSegments?: any[];
  accommodations?: any[];
  decisions?: Decision[];
}) {
  // Each day's forecast for its square (Ken, Dec 3 2026: picture A). A hook: above the early return.
  const { days: weather, settled } = useCalendarWeather(days[0]?.tripId ?? null, days.map((d) => d.date.slice(0, 10)));
  if (days.length === 0) return null;

  // The number at each square's foot: the day's forecast, the one its day's screen shows, or, for a day no forecast
  // reaches yet, its town's average high for the month with a * (Ken, Dec 10 2026). None for a day that is past, a
  // town that is never this person's, or a day lived away from its town, whose screen has no weather either.
  const nowDate = new Date();
  const todayKey = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, "0")}-${String(nowDate.getDate()).padStart(2, "0")}`;
  const numberWhen = (day: Day, answered: boolean, forecasts: Record<string, DayForecast>): SquareNumber | null => {
    const t = squareTown(day, cities, ownDays, cityOfDay);
    return t.plain || t.away ? null : squareNumber({ date: t.dayKey, today: todayKey, forecast: forecasts[t.dayKey], settled: answered, town: t.city?.name });
  };
  const squareNumberOf = (day: Day) => numberWhen(day, settled, weather);
  const usualShown = days.some((d) => squareNumberOf(d)?.usual != null);
  // (while any square from today on can carry a number, every square's date and town sit 8 pt higher, clear of that
  // line. Decided by the dates and the towns, never by the forecast's arrival: nothing moves when it comes in.)
  const reachKey = new Date(Date.parse(`${todayKey}T00:00:00Z`) + 14 * 86_400_000).toISOString().slice(0, 10);
  const lift = days.some((d) => { const k = new Date(d.date).toISOString().slice(0, 10); return k >= todayKey && (k <= reachKey || !!numberWhen(d, true, {})); });

  const sortedDays = [...days].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  // Group days into contiguous clusters (gaps > 7 days = new cluster)
  const clusters: Day[][] = [];
  let currentCluster: Day[] = [sortedDays[0]];
  for (let i = 1; i < sortedDays.length; i++) {
    const prev = new Date(sortedDays[i - 1].date).getTime();
    const curr = new Date(sortedDays[i].date).getTime();
    const gapDays = (curr - prev) / 86400000;
    if (gapDays > 7) {
      clusters.push(currentCluster);
      currentCluster = [sortedDays[i]];
    } else {
      currentCluster.push(sortedDays[i]);
    }
  }
  clusters.push(currentCluster);

  return (
    <section className="mb-6">
      {clusters.map((cluster, ci) => (
        <CalendarCluster
          simple={simple}
          key={ci}
          clusterDays={cluster}
          finished={finished}
          allSortedDays={sortedDays}
          cities={cities}
          selectedPerDay={selectedPerDay}
          backroadsDays={backroadsDays}
          experiences={experiences}
          onDayClick={onDayClick}
          showDetails={showDetails}
          routeSegments={routeSegments}
          accommodations={accommodations}
          ownDays={ownDays}
          cityOfDay={cityOfDay}
          squareNumberOf={squareNumberOf}
          lift={lift}
        />
      ))}
      {ownDays && <p className="text-xs text-[#6b5d4a] mt-2">The paler days are before you join and after you leave.</p>}
      {usualShown && <p data-usual-note className="text-xs text-[#6b5d4a] mt-2">* The average high there for the month. A forecast takes its place about two weeks before the day.</p>}
    </section>
  );
}

// Theme → emoji mapping for calendar day cells
const DAY_THEME_EMOJI: Record<string, string> = {
  food: "🍜", temples: "⛩️", ceramics: "🏺", architecture: "🏛️",
  nature: "🌿", transport: "🚃", shopping: "🛍️", art: "🎨", nightlife: "🌙",
};

function CalendarCluster({
  clusterDays,
  finished,
  allSortedDays,
  cities,
  selectedPerDay,
  backroadsDays,
  experiences,
  onDayClick,
  showDetails,
  routeSegments,
  accommodations,
  ownDays,
  squareNumberOf,
  lift,
  cityOfDay,
  simple = false,
}: {
  /** the new Home: the short dash in a range (Batch 236 round three) */
  simple?: boolean;
  clusterDays: Day[];
  cityOfDay?: (date: string) => City | null;
  /** the number at a square's foot: a drawn sky and the forecast's high, or the town's average high with a * */
  squareNumberOf?: (day: Day) => SquareNumber | null;
  /** every square's date and town sit 8 pt higher, clear of that number */
  lift?: boolean;
  ownDays?: OwnDaysView | null;
  finished?: boolean;
  allSortedDays: Day[];
  cities: City[];
  selectedPerDay: Record<string, number>;
  backroadsDays: Set<string>;
  experiences: Experience[];
  onDayClick: (cityId: string, dayId?: string) => void;
  showDetails?: boolean;
  routeSegments?: any[];
  accommodations?: any[];
}) {
  const firstDate = new Date(clusterDays[0].date);
  const lastDate = new Date(clusterDays[clusterDays.length - 1].date);

  // Find Monday on or before firstDate
  const startMon = new Date(firstDate);
  const dow = startMon.getUTCDay();
  const offsetToMon = dow === 0 ? 6 : dow - 1;
  startMon.setUTCDate(startMon.getUTCDate() - offsetToMon);

  // Find Sunday on or after lastDate
  const endSun = new Date(lastDate);
  const dowEnd = endSun.getUTCDay();
  if (dowEnd !== 0) endSun.setUTCDate(endSun.getUTCDate() + (7 - dowEnd));

  // Map date strings to day objects
  const dayMap = new Map<string, Day>();
  for (const d of clusterDays) {
    dayMap.set(new Date(d.date).toISOString().split("T")[0], d);
  }

  // Build week rows
  const weeks: (Day | null)[][] = [];
  const cursor = new Date(startMon);
  while (cursor <= endSun) {
    const week: (Day | null)[] = [];
    for (let i = 0; i < 7; i++) {
      const key = cursor.toISOString().split("T")[0];
      week.push(dayMap.get(key) || null);
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    weeks.push(week);
  }

  const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  // The phone's own calendar date, to ring today's square
  const now = new Date();
  const phoneTodayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  // Month header
  const monthLabel = firstDate.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const endMonthLabel = lastDate.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const headerLabel = monthLabel === endMonthLabel
    ? monthLabel
    // (the new Home: the short dash of "Dec 14 – Jan 8" above it, one dash for a range on the page; round three)
    : `${firstDate.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" })} ${simple ? "–" : "—"} ${lastDate.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" })}`;

  return (
    <div className="mb-4">
      <div className="text-sm text-[#6b5d4a] mb-2">{headerLabel}</div>

      {/* Day-of-week headers */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {dayLabels.map((l) => (
          <div key={l} className="text-center text-xs font-medium text-[#6b5d4a] uppercase">
            {l}
          </div>
        ))}
      </div>

      {/* Weeks */}
      <div className="grid gap-1">
        {weeks.map((week, wi) => (
          <div key={wi} className="grid grid-cols-7 gap-1">
            {week.map((day, di) => {
              if (!day) {
                return <div key={di} className="aspect-[3/4] rounded-lg bg-[#f5f3f0]" />;
              }

              const count = selectedPerDay[day.id] || 0;
              const isBackroads = backroadsDays.has(day.id);
              // (whose town the square shows, and whether it shows one at all: squareTown)
              const { dayKey, outside, cityId, plain, city } = squareTown(day, cities, ownDays, cityOfDay);
              const isToday = dayKey === phoneTodayKey;
              const cityColor = plain ? PLAIN_SQUARE : getCityPastel(cities, cityId);
              const globalIdx = allSortedDays.indexOf(day);
              const prevDay = globalIdx > 0 ? allSortedDays[globalIdx - 1] : null;
              const isTravel = prevDay && prevDay.cityId !== day.cityId;
              const prevColor = isTravel ? getCityPastel(cities, prevDay.cityId) : null;
              const dayNum = new Date(day.date).getUTCDate();
              const mapUrl = city?.latitude && city?.longitude && API_KEY
                ? `https://maps.googleapis.com/maps/api/staticmap?center=${city.latitude},${city.longitude}&zoom=13&size=120x120&scale=2&maptype=roadmap&style=feature:all|element:labels.text|visibility:off&style=feature:all|saturation:-50&key=${API_KEY}`
                : null;

              // Darker accent for dots (the shared rule — this copy turned the rose city's dots green)
              const dotColor = plain ? PLAIN_SQUARE : cityAccent(cityColor);

              // The number at the square's foot (CalendarGrid, squareNumberOf): the day's forecast, or its town's average
              const foot = squareNumberOf?.(day) ?? null;
              const wx = foot?.forecast;
              const dateWords = new Date(day.date).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
              return (
                <button
                  key={day.id}
                  onClick={() => onDayClick(day.cityId, day.id)}
                  aria-label={plain ? dateWords : `${dateWords}, ${city?.name || ""}${isBackroads ? ", with Backroads" : ""}${isToday ? ", today" : ""}${outside ? ", outside your days" : ""}${wx ? `, ${squareWeatherWords(wx)}` : foot?.usual != null ? `, ${usualWords(foot.usual, dayKey)}` : ""}`}
                  aria-current={isToday ? "date" : undefined}
                  className={`cal-square aspect-[3/4] rounded-lg flex flex-col items-center justify-center relative overflow-hidden hover:shadow-md transition-shadow ${isToday ? "ring-2 ring-[#514636] ring-offset-1 ring-offset-[#faf8f5]" : ""}${outside ? " opacity-50" : ""}`}
                  style={{ backgroundColor: cityColor, borderLeft: `4px solid ${dotColor}` }}
                >
                  {mapUrl && (
                    <>
                      {/* (gone when Google won't send it — verify61: a broken-picture mark on every day with Google blocked) */}
                      <img src={mapUrl} alt="" className="absolute inset-0 w-full h-full object-cover" loading="lazy" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                      {/* (a finished trip: the city's color carries the square — at a quarter, over Google's grey streets,
                          every day read washed out, as if done with; Ken, Nov 15) */}
                      <div className="absolute inset-0" style={{ backgroundColor: cityColor, opacity: finished ? FINISHED_TINT : 0.25 }} />
                    </>
                  )}
                  {/* (the date is never pushed out of its square: when the name doesn't fit, as at large text, the name gives
                      way, never the date. Batch 155, Fable's plan A2) */}
                  <div className="relative z-10 flex flex-col items-center min-h-0" style={{ maxHeight: lift ? "calc(100% - 16px)" : "100%", ...(lift ? { transform: "translateY(-8px)" } : {}) }}>
                    <div className="shrink-0 text-xs font-bold text-[#3a3128] bg-white/80 rounded px-1 leading-tight whitespace-nowrap">
                      {dayNum}
                      {/* Beside the date, never over it (round 9: at large text the corner "B" covered the digit: "2B") */}
                      {isBackroads && (
                        <span className="ml-0.5 font-bold text-white rounded-sm leading-none align-middle"
                          style={{ fontSize: 10, backgroundColor: "#c0392b", padding: "1px 3px" }} aria-hidden>B</span>
                      )}
                    </div>
                    {/* A tile fits about six letters: known short forms, else a long name breaks between syllables with a hyphen */}
                    {/* (a square too small for a whole line under the date, as at large text, shows no name rather than half
                        of one: index.css, .cal-square) */}
                    {!plain && (
                      <div className="cal-name min-h-0 overflow-hidden text-[11px] text-[#3a3128] font-medium leading-tight bg-white/80 rounded px-0.5 text-center mt-0.5 max-w-full" aria-hidden>
                        {tileLines(city?.name || "").map((w, i) => (
                          <span key={i} className="block max-w-full overflow-hidden whitespace-nowrap">{w}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  {foot && (
                    <div data-square-weather data-square-usual={wx ? undefined : ""} aria-hidden className="absolute left-0 right-0 bottom-[3px] z-10 flex items-center justify-center text-[10px] font-semibold">
                      <span className="rounded px-0.5 whitespace-nowrap text-[#3a3128]" style={{ background: "rgba(255,255,255,.8)", lineHeight: "13px" }}>
                        {/* (a forecast: a drawn sky and the day's high. An average: the number and a *, no sky) */}
                        {wx ? <>{wx.code != null && <><SkyIcon sky={skyFor(wx)} />{" "}</>}{wx.hi}°</> : <>{foot.usual}°*</>}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** How strongly a finished trip's day squares take their city's color over the street map */
const FINISHED_TINT = 0.6;

// ── Calendar tile names ──────────────────────────────────────────

// (Ho Chi Minh City read "Ho / Chi / Minh / City" and pushed the date out of its square: Batch 155, Fable's plan A2)
const TILE_SHORT: Record<string, string[]> = { "san francisco": ["SF"], "los angeles": ["LA"], "ho chi minh city": ["HCMC"], "ho chi minh": ["HCMC"] };
const VOWEL = /[aeiou]/i;

/**
 * A city name as lines that fit a calendar tile (about six letters each):
 * "Okayama" → ["Oka-", "yama"], "Shirakabeso" → ["Shira-", "kabeso"], "San Francisco" → ["SF"].
 * Breaks fall before a consonant that starts a syllable, as Japanese place names are read.
 */
export function tileLines(name: string): string[] {
  const known = TILE_SHORT[name.trim().toLowerCase()];
  if (known) return known;
  return name.split(" ").flatMap((w) => {
    if (w.length <= 6) return [w];
    let best = -1;
    for (let i = 2; i <= w.length - 3; i++) {
      // before a consonant + vowel ("Oka-yama"), or before ts/sh/ch + vowel ("Kara-tsu")
      const digraph = /^(ts|sh|ch)$/i.test(w.slice(i, i + 2)) && VOWEL.test(w[i + 2] || "");
      if (!VOWEL.test(w[i]) && (VOWEL.test(w[i + 1] || "") || digraph) && VOWEL.test(w[i - 1])) {
        if (best < 0 || Math.abs(i - w.length / 2) < Math.abs(best - w.length / 2)) best = i;
      }
    }
    if (best < 0) best = Math.ceil(w.length / 2);
    return [`${w.slice(0, best)}-`, w.slice(best)];
  });
}

// ── Recent Activity Modal ────────────────────────────────────────

function RecentActivityButton({ activity }: { activity: ChangeLogEntry[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="mb-4 flex items-center gap-2 text-sm text-[#6b5d4a] hover:text-[#6b5d4a] transition-colors"
      >
        <span>🔔</span>
        <span>{activity.length} recent changes</span>
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div className="mx-4 max-w-md w-full bg-white rounded-xl shadow-xl p-4 max-h-[60vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-[#3a3128]">Recent Activity</h3>
              <button onClick={() => setOpen(false)} className="text-[#6b5d4a] hover:text-[#6b5d4a] text-lg">&times;</button>
            </div>
            <div className="space-y-2">
              {activity.map((log) => (
                <div key={log.id} className="px-3 py-2 bg-[#faf8f5] rounded-lg text-sm text-[#6b5d4a]">
                  <span className="text-[#3a3128] font-medium">{log.userDisplayName}</span>
                  {" "}{changeRest(log.userDisplayName, log.description)}
                  <span className="text-[#6b5d4a] ml-2">{formatRelativeTime(log.createdAt)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function formatRelativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const d = Math.floor(hours / 24);
  return `${d}d ago`;
}
