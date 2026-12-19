/**
 * The notes-caret report's new fields (Batch 227, Dec 19 2026). Ken's note box showed no cursor; the report his phone sends
 * when the box is tapped now also says whether the box held the focus, where its cursor was (two numbers), whether the
 * page had the focus, and the milliseconds since Wander came to the front and since Talk stopped.
 *
 * The answers below were written before the route was changed: each new field reaches the log line in its own shape;
 * a field in the wrong shape (words where a number goes, a negative or fractional time) is left out; no words anyone
 * wrote ever reach the log. Pcnote is a made-up traveler with no row in the test copy.
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import request from "supertest";

process.env.JWT_SECRET = "test-secret-notes-caret";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");

const token = signToken({ code: "pcnote", displayName: "Pcnote" });
const send = async (body: Record<string, unknown>) => {
  const lines: string[] = [];
  const spy = vi.spyOn(console, "log").mockImplementation((...a: unknown[]) => { lines.push(a.map(String).join(" ")); });
  const res = await request(app).post("/api/phone-reports").set("Authorization", `Bearer ${token}`).send(body);
  spy.mockRestore();
  return { status: res.status, line: lines.find((l) => l.startsWith("[phone] ")) || "" };
};

afterEach(() => vi.restoreAllMocks());

describe("notes-caret report", () => {
  it("carries the focus, the cursor, the page's focus and the two times", async () => {
    const { status, line } = await send({ what: "notes-caret", when: "focus", sy: 0, vvTop: 0, vvH: 0, inner: 714, boxTop: 288, boxBottom: 412,
      jump: 0, holds: 0, active: true, selStart: 24, selEnd: 24, docFocus: false, sinceShown: 812, sinceTalk: 140000 });
    expect(status).toBe(204);
    expect(line).toBe("[phone] Pcnote notes-caret when=focus sy=0 vvTop=0 vvH=0 inner=714 boxTop=288 boxBottom=412 jump=0 holds=0 active=true selStart=24 selEnd=24 docFocus=false sinceShown=812 sinceTalk=140000");
  });

  it("a report without Talk's time is told as it is (Talk not used this visit)", async () => {
    const { line } = await send({ what: "notes-caret", when: "settled", active: false, selStart: 0, selEnd: 3, docFocus: true, sinceShown: 0 });
    expect(line).toBe("[phone] Pcnote notes-caret when=settled active=false selStart=0 selEnd=3 docFocus=true sinceShown=0");
  });

  it("leaves out a field in the wrong shape, and never logs anyone's words", async () => {
    const { status, line } = await send({ what: "notes-caret", when: "focus", active: "yes", selStart: "Rode out along the river", selEnd: "4",
      docFocus: 1, sinceShown: -5, sinceTalk: 1.5, text: "Rode out along the river road" });
    expect(status).toBe(204);
    expect(line).toBe("[phone] Pcnote notes-caret when=focus");
    expect(line).not.toContain("Rode");
  });
});
