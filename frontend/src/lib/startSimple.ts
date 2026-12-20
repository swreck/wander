/**
 * Start simple, see value, then see more (Batches 224 to 226; trip-data/december-plan/start-simple-plan.md). Ken (Dec 18
 * 2026): "look for ways to enhance wander's and/or scouts proactive ability help people to start simple, see value, then
 * see more." All of it sits behind this one switch. Production builds without VITE_START_SIMPLE, so every screen is
 * exactly as it was until Ken has seen the pictures and said yes; going live is one commit that makes it true.
 *
 * The switch's value (Batch 232n; Ken, Dec 20 2026: "I approve the deployed improvements"): unset or empty, off, and the
 * build byte for byte production's; "all" (or "1", the value earlier builds used) on for everyone; any other value a
 * comma list of account names, on only for a person signed in under one of them. The list lives only in the deploy's
 * environment, never in the repo. It is decided once, when Wander loads, for the person signed in on the phone then:
 * before anyone is known (an invitation, a first open) every screen is production's. A person signing in on the phone,
 * where someone else or no one was, loads Wander again when the answer is not the same for them (components/BottomNav;
 * pages/LoginPage for Face ID, Batch 232o; the invitation's own page loads it again after its sign-in).
 */
// (each test reads import.meta.env itself, never through a variable, so that a build with the switch unset folds every
// one of them to false and leaves out all that sits behind them: that build is byte for byte production's)

/** A build whose switch holds a list of names (false when it is unset, "all" or "1", the value earlier builds used) */
export const SWITCH_LIST: boolean = !!import.meta.env.VITE_START_SIMPLE && import.meta.env.VITE_START_SIMPLE !== "all" && import.meta.env.VITE_START_SIMPLE !== "1";

/** Whether this build gives the start-simple screens to the person signed in under this name */
export function simpleFor(name: string | null | undefined): boolean {
  if (import.meta.env.VITE_START_SIMPLE === "all" || import.meta.env.VITE_START_SIMPLE === "1") return true;
  const want = (name || "").trim().toLowerCase();
  return !!import.meta.env.VITE_START_SIMPLE && !!want && String(import.meta.env.VITE_START_SIMPLE).split(",").some((n) => n.trim().toLowerCase() === want);
}

/** The name signed in on this phone when Wander loaded, or null when no one was */
export const SIGNED_IN_AT_LOAD: string | null = !!import.meta.env.VITE_START_SIMPLE && import.meta.env.VITE_START_SIMPLE !== "all" && import.meta.env.VITE_START_SIMPLE !== "1" ? (() => {
  try { return localStorage.getItem("wander_token") ? localStorage.getItem("wander_user") || null : null; } catch { return null; }
})() : null;

export const START_SIMPLE: boolean = import.meta.env.VITE_START_SIMPLE === "1" || import.meta.env.VITE_START_SIMPLE === "all" ? true
  : import.meta.env.VITE_START_SIMPLE ? simpleFor(SIGNED_IN_AT_LOAD) : false;

/** A person just signed in whose Home is not this load's (a list build): Wander loads again for them */
export const reloadsFor = (name: string | null | undefined): boolean => SWITCH_LIST && simpleFor(name) !== START_SIMPLE;
// Until that load has happened the phone shows only the app's background (Batch 232p; reader-13, Batch 232o's 2b). On a
// slow signal the new page took a second and a half to come, and the old page drew Home as this load has it for the
// person (production's Home for Ken, with a WanderMint card over it) before the one he ends on. The sign-in page says it
// is signing someone in before it asks (`signingInHere`), so the first drawing with that person already knows: no screen
// is drawn for them by this load at all (App's QuietWhileLeaving). (Not in the sign-in code itself: an import there
// changed the unset build; Batch 232n.)
let signingIn = false;
export function signingInHere(on: boolean) { signingIn = on; }
/** This load draws nothing for the person now signed in: they signed in on the sign-in page and their Home is not this
 *  load's, so Wander is loading again for them */
export const leavingForReload = (name: string | null | undefined): boolean => signingIn && !!name && reloadsFor(name);

/** Home's two designs, drawn for the fresh judge from the same data (the weather page was won this way): "A" puts today
 *  first and the map under it, "B" keeps the map first at 150 pt. A build picks one with VITE_SIMPLE_HOME=B; A otherwise. */
export const SIMPLE_HOME: "A" | "B" = import.meta.env.VITE_SIMPLE_HOME === "B" ? "B" : "A";
