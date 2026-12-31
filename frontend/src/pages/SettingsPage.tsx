import { useState, useEffect, useRef } from "react";
import { unsavedNoteHere } from "../lib/tripNotes";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { api } from "../lib/api";
import FaceIdSetup from "../components/FaceIdSetup";
import { signedInWithPasskeyHere } from "../lib/passkeys";
import { sourcesData, type OtherSource } from "../lib/sources";
import { voiceFor, samePerson, planSourceNames } from "../lib/guideDisplay";
import { planSourcesOf } from "../lib/planTrip";
import { showMeAround } from "../components/ShowMeAround";
import { openPhoneHolds } from "../lib/phoneKeeper";
import TellKenSettings from "../components/TellKenSettings";
import EggSettings from "../components/EggSettings";
import { IdeasSettingsRow } from "../components/IdeasLink";
import { START_SIMPLE } from "../lib/startSimple";
import { MintsSettingsRow } from "../components/HomeLinks";

export default function SettingsPage() {
  const navigate = useNavigate();
  const { logout, user: authUser } = useAuth();
  // Following from home (Batch 220): their own sign-in and their trips; the rest is for the people on the trip
  const fromHome = !!authUser?.follows;
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  // what sign-out would throw away unsaid: an unsaved note, words waiting in Scout's box (user-ken3, user-ken4)
  const [noteWaiting, setNoteWaiting] = useState<string | null>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (confirmSignOut) confirmRef.current?.scrollIntoView({ block: "nearest" }); }, [confirmSignOut]);
  // (Batch 160: just after Face ID was set up on this screen the line above still read "isn't set up on this phone yet")
  const [faceIdHere, setFaceIdHere] = useState(signedInWithPasskeyHere);
  useEffect(() => {
    const on = () => setFaceIdHere(true);
    window.addEventListener("wander:faceid-ready", on);
    return () => window.removeEventListener("wander:faceid-ready", on);
  }, []);

  function signOut() {
    logout();
    navigate("/login", { state: { signedOut: true } });
  }

  return (
    // (room below for the bottom bar: the sign-out question's buttons sat under it — user-ken4)
    <div className="min-h-[100dvh] bg-[#faf8f5] pb-28">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-[#faf8f5]/95 backdrop-blur-sm border-b border-[#e0d8cc] px-2 pb-1 top-bar flex items-center gap-1">
        <button onClick={() => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate("/"))} aria-label="Back" className="min-h-[44px] min-w-[44px] px-2 text-sm text-[#514636]">‹ Back</button>
        <h1 className="text-lg font-medium text-[#3a3128]">Settings</h1>
      </div>

      <div className="max-w-lg mx-auto px-4 py-6 pb-40 space-y-6">
        {/* Who this phone is */}
        {authUser && (
          <p className="text-sm text-[#3a3128]">
            Signed in as <span className="font-medium">{authUser.displayName}</span>
            <span className="text-[#6b5d4a]">{faceIdHere ? " · Face ID is on for this phone" : " · Face ID isn't set up on this phone yet"}</span>
          </p>
        )}

        {/* Your profile: on the new Home the person's name left the top (Batch 236 A), so this is the way to it */}
        {START_SIMPLE && !fromHome && <section>
          <button
            onClick={() => navigate("/profile")}
            className="w-full min-h-[52px] flex items-center justify-between px-4 rounded-xl bg-white border border-[#e0d8cc] text-left"
            data-settings-profile
          >
            <span>
              <span className="block text-sm font-medium text-[#3a3128]">Your profile</span>
              <span className="block text-xs text-[#6b5d4a] mt-0.5">What you like, your documents, and what Scout has picked up from you</span>
            </span>
            <span className="text-[#6b5d4a]" aria-hidden>›</span>
          </button>
        </section>}

        {!fromHome && (<>
        {/* People on this trip — who's in, and sending someone their link */}
        <section>
          <button
            onClick={() => navigate("/people")}
            className="w-full min-h-[52px] flex items-center justify-between px-4 rounded-xl bg-white border border-[#e0d8cc] text-left"
          >
            <span>
              <span className="block text-sm font-medium text-[#3a3128]">People on this trip</span>
              <span className="block text-xs text-[#6b5d4a] mt-0.5">{authUser?.role === "planner" ? "Who's in, and letting someone in" : "Who's on this trip"}</span>
            </span>
            <span className="text-[#6b5d4a]" aria-hidden>›</span>
          </button>
        </section>

        <section>
          <button
            onClick={() => navigate("/guide")}
            className="w-full min-h-[52px] flex items-center justify-between px-4 rounded-xl bg-white border border-[#e0d8cc] text-left"
          >
            <span className="text-sm font-medium text-[#3a3128]">How Wander works</span>
            <span className="text-[#6b5d4a]" aria-hidden>›</span>
          </button>
          {/* The six buttons along the bottom, one at a time (Oct 2) */}
          <button
            onClick={showMeAround}
            className="mt-2 w-full min-h-[52px] flex items-center justify-between px-4 rounded-xl bg-white border border-[#e0d8cc] text-left"
          >
            <span>
              <span className="block text-sm font-medium text-[#3a3128]">Show me around</span>
              <span className="block text-xs text-[#6b5d4a] mt-0.5">A quick look at the buttons along the bottom of the screen</span>
            </span>
            <span className="text-[#6b5d4a]" aria-hidden>›</span>
          </button>
          {/* What this phone has with no signal, and when it was brought up to date (Batch 263; components/PhoneHolds) */}
          <button
            onClick={openPhoneHolds}
            data-settings-holds
            className="mt-2 w-full min-h-[52px] flex items-center justify-between px-4 rounded-xl bg-white border border-[#e0d8cc] text-left"
          >
            <span>
              <span className="block text-sm font-medium text-[#3a3128]">With no signal</span>
              <span className="block text-xs text-[#6b5d4a] mt-0.5">What this phone keeps for you, with nothing to set up</span>
            </span>
            <span className="text-[#6b5d4a]" aria-hidden>›</span>
          </button>
        </section>

        <TellKenSettings />
        <EggSettings />
        {/* (the organizer's page of everyone's WanderMints, which left the new Home's list: Batch 236 round three) */}
        {START_SIMPLE && <MintsSettingsRow />}
        <IdeasSettingsRow />
        </>)}
        <FaceIdSetup variant="settings" />
        {!fromHome && <NotesSettingsSection />}
        {!fromHome && <SheetSyncSection />}

        {/* Dedup review (planner-only) */}
        {!fromHome && <DedupSection />}

        {/* Sign out — with a warning when this phone has no Face ID to get back in, or an unsaved note would go with it
            (user-ken3); the warning comes into view — Ken's "from the others" arrives late above and pushed it off-screen */}
        <section>
          {confirmSignOut ? (
            <div ref={confirmRef} className="rounded-xl border border-[#e0d8cc] bg-white p-4 scroll-mb-28">
              {noteWaiting && <p className="text-sm text-[#3a3128]">{noteWaiting}</p>}
              {!faceIdHere && <p className={`text-sm text-[#3a3128] ${noteWaiting ? "mt-1" : ""}`}>This phone doesn't have Face ID set up for Wander.</p>}
              <p className="text-sm text-[#6b5d4a] mt-1">{/^(ken|larisa)\b/i.test(authUser?.displayName || "") ? (faceIdHere ? "After signing out, you'll need Face ID, or your personal Wander link (the one you first opened Wander with), to get back in." : "After signing out, you'll need your personal Wander link, the one you first opened Wander with, to get back in.") : faceIdHere ? "After signing out, Face ID gets you back in." : "After signing out, you'll need Ken to show you your invitation again to get back in."}</p>
              <div className="flex gap-2 mt-3">
                <button onClick={() => setConfirmSignOut(false)} className="min-h-[44px] flex-1 rounded-lg bg-[#514636] text-white text-sm">Stay signed in</button>
                <button onClick={signOut} className="min-h-[44px] flex-1 rounded-lg border border-[#d6ccbc] text-[#8a3a2a] text-sm">Sign out anyway</button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => {
                const note = unsavedNoteHere();
                let scout = false;
                try { scout = Object.keys(localStorage).some((k) => /^wander-chat(:.+)?:draft$/.test(k) && !!(localStorage.getItem(k) || "").trim()); } catch { /* storage off */ }
                const waiting = note && scout ? "Your unsaved note, and the words waiting in Scout's box, go too. To keep the note, save it in Notes first."
                  : note ? "Your unsaved note on this phone goes too. To keep it, save it in Notes first."
                  : scout ? "The words waiting in Scout's box go too." : null;
                setNoteWaiting(waiting);
                if (faceIdHere && !waiting) signOut(); else setConfirmSignOut(true);
              }}
              className="w-full min-h-[44px] py-3 rounded-xl border border-[#e0d8cc] text-[#8a3a2a] text-sm font-medium hover:bg-[#f5f0ea] transition-colors"
            >
              Sign out of Wander on this phone
            </button>
          )}
        </section>
      </div>
    </div>
  );
}

// ── Trip notes (Oct 1 2026): the two choices, each set once and always here to see and change ──
function NotesSettingsSection() {
  const [s, setS] = useState<{ tidy: boolean; storyUse: boolean | null } | null>(null);
  const [busy, setBusy] = useState<"tidy" | "storyUse" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => { api.get<{ tidy: boolean; storyUse: boolean | null }>("/trip-notes/settings").then(setS).catch(() => setS(null)); }, []);
  // (opened from Notes' "Open Settings": brought into view)
  useEffect(() => { if (s && window.location.hash === "#notes") document.getElementById("notes")?.scrollIntoView({ block: "start" }); }, [s]);
  if (!s) return null;
  async function set(key: "tidy" | "storyUse", value: boolean) {
    setBusy(key);
    setProblem(null);
    try {
      // (no signal: the choice waits on the phone and no settings come back; both switches used to read "off" then)
      const r = await api.patch<{ tidy?: boolean; storyUse?: boolean | null }>("/trip-notes/settings", { [key]: value });
      if (typeof r?.tidy === "boolean") setS({ tidy: r.tidy, storyUse: r.storyUse ?? null });
      else { setS((old) => (old ? { ...old, [key]: value } : old)); setProblem("No signal. This choice is sent once there's signal."); }
    }
    catch { setProblem(navigator.onLine === false ? "No signal — that choice waits until there's a bar or two." : "That didn't change. Try again?"); }
    finally { setBusy(null); }
  }
  const row = (key: "tidy" | "storyUse", on: boolean, title: string, words: string) => (
    <div className="flex items-start gap-3 py-2">
      <span className="flex-1">
        <span className="block text-sm text-[#3a3128]">{title}</span>
        <span className="block text-xs text-[#6b5d4a] mt-0.5">{words}</span>
      </span>
      <button role="switch" aria-checked={on} aria-label={title} disabled={busy === key} onClick={() => set(key, !on)}
        // (a 60×44 button around the 52×32 switch — the switch alone measured 32 tall; tester t2, user-ken2)
        className="shrink-0 w-[60px] h-[44px] flex items-center justify-center disabled:opacity-60">
        <span className={`relative block w-[52px] h-[32px] rounded-full transition-colors ${on ? "bg-[#514636]" : "bg-[#d6ccbc]"}`}>
          <span className={`absolute top-[3px] w-[26px] h-[26px] rounded-full bg-white shadow transition-all ${on ? "left-[23px]" : "left-[3px]"}`} />
        </span>
      </button>
    </div>
  );
  return (
    <section id="notes" className="border-t border-[#e0d8cc] pt-6 scroll-mt-20">
      <h2 className="text-sm font-medium text-[#3a3128] mb-1">Trip notes</h2>
      <p className="text-xs text-[#6b5d4a] mb-1">Every word you write or say in Notes is kept exactly. These two choices are yours alone.</p>
      {row("tidy", s.tidy, "Tidy my dictation",
        s.tidy ? "On — notes you speak, and what you tell Scout to keep, get misheard words, punctuation, capitals and “um”s fixed. Your exact words are always kept too, one tap away. Notes you type on the Notes tab are left as you wrote them."
          : "Off — notes show exactly the words you said or typed.")}
      {row("storyUse", s.storyUse === true, "Let others' trip stories use what I say about places",
        // ("Never your personal notes" left people unsure whether a note kept to themselves counted — privacy tester)
        s.storyUse === null ? "Not answered yet — you'll be asked after your first note."
          : s.storyUse ? "On — when someone on the trip asks Scout for a story of the trip, it may use what your notes say about places (the food, the sights, how a place felt), including notes you keep to yourself. Never anything personal about you or anyone else."
          : "Off — your notes never go into anyone else's story of the trip. Notes you share are still seen by the trip.")}
      {problem && <p className="text-sm text-[#8a3a1a] mt-1" role="alert">{problem}</p>}
    </section>
  );
}

// ── Larisa's Guide (read-only) ───────────────────────────────
// Wander is downstream of Larisa's sheet: it reads the Guide and never changes it.
// There are deliberately no sync, push, or interval controls here.

interface GuideStatus { current: { sourceName: string; importedAt: string; plan?: boolean; planSources?: string[] } | null }

/** "Nov 17, 8:22 AM" in the phone's own zone, no zone words (a plan trip's words, S2d) */
const phoneWhen = (iso: string) => new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** "Oct 1, 2:48 AM Japan time" — the same words on every phone (round 12: three screens gave three different dates) */
const japanWhen = (iso: string) => `${new Date(iso).toLocaleString("en-US", { timeZone: "Asia/Tokyo", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} Japan time`;

function SheetSyncSection() {
  // To Larisa: "Your Guide"; to Ken: "Your rail sheet" (delight audit)
  const me = useAuth().user?.displayName ?? null;
  const v = voiceFor(me);
  // The copy of her Guide Wander actually reads (not the old sync setting, whose time was a different moment)
  const [guide, setGuide] = useState<GuideStatus["current"]>(null);
  const [others, setOthers] = useState<OtherSource[]>([]);

  useEffect(() => {
    const lastTrip = localStorage.getItem("wander:last-trip-id");
    const loadTrip = (id: string) => {
      api.get<GuideStatus>(`/guide/status/${id}`).then((s) => setGuide(s?.current || null)).catch(() => {});
      sourcesData(id).then((d) => setOthers(d.sources)).catch(() => {});
    };
    if (lastTrip) {
      loadTrip(lastTrip);
    } else {
      api.get<any>("/trips/active").then((trip) => {
        if (trip?.id) {
          localStorage.setItem("wander:last-trip-id", trip.id);
          loadTrip(trip.id);
        }
      }).catch(() => {});
    }
  }, []);

  if (!guide && !others.length) return null;

  // A trip built from a plan names its sources as stored, and says when Wander's plan was last updated (S2d)
  const plan = guide?.plan ?? v.plan;
  const planNames = planSourceNames(guide?.planSources || planSourcesOf(), me, true);
  const hasLarisaNotes = (guide?.planSources || planSourcesOf()).some((s) => s.split(" + ").some((p) => p.trim().toLowerCase() === "larisa's notes"));

  return (
    <section className="border-t border-[#e0d8cc] pt-6">
      <h2 className="text-sm font-medium text-[#3a3128] mb-1">Where Wander's plan comes from</h2>
      <p className="text-[13px] text-[#6b5d4a] mb-3">
        Wander reads these and never changes them.
      </p>
      <div className="bg-white rounded-lg border border-[#e0d8cc] divide-y divide-[#f0ebe3]">
        {guide && (
          <div className="p-3 text-[13px]">
            <p className="text-[#3a3128] font-medium">{plan ? (planNames.length ? planNames.join(" and ") : "The plan") : v.Guide}</p>
            {/* When it was read, not its file name (delight audit: "Japan Oct 2026-2" meant nothing to anyone) */}
            {plan
              ? <p className="text-[#6b5d4a] mt-0.5">Wander's plan was last updated {phoneWhen(guide.importedAt)}.{hasLarisaNotes ? (v.mine ? " Changes to your notes since then aren't in it yet." : " Larisa's notes may have changed since.") : ""}</p>
              : <p className="text-[#6b5d4a] mt-0.5">Wander's copy, read {japanWhen(guide.importedAt)}.{v.mine ? " Changes you've made since then aren't in it yet." : " Larisa may have changed things since."}</p>}
          </div>
        )}
        {others.map((s) => (
          <div key={s.id} className="p-3 text-[13px]">
            <p className="text-[#3a3128] font-medium">{samePerson(s.owner, me) ? `Your ${s.name.toLowerCase()}` : `${s.owner}'s ${s.name.toLowerCase()}`}</p>
            <p className="text-[#6b5d4a] mt-0.5">
              {/* ("Written with AI help. Read every few minutes — last Oct 9" said a week-old date beside "every few minutes",
                  and AI help as a label; user-ken1, Oct 16) */}
              {s.authorship && /\bAI\b/.test(s.authorship) ? `${samePerson(s.owner, me) ? "You keep" : `${s.owner} keeps`} it with AI's help. ` : s.authorship ? `${s.authorship[0].toUpperCase()}${s.authorship.slice(1)}. ` : ""}
              {/* (the later of when it last read it and when it last looked — the day page said Oct 9, this said Oct 5;
                  user-ken2) */}
              {(() => { const last = [s.readAt, s.lastError ? null : s.lastTriedAt].filter(Boolean).sort().pop(); return `Wander looks at it every few minutes${last ? ` — last ${japanWhen(last)}` : ""}.`; })()}
              {s.lastError ? " Its latest read didn't work, so Wander is showing the copy before that." : ""}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

interface DedupSuggestion {
  id: string;
  entityType: string;
  keepName: string;
  removeName: string;
  description: string;
  autoExecuted: boolean;
  status: string;
}

function DedupSection() {
  const { showToast } = useToast();
  const { user } = useAuth();
  const [suggestions, setSuggestions] = useState<DedupSuggestion[]>([]);
  const [tripId, setTripId] = useState<string | null>(null);

  useEffect(() => {
    if (user?.role !== "planner") return;
    const lastTrip = localStorage.getItem("wander:last-trip-id");
    const id = lastTrip || null;
    if (id) {
      setTripId(id);
      api.get<DedupSuggestion[]>(`/dedup/trip/${id}`).then(setSuggestions).catch(() => {});
    } else {
      api.get<any>("/trips/active").then(t => {
        if (t?.id) {
          setTripId(t.id);
          api.get<DedupSuggestion[]>(`/dedup/trip/${t.id}`).then(setSuggestions).catch(() => {});
        }
      });
    }
  }, [user?.role]);

  if (user?.role !== "planner" || suggestions.length === 0) return null;

  async function handleAction(id: string, action: "approve" | "reject") {
    try {
      const result = await api.post<{ note?: string }>(`/dedup/${id}/${action}`, {});
      setSuggestions(s => s.filter(x => x.id !== id));
      showToast(result.note || (action === "approve" ? "Got it" : "Restored"), "success");
    } catch {
      showToast("That didn't work. Try again?", "error");
    }
  }

  return (
    <section className="border-t border-[#e0d8cc] pt-6">
      <h2 className="text-sm font-medium text-[#3a3128] mb-1">Things I tidied up</h2>
      <p className="text-xs text-[#6b5d4a] mb-3">
        Duplicates I noticed and merged. Reject any that were a mistake.
      </p>
      <div className="space-y-2">
        {suggestions.map(s => (
          <div key={s.id} className="bg-white rounded-lg border border-[#e0d8cc] p-3">
            <p className="text-xs text-[#3a3128] leading-relaxed">{s.description}</p>
            <div className="flex gap-2 mt-2">
              <button
                onClick={() => handleAction(s.id, "approve")}
                className="text-xs px-3 py-1.5 rounded-lg bg-[#f0ece5] text-[#514636] font-medium hover:bg-[#e0d8cc]"
              >
                Looks right
              </button>
              <button
                onClick={() => handleAction(s.id, "reject")}
                className="text-xs px-3 py-1.5 rounded-lg text-[#6b5d4a] hover:text-[#6b5d4a]"
              >
                Undo
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
