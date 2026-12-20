/**
 * Batch 232o: the first Home after a Face ID sign-in into a Home Screen app that holds no copy of the plan. A person signed
 * out, opens the icon, signs in with Face ID: Wander goes to Home with no copy of the plan on the phone.
 * 1. The map: its own days were worked out once, from the phone's copy, so when Home's day list came before the plan's
 *    lines it drew the whole group's route and kept it until the next open. Now worked out again when the plan arrives.
 *    (The same component in both builds.)
 * 2. The bar (switch on): it read the person's first day from the phone's copy when Home noted the trip, before Home had
 *    fetched the copy, and kept none, so Convert and Phrases stayed off. Now it reads it again once the plan is here.
 * 3. A build whose switch holds a list of names decides the new screens when Wander loads, for whoever is signed in then
 *    (no one, on the sign-in page). The sign-in page now loads Wander again when the answer is not the same for the person
 *    now signed in, so their first Home is the right one; the switch-off build has none of it.
 * The walks (scratchpad b232o) show each on a phone; these read the code. B232O_SRC: another copy of frontend/src.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const SRC = process.env.B232O_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const src = (p: string) => readFileSync(`${SRC}/${p}`, "utf8");
const map = src("components/HomeTripMap.tsx");
const bar = src("components/SimpleBar.tsx");
const login = src("pages/LoginPage.tsx");
const nav = src("components/BottomNav.tsx");

describe("1. the map works out the person's own days again when the plan arrives", () => {
  it("the plan as it arrives is kept, for this trip", () => {
    expect(map).toContain("const [arrived, setArrived] = useState<{ tripId: string; data: TripGuideData } | null>(null);");
    // (and again when the plan reaches a phone that had been refused it: Batch 232p, plan-refused-232p-phone.test.ts)
    expect(map).toContain("const get = () => guideData(tripId).then((g) => { if (!live) return; if (g?.trip.timeZone) setZone(g.trip.timeZone); if (g) setArrived({ tripId, data: g }); }).catch(() => { /* Japan time */ });");
    expect(map).toContain("window.addEventListener(PLAN_ARRIVED, came);");
    expect(map).toContain("const planNow = (): TripGuideData | null => (arrived && arrived.tripId === tripId ? arrived.data : null) || savedGuideData(tripId);");
  });
  it("the person's own days are worked out from it, again when it arrives", () => {
    const mine = map.slice(map.indexOf("const mineDays = useMemo(() => {"), map.indexOf("// The stops in the order they're visited"));
    expect(mine).toContain("ownCityDays(planNow(), me, days)");
    expect(mine).toContain("}, [tripId, me, days, arrived]);");
    expect(mine).not.toContain("savedGuideData(tripId)");
  });
  it("and the still-at-home test that hides today's stop", () => {
    const here = map.slice(map.indexOf("const noHere = useMemo(() => {"), map.indexOf("const mineDays = useMemo(() => {"));
    expect(here).toContain("const g = planNow();");
    expect(here).toContain("}, [tripId, me, today, zone, arrived]);");
  });
});

describe("2. the bar reads the person's first day again once Home has the plan", () => {
  it("a trip noted after the bar first looked: it fetches the plan and reads its facts again, for that trip only", () => {
    const hook = bar.slice(bar.indexOf("export function useSimpleBar("), bar.indexOf("// Budget is used on any visit to it"));
    expect(hook).toContain("if (n) guideData(n).then(() => { if (live && tripIdNow() === n) setFacts(factsOf(n, me)); }).catch(() => { /* the phone's copy */ });");
    expect(hook).toContain('window.addEventListener("wander:data-changed", onChange);');
    // (still behind the switch: with it off, none of this runs)
    expect(hook.indexOf("if (!START_SIMPLE) return;")).toBeLessThan(hook.indexOf("const onChange = () => {"));
  });
});

describe("3. after Face ID on a build with a list of names, the first Home is the one for the person signed in", () => {
  it("the sign-in page loads Wander again when the person's answer is not the build's at load, for Face ID and for a name", () => {
    // (and, Batch 232p, the page says it is signing someone in, so this load draws nothing for them: signingInHere)
    expect(login).toContain('import { START_SIMPLE, SWITCH_LIST, simpleFor, signingInHere } from "../lib/startSimple";');
    const rule = 'if (SWITCH_LIST && simpleFor(localStorage.getItem("wander_user")) !== START_SIMPLE) { window.location.replace("/"); return; }';
    expect(login.split(rule).length - 1).toBe(2);
    const faceId = login.slice(login.indexOf("async function handleFaceId()"), login.indexOf("async function handleName("));
    expect(faceId.indexOf("await loginWithPasskey();")).toBeLessThan(faceId.indexOf(rule));
    expect(faceId.indexOf(rule)).toBeLessThan(faceId.indexOf('navigate("/");'));
  });
  it("the bar's rule for someone else signing in is unchanged (no reload on a phone whose name was not kept)", () => {
    expect(nav).toContain("if (!SIGNED_IN_AT_LOAD || !now || now === SIGNED_IN_AT_LOAD) return;");
    expect(nav).toContain("if (simpleFor(now) !== START_SIMPLE) window.location.reload();");
  });
});
