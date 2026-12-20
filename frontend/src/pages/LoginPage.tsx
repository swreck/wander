import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useLocation, useNavigate } from "react-router-dom";
import { deviceSupportsPasskeys, isUserCancel, reportPasskeyProblem } from "../lib/passkeys";
import { isHomeScreenApp } from "../components/AddToHomeScreen";
import { isPlanTrip, phoneHasOpenedATrip } from "../lib/planTrip";
// (Batch 232o: a build whose switch holds a list of names decides the new screens when Wander loads, for the person signed
// in then. Signing in here, where no one or someone else was, Wander loads again when the answer is not the same for the
// person now signed in, so their first Home is the right one; lib/startSimple. A build without a list has none of it)
import { START_SIMPLE, SWITCH_LIST, simpleFor, signingInHere } from "../lib/startSimple";

interface TravelerOption {
  id: string;
  displayName: string;
}

// Pick a stable photo per day (not random per render)
const PHOTOS = [
  "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1200&q=80",
  "https://images.unsplash.com/photo-1528164344705-47542687000d?w=1200&q=80",
  "https://images.unsplash.com/photo-1545569341-9eb8b30979d9?w=1200&q=80",
  "https://images.unsplash.com/photo-1524413840807-0c3cb6fa808d?w=1200&q=80",
];
const PHOTO_URL = PHOTOS[new Date().getDate() % PHOTOS.length];

export default function LoginPage() {
  const { login, loginWithPasskey } = useAuth();
  const navigate = useNavigate();
  const signedOut = !!(useLocation().state as { signedOut?: boolean } | null)?.signedOut;
  const [error, setError] = useState("");
  const [signing, setSigning] = useState<string | null>(null);
  const [nameLogin, setNameLogin] = useState(false);
  const [travelers, setTravelers] = useState<TravelerOption[]>([]);
  const [canUseFaceId, setCanUseFaceId] = useState(true);
  const [inHomeScreenApp] = useState(isHomeScreenApp);

  useEffect(() => {
    deviceSupportsPasskeys().then(setCanUseFaceId);
    // Name sign-in exists only for local development and tests; production uses Face ID.
    fetch("/api/auth/login-methods")
      .then((r) => r.json())
      .then((m: { nameLogin?: boolean }) => {
        if (!m?.nameLogin) return;
        setNameLogin(true);
        return fetch("/api/auth/travelers")
          .then((r) => r.json())
          .then((data: TravelerOption[]) => setTravelers(Array.isArray(data) ? data : []));
      })
      .catch(() => {});
  }, []);

  async function handleFaceId() {
    setError("");
    setSigning("faceid");
    // (said before asking: if the person's Home is not this load's, the phone shows only the app's background until the
    // load below has happened; lib/startSimple leavingForReload, Batch 232p)
    signingInHere(true);
    try {
      await loginWithPasskey();
      if (SWITCH_LIST && simpleFor(localStorage.getItem("wander_user")) !== START_SIMPLE) { window.location.replace("/"); return; }
      signingInHere(false);
      navigate("/");
    } catch (err) {
      signingInHere(false);
      if (isUserCancel(err)) {
        // iPhones report "closed" and "no Wander Face ID on this phone" the same way — cover both
        // (in the Home Screen app the steps are already on the screen, just above — not said twice)
        setError(inHomeScreenApp
          ? "Face ID didn't sign you in. If this phone hasn't used Wander before, set it up in Safari first, as above."
          : "Face ID didn't sign you in. If this phone hasn't used Wander before, open the link Ken or Larisa sent you.");
      } else {
        reportPasskeyProblem("sign-in", err);
        // Wander's own messages are written for people; the phone's are not (they carry a code)
        const fromWander = !(err as { code?: string }).code && (err as Error).message;
        setError(fromWander || "Face ID didn't work on this phone. Try again, or open your personal link.");
      }
    } finally {
      setSigning(null);
    }
  }

  async function handleName(traveler: TravelerOption) {
    setError("");
    setSigning(traveler.displayName);
    signingInHere(true);
    try {
      await login(traveler.displayName);
      if (SWITCH_LIST && simpleFor(localStorage.getItem("wander_user")) !== START_SIMPLE) { window.location.replace("/"); return; }
      signingInHere(false);
      navigate("/");
    } catch {
      signingInHere(false);
      setError("Couldn't sign in. Try again.");
    } finally {
      setSigning(null);
    }
  }

  return (
    <div
      className="min-h-[100dvh] relative flex flex-col items-center justify-end overflow-hidden bg-[#3a3128]"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 64px)" }}
    >
      {/* Background photo — always in DOM, no JS loading, no transitions.
          Browser handles loading natively; dark bg shows until image arrives. */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `url(${PHOTO_URL})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      {/* Gradient overlay for text legibility */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

      <div className="relative z-10 w-full max-w-xs text-center px-4">
        <h1 className="text-4xl font-light tracking-tight text-white mb-1 drop-shadow-lg">
          Wander
        </h1>
        <p className="text-sm text-white/80 mb-8" role={signedOut ? "status" : undefined}>
          {signedOut ? "You're signed out. Face ID brings you back." : isPlanTrip() || !phoneHasOpenedATrip() ? "The plan, on your phone" : "Larisa's Japan Guide, on your phone"}
        </p>

        {canUseFaceId ? (
          <button
            onClick={handleFaceId}
            disabled={signing !== null}
            className="w-full min-h-[52px] py-4 px-3 rounded-xl text-base font-medium bg-white text-[#3a3128]
                       active:scale-95 transition-transform disabled:opacity-60"
          >
            {signing === "faceid" ? "Checking…" : "Sign in with Face ID"}
          </button>
        ) : (
          <p className="text-sm text-white/85 leading-relaxed">
            This browser can't use Face ID. Open your personal Wander link instead.
          </p>
        )}

        {/* (in the Home Screen app a link opens Safari, not here — so say where setting up happens; Oct 2, Larisa) */}
        <p className="text-sm text-white/70 mt-4 leading-relaxed">
          {inHomeScreenApp
            ? "First time on this phone? Open the link or code you were sent. It opens in Safari: tap Let's go, then Set up Face ID. After that, Face ID works here too."
            : "First time on this phone? Open your personal Wander link, then set up Face ID."}
        </p>

        {nameLogin && travelers.length > 0 && (
          <div className="mt-6">
            <p className="text-xs text-white/60 mb-2">Test sign-in (not available in the live app)</p>
            <div className="grid grid-cols-2 gap-3">
              {travelers.map((t) => (
                <button
                  key={t.id}
                  onClick={() => handleName(t)}
                  disabled={signing !== null}
                  className={`min-h-[44px] py-3 px-3 rounded-xl text-base font-medium backdrop-blur-md
                    ${signing === t.displayName
                      ? "bg-white text-[#3a3128] scale-95"
                      : "bg-white/15 text-white border border-white/30 active:scale-95"
                    }
                    disabled:opacity-60`}
                >
                  {signing === t.displayName ? "..." : t.displayName}
                </button>
              ))}
            </div>
          </div>
        )}

        {error && (
          <p className="text-sm text-red-200 mt-4" role="alert">{error}</p>
        )}
      </div>
    </div>
  );
}
