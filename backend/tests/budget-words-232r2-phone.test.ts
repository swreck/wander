/**
 * Batch 232r PART TWO, Q9 (finding 26), the family Budget. Met: "kept by you" read as private. Fixed means: an entry says
 * who added it ("added by you", "added by Larisa"), and an entry's words open it as its arrow does (the whole row is the
 * button under the words; the walk taps the words themselves). The third part (two families owe the same) is the lead's:
 * the code's rule for a tie is the order of the trip's families, which is arbitrary, so no words were written for it.
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const page = fs.readFileSync(`${SRC}/pages/FamilyBudget.tsx`, "utf-8");

describe("the family Budget's entries", () => {
  it("say who added them", () => {
    expect(page).toContain('added by {first(x.addedByName) === first(me) ? "you" : x.addedByName}</p>');
    expect(page).toContain("{x.addedByName} added this one. Ask {x.addedByName} if it needs changing.");
    expect(page).not.toMatch(/kept by \{|kept by \$\{|kept this one/);
  });
  it("the whole row is the button that opens an entry; the words lie over it and let a tap through", () => {
    expect(page).toMatch(/onClick=\{\(\) => setSheet\(\{ id: x\.id \}\)\} aria-label=\{`Change \$\{x\.party\}'s/);
    expect(page).toMatch(/className="absolute inset-0 w-full flex items-center justify-end pr-3/);
    expect(page).toMatch(/<div className="relative pointer-events-none pl-4 pr-8 py-3">/);
  });
});
