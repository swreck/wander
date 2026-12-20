/**
 * Batch 232n: the new first screen for named people first. Ken (Dec 20 2026): "I approve the deployed improvements."
 * Larisa uses production every day and is never moved to a Home he has not approved, so the start-simple switch takes a
 * value: unset or empty, off (the build byte for byte production's); "all", or "1" as earlier builds used, on for
 * everyone; any other value a comma list of account names, on only for a person signed in under one of them. It is
 * decided when Wander loads, for the person signed in on the phone then; before anyone is known, production's screens.
 * (The builds themselves are compared file by file in the batch's notes: unset against 232l-2's switch-off build, "all"
 * and "1" against its switch-on build.)
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import fs from "node:fs";

type Switch = { START_SIMPLE: boolean; SWITCH_LIST: boolean; SIGNED_IN_AT_LOAD: string | null; simpleFor: (n: string | null | undefined) => boolean };
/** The switch as a build with this value loads it on a phone where this person (or no one) is signed in */
async function load(value: string, phone: { token?: string; user?: string } = {}): Promise<Switch> {
  vi.resetModules();
  vi.stubEnv("VITE_START_SIMPLE", value);
  const kept: Record<string, string> = {};
  if (phone.token) kept.wander_token = phone.token;
  if (phone.user) kept.wander_user = phone.user;
  vi.stubGlobal("localStorage", { getItem: (k: string) => (k in kept ? kept[k] : null) });
  return (await import("../../frontend/src/lib/startSimple.ts")) as unknown as Switch;
}
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("unset or empty: off for everyone, as production", () => {
  it("Ken signed in: production's screens", async () => {
    const s = await load("", { token: "t", user: "Ken" });
    expect(s.START_SIMPLE).toBe(false);
    expect(s.SWITCH_LIST).toBe(false);
    expect(s.simpleFor("Ken")).toBe(false);
  });
});

describe("\"all\", and \"1\" as earlier builds used: on for everyone", () => {
  for (const value of ["all", "1"]) {
    it(`${value}: Larisa, Andy and a phone with no one signed in all get the new screens`, async () => {
      for (const phone of [{ token: "t", user: "Larisa" }, { token: "t", user: "Andy" }, {}]) {
        const s = await load(value, phone);
        expect(s.START_SIMPLE).toBe(true);
        expect(s.SWITCH_LIST).toBe(false);
      }
    });
  }
});

describe("a list of names: on only for a person signed in under one of them", () => {
  it("the list holds Ken: Ken's phone gets the new screens; Larisa's gets production's", async () => {
    expect((await load("Ken", { token: "t", user: "Ken" })).START_SIMPLE).toBe(true);
    expect((await load("Ken", { token: "t", user: "Larisa" })).START_SIMPLE).toBe(false);
  });
  it("before anyone is known (an invitation, a phone with no sign-in): production's", async () => {
    expect((await load("Ken", {})).START_SIMPLE).toBe(false);
    // (a name left on the phone with no sign-in is no one)
    expect((await load("Ken", { user: "Ken" })).START_SIMPLE).toBe(false);
  });
  it("names are matched whole, with case and spaces ignored; a part of a name is not the name", async () => {
    const s = await load(" ken , Larisa ", { token: "t", user: "Larisa" });
    expect(s.START_SIMPLE).toBe(true);
    expect(s.simpleFor("KEN")).toBe(true);
    expect(s.simpleFor("Ke")).toBe(false);
    expect(s.simpleFor("Julie")).toBe(false);
    expect(s.simpleFor("")).toBe(false);
    expect(s.SWITCH_LIST).toBe(true);
    expect(s.SIGNED_IN_AT_LOAD).toBe("Larisa");
  });
});

describe("someone else signing in on the same phone loads Wander again when their answer is not the same", () => {
  const bar = fs.readFileSync(new URL("../../frontend/src/components/BottomNav.tsx", import.meta.url), "utf-8");
  it("the bar, mounted on every screen once someone is signed in, holds the check, only in a build with a list", () => {
    expect(bar).toContain("SWITCH_LIST && useEffect(() => {");
    expect(bar).toContain("if (!SIGNED_IN_AT_LOAD || !now || now === SIGNED_IN_AT_LOAD) return;");
    expect(bar).toContain("if (simpleFor(now) !== START_SIMPLE) window.location.reload();");
    // (above the bar's one early return, as every hook must be)
    expect(bar.indexOf("SWITCH_LIST && useEffect(")).toBeLessThan(bar.indexOf("if (location.pathname === \"/login\" || location.pathname.startsWith(\"/join\")) return null;"));
  });
  it("and not in the sign-in code: an import there changed the unset build, which must stay production's", () => {
    const auth = fs.readFileSync(new URL("../../frontend/src/contexts/AuthContext.tsx", import.meta.url), "utf-8");
    expect(auth).not.toContain("startSimple");
  });
});
