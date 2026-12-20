import { useState, useEffect, type ReactNode } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth, namesAnd } from "../contexts/AuthContext";
import { isIPhoneSafari, isHomeScreenApp } from "../components/AddToHomeScreen";
import { namesInWords } from "../lib/papers";
import { guideData } from "../lib/guideData";
import { START_SIMPLE } from "../lib/startSimple";

interface TripInfo {
  tripId: string;
  tripName: string;
  personalInvite: boolean;
  expectedName?: string;
  alreadyClaimed?: boolean;
  expectedNames: string[];
  currentMembers: string[];
  cityCount?: number;
  experienceCount?: number;
  dateRange?: string;
  /** This person's own days, when they differ from the trip's */
  myDateRange?: string | null;
  /** a trip built from a plan: the countries of this person's own days, in the order they reach them */
  countries?: string[];
  firstCityName?: string;
  /** Built from a plan, not a sheet (S2d) */
  plan?: boolean;
  /** a link to follow the trip from home: the people followed, the one who sent it first (Batch 220) */
  following?: string[];
  /** the link's person already uses Face ID for Wander */
  usesFaceId?: boolean;
}

export default function JoinPage() {
  const { token } = useParams<{ token: string }>();
  const { loginWithToken, loginWithPasskey, user } = useAuth();
  const navigate = useNavigate();

  const [tripInfo, setTripInfo] = useState<TripInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [joining, setJoining] = useState(false);
  const [customName, setCustomName] = useState("");
  const [cityPhoto] = useState<string | null>(null);
  const [retired, setRetired] = useState(false);
  const [retiredFor, setRetiredFor] = useState<string | null>(null);
  // On an iPhone in Safari: "Let's go" signs in here, Home then offers Face ID, and after it the Home Screen icon,
  // which Face ID signs in (Oct 2: putting the icon on the Home Screen first opened it signed out, with no Face ID
  // yet — Larisa's dead end). The line under the button says what comes next.
  const settingUpHere = isIPhoneSafari() && !isHomeScreenApp();
  // (under the start-simple switch Face ID waits for a later visit, so the invitation promises nothing about it, Batch 232l)
  const whatsNext = START_SIMPLE ? null : settingUpHere && !tripInfo?.usesFaceId && (
    <p className="text-sm text-[#6b5d4a] mt-3">Next, you'll set up Face ID, then put Wander on your Home Screen.</p>
  );
  const [signingIn, setSigningIn] = useState(false);
  const [faceIdError, setFaceIdError] = useState("");

  async function signInWithFaceId() {
    setFaceIdError("");
    setSigningIn(true);
    try {
      await loginWithPasskey();
      window.location.replace("/"); // replace: the phone's Back never lands on the link page again
    } catch {
      setFaceIdError("Face ID didn't sign you in on this phone. If it's a new phone, ask Ken or Larisa to send a new link from People in Wander.");
      setSigningIn(false);
    }
  }

  useEffect(() => {
    if (!token) return;
    fetch(`/api/auth/join/${token}`)
      .then(async (r) => {
        const body = await r.json().catch(() => ({}));
        if (!r.ok) {
          setRetired(!!body.retired);
          if (body.expectedName) setRetiredFor(body.expectedName);
          throw new Error(body.error || "This link isn't working. Ask Ken or Larisa to send it again from People in Wander.");
        }
        return body;
      })
      .then((data: TripInfo) => {
        setTripInfo(data);
        setLoading(false);
      })
      .catch((e: Error) => {
        setError(navigator.onLine === false
          ? "You're offline. Open this link again once you have a signal."
          : e.message);
        setLoading(false);
      });
  }, [token]);

  // Once this phone is signed in as the link's person, opening the link again (from a message, or the camera)
  // goes straight to the trip — nothing to read or tap.
  const linkOwner = retiredFor || tripInfo?.expectedName || null;
  // (a link not used yet is an invitation to a trip this person isn't on: it is shown, and "Let's go" puts them on it.
  // Someone who already uses Wander was sent straight to their old trip, the new one never opened: Batch 220)
  const ownLinkHere = !!(user && linkOwner && user.displayName.toLowerCase() === linkOwner.toLowerCase()) && (!tripInfo || !!tripInfo.alreadyClaimed);
  // (never while "Let's go" is at work: it ends in a full page load of its own, and now waits a moment for the trip's
  // copy first; Batch 162. Without this, Home would draw and then load again.)
  useEffect(() => {
    if (ownLinkHere && !joining) navigate("/", { replace: true });
  }, [ownLinkHere, joining, navigate]);

  async function handleJoin(name?: string) {
    if (!token) return;
    setJoining(true);
    setError("");

    try {
      const body: any = {};
      if (name) body.name = name.trim();

      const res = await fetch(`/api/auth/join/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Couldn't join");
      }

      const data = await res.json();

      // Use the new loginWithToken to set auth state
      loginWithToken(data.token, data.displayName);

      // A trip built from a plan: this phone takes its copy of the trip before Home draws, two seconds at most, so Home's
      // first heading and calendar are this person's own (Batch 162: Home drew the whole trip's name and days, then changed
      // them under a new person's eyes). A slow signal or a failure: Home fetches it, as it always has.
      try {
        if (tripInfo?.plan && tripInfo.tripId) await Promise.race([guideData(tripInfo.tripId), new Promise((r) => setTimeout(r, 2000))]);
      } catch { /* Home fetches it */ }

      // A full page load after signing in, so every screen starts fresh as this person —
      // no name, profile or trip left over from whoever was signed in before.
      // Straight to the trip — the help page stays one tap away under "?"
      window.location.replace("/"); // replace: the phone's Back never lands on the link page again
    } catch (e: any) {
      setError(e.message || "Something went wrong. Try again?");
      setJoining(false);
    }
  }

  if (loading || ownLinkHere) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-[#faf8f5]">
        <p className="text-[#6b5d4a]">Opening…</p>
      </div>
    );
  }

  if (!tripInfo) {
    const screen = (title: string, body: string, actions: ReactNode) => (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#faf8f5] p-6">
        <div className="max-w-sm w-full text-center">
          <h1 className="text-xl font-medium text-[#3a3128] mb-2">{title}</h1>
          <p className="text-sm text-[#6b5d4a] mb-6">{body}</p>
          {actions}
          {faceIdError && <p className="text-sm text-[#8a3a2a] mt-4">{faceIdError}</p>}
        </div>
      </div>
    );
    const primary = "min-h-[48px] px-5 rounded-xl bg-[#514636] text-white text-base w-full disabled:opacity-60";

    if (retired && retiredFor) {
      // Their own link, on a phone already signed in as them: nothing to do
      if (user && user.displayName.toLowerCase() === retiredFor.toLowerCase()) {
        return screen("You're all set on this phone",
          "Face ID opens Wander here now, so this link isn't needed anymore.",
          <button onClick={() => navigate("/")} className={primary}>Open the trip</button>);
      }
      // Someone else's used link on a signed-in phone
      if (user) {
        return user.role === "planner"
          ? screen(`${retiredFor}'s link has done its job`,
              `${retiredFor} uses Face ID now, so this link doesn't open anything. If ${retiredFor} gets a new phone, make a new link from People on this trip.`,
              <button onClick={() => navigate("/people")} className={primary}>Go to People</button>)
          : screen(`This link is ${retiredFor}'s`,
              `This phone is signed in as ${user.displayName}. If you're ${retiredFor} on a new phone, ask Ken or Larisa to send a new link from People in Wander.`,
              <button onClick={() => navigate("/")} className={primary}>Open the trip as {user.displayName}</button>);
      }
      // Signed out: Face ID right here, one tap
      return screen(`Welcome back, ${retiredFor}`,
        "You already use Face ID for Wander. On a phone you've used before, it signs you in. On a new phone, ask Ken or Larisa to send a new link from People in Wander.",
        <button onClick={signInWithFaceId} disabled={signingIn} className={primary}>{signingIn ? "Checking…" : "Sign in with Face ID"}</button>);
    }

    return screen("This link isn't working", error,
      user
        ? <button onClick={() => navigate("/")} className={primary}>Open the trip</button>
        : <button onClick={() => navigate("/login")} className="min-h-[44px] px-5 text-sm text-[#514636] underline underline-offset-2">I already use Face ID on this phone</button>);
  }

  // Someone else's link on a phone already signed in: ask before switching who this phone is
  if (tripInfo.personalInvite && tripInfo.expectedName && user &&
      user.displayName.toLowerCase() !== tripInfo.expectedName.toLowerCase()) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#faf8f5] p-6">
        <div className="max-w-sm w-full text-center">
          <h1 className="text-xl font-medium text-[#3a3128] mb-2">This link is for {tripInfo.expectedName}</h1>
          <p className="text-sm text-[#6b5d4a] mb-6">
            This phone is signed in as {user.displayName}. Switching signs this phone in as {tripInfo.expectedName} instead.
          </p>
          <button
            onClick={() => navigate("/")}
            className="min-h-[44px] px-5 rounded-xl bg-[#514636] text-white text-sm w-full mb-2"
          >
            Stay as {user.displayName}
          </button>
          <button
            onClick={() => handleJoin()}
            disabled={joining}
            className="min-h-[44px] px-5 rounded-xl border border-[#d6ccbc] text-[#514636] text-sm w-full disabled:opacity-60"
          >
            {joining ? "Switching…" : `Switch to ${tripInfo.expectedName}`}
          </button>
          {error && <p className="text-sm text-[#8a3a2a] mt-3">{error}</p>}
        </div>
      </div>
    );
  }

  // Personal invite — auto-identify, one-tap join
  if (tripInfo.personalInvite && tripInfo.expectedName) {
    // (a trip built from a plan is named by this person's own countries: someone who flies home before Japan is invited to
    //  "Vietnam and Cambodia". Ken, Dec 8 2026: "Invitation: only countries the person visits on there own invitation."
    //  Her Guide's trip, or a name the plan doesn't list, keeps the trip's name. Batch 158)
    const ownCountries = tripInfo.countries && tripInfo.countries.length > 0 ? namesInWords(tripInfo.countries) : "";
    const ownTrip = ownCountries || tripInfo.tripName;
    // (under their own countries the dates are their own days: the whole trip's "December 14 – January 8" under "Vietnam and
    //  Cambodia" took in the days in Japan. With the trip's name as the title, both lines stay as they were.)
    const ownDates = ownCountries && tripInfo.myDateRange ? tripInfo.myDateRange : null;
    // (a link to follow from home: the page is about the people followed. "Ken and Larisa's trip")
    const theirs = tripInfo.following?.length ? `${namesAnd(tripInfo.following)}'s trip` : "";
    if (tripInfo.alreadyClaimed) {
      return (
        <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#faf8f5] p-6">
          <div className="max-w-sm w-full text-center">
            <h1 className="text-2xl font-light text-[#3a3128] mb-1">
              Hi, {tripInfo.expectedName}
            </h1>
            <p className="text-sm text-[#6b5d4a] mb-6">
              This opens <span data-invite-title>{theirs || ownTrip}</span>{ownDates || tripInfo.dateRange ? ` (${ownDates || tripInfo.dateRange})` : ""} on this phone.
            </p>
            <button
              onClick={() => handleJoin()}
              disabled={joining}
              className="px-6 py-3 rounded-xl bg-[#514636] text-white text-base w-full disabled:opacity-60"
            >
              {joining ? "Opening..." : theirs ? "Let’s “go!”" : "Let's go"}
            </button>
            {whatsNext}
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#faf8f5] p-6">
        <div className="max-w-sm w-full text-center">
          {/* City destination photo */}
          {cityPhoto && (
            <div className="mb-4 rounded-xl overflow-hidden h-32">
              <img src={cityPhoto} alt="" className="w-full h-full object-cover" />
            </div>
          )}

          <p className="text-sm text-[#6b5d4a] mb-2">{theirs ? "Follow along from home" : "You're invited to"}</p>
          <h1 className="text-2xl font-light text-[#3a3128] mb-1" data-invite-title>
            {theirs || ownTrip}
          </h1>
          <p className="text-lg text-[#514636] mb-4">
            Welcome, {tripInfo.expectedName}!
          </p>

          {/* Trip snapshot */}
          {(tripInfo.cityCount || tripInfo.experienceCount || tripInfo.dateRange) && (
            <div className="mb-6 px-4 py-3 bg-white rounded-lg border border-[#f0ece5] text-sm text-[#6b5d4a]">
              {theirs && ownCountries && <p data-invite-countries>{ownCountries}</p>}
              {ownDates ? <p data-invite-dates>{ownDates}</p> : (
                <>
                  {tripInfo.dateRange && <p data-invite-dates>{tripInfo.dateRange}</p>}
                  {tripInfo.myDateRange && !theirs && <p>Your days: {tripInfo.myDateRange}</p>}
                </>
              )}
              {/* (the title above names this person's own countries, so the count of every city is not shown: "7 cities ·
                  8 ideas saved so far" counted Japan and Ho Chi Minh City for people who never go; Batches 157 and 158) */}
              {!ownCountries && (tripInfo.cityCount ?? 0) > 0 && (
                <p className="mt-0.5">
                  {tripInfo.cityCount} {tripInfo.cityCount === 1 ? "city" : "cities"}
                  {tripInfo.experienceCount && tripInfo.experienceCount > 0
                    ? ` · ${tripInfo.experienceCount} ideas saved so far`
                    : ""}
                </p>
              )}
            </div>
          )}

          {!theirs && tripInfo.currentMembers.length > 0 && (
            <p className="text-xs text-[#6b5d4a] mb-6">
              {tripInfo.currentMembers.join(", ")} {tripInfo.currentMembers.length === 1 ? "is" : "are"} already here
            </p>
          )}

          <button
            onClick={() => handleJoin()}
            disabled={joining}
            className="px-6 py-3.5 rounded-xl bg-[#514636] text-white text-base font-medium w-full disabled:opacity-60 active:scale-95 transition-transform"
          >
            {/* (Ken, Dec 18 2026, on someone following from home: "People say home don't really go anywhere so it's fun
                but not literal. At minimum, Put go in quotes like Let's "go!"") */}
            {joining ? (theirs ? "Opening..." : "Joining...") : theirs ? "Let’s “go!”" : "Let's go"}
          </button>
          {whatsNext}

          <p className="text-xs text-[#6b5d4a] mt-4" data-invite-what>
            {theirs
              ? "Where they are each day, their flights and hotels, and the weather there. Nothing you do in Wander changes their plan."
              : `${tripInfo.plan ? "The plan" : "Larisa's Guide"} on your phone: every day of the trip, where you sleep, and Scout for questions`}
          </p>

          {error && <p className="text-sm text-red-500 mt-4">{error}</p>}
        </div>
      </div>
    );
  }

  // If already logged in — offer to join directly
  if (user) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#faf8f5] p-6">
        <div className="max-w-sm w-full text-center">
          <h1 className="text-2xl font-light text-[#3a3128] mb-1">Join Trip</h1>
          <p className="text-lg text-[#514636] mb-6">{tripInfo.tripName}</p>

          {tripInfo.currentMembers.includes(user.displayName) ? (
            <>
              <p className="text-sm text-[#6b5d4a] mb-4">You're already part of this trip.</p>
              <button
                onClick={() => navigate("/")}
                className="px-5 py-2.5 rounded-xl bg-[#514636] text-white text-sm"
              >
                Go to Trip
              </button>
            </>
          ) : (
            <>
              <p className="text-sm text-[#6b5d4a] mb-6">
                Join as <strong>{user.displayName}</strong>?
              </p>
              <button
                onClick={() => handleJoin(user.displayName)}
                disabled={joining}
                className="px-5 py-3 rounded-xl bg-[#514636] text-white text-sm w-full disabled:opacity-60"
              >
                {joining ? "Joining..." : `Join as ${user.displayName}`}
              </button>
            </>
          )}

          {error && <p className="text-sm text-red-500 mt-4">{error}</p>}
        </div>
      </div>
    );
  }

  // Not logged in — show expected names to tap, or enter custom name
  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#faf8f5] p-6">
      <div className="max-w-sm w-full text-center">
        <h1 className="text-2xl font-light text-[#3a3128] mb-1">
          You're Invited
        </h1>
        <p className="text-lg text-[#514636] mb-2">{tripInfo.tripName}</p>

        {tripInfo.currentMembers.length > 0 && (
          <p className="text-xs text-[#6b5d4a] mb-6">
            {tripInfo.currentMembers.join(", ")} {tripInfo.currentMembers.length === 1 ? "is" : "are"} already here
          </p>
        )}

        {tripInfo.expectedNames.length > 0 && (
          <>
            <p className="text-sm text-[#6b5d4a] mb-3">Tap your name to join:</p>
            <div className="grid grid-cols-2 gap-3 mb-6">
              {tripInfo.expectedNames.map((name) => (
                <button
                  key={name}
                  onClick={() => handleJoin(name)}
                  disabled={joining}
                  className="py-3 px-3 rounded-xl text-base font-medium bg-white border border-[#e0d8cc] text-[#3a3128] hover:bg-[#f0ece5] active:scale-95 transition-all disabled:opacity-60"
                >
                  {name}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3 mb-4">
              <div className="flex-1 h-px bg-[#e0d8cc]" />
              <span className="text-xs text-[#6b5d4a]">or</span>
              <div className="flex-1 h-px bg-[#e0d8cc]" />
            </div>
          </>
        )}

        <p className="text-sm text-[#6b5d4a] mb-3">
          {tripInfo.expectedNames.length > 0 ? "Enter a different name:" : "Enter your name to join:"}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleJoin(customName);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Your name"
            className="flex-1 px-4 py-3 rounded-xl border border-[#e0d8cc] bg-white text-[#3a3128] text-sm focus:outline-none focus:ring-2 focus:ring-[#514636]/30"
            disabled={joining}
          />
          <button
            type="submit"
            disabled={joining || !customName.trim()}
            className="px-5 py-3 rounded-xl bg-[#514636] text-white text-sm disabled:opacity-60"
          >
            {joining ? "..." : "Join"}
          </button>
        </form>

        {error && <p className="text-sm text-red-500 mt-4">{error}</p>}

        <p className="text-xs text-[#6b5d4a] mt-8">
          Lost access?{" "}
          Ask your trip planner to send you a new link.
        </p>
      </div>
    </div>
  );
}
