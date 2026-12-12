/**
 * Home's to-dos row (frontend/src/lib/todoSummary.ts, Dec 11 2026): how many to-dos and deadlines are yours and open,
 * and which comes first — the same reckoning as the to-dos screen. Ken's words: "I'd forgotten there were to do items
 * and see that's where the new items went." Read straight from the phone's own file, as rates-phone.test.ts does.
 * Synthetic rows only: Ken, Larisa, Andy and made-up names.
 */
import { describe, it, expect } from "vitest";

(globalThis as any).localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const S = await import("../../frontend/src/lib/todoSummary.ts");
const M = await import("../../frontend/src/lib/actionMarks.ts");

const NOW = new Date("2026-12-11T19:30:00-08:00");
const row = (o: Partial<{ id: string; action: string; owner: string; dueDate: string | null; status: string; sheetRowRef: string | null; remindAt: string | null }>) =>
  ({ id: "r", action: "Something", owner: "Ken", dueDate: null, status: "open", sheetRowRef: null, remindAt: null, ...o });
const deadline = (o: Record<string, unknown>) => ({ id: "d", kind: "deadline", title: "Pay the balance", date: "2026-12-15", forWhom: null, ...o }) as any;
const none = new Map();

describe("todoSummary", () => {
  it("Ken's three reminders: three for him, the soonest reminder first", () => {
    const rows = [
      row({ id: "a", action: "ZIPAIR mobile check-in", remindAt: "2027-01-07T12:30:00Z" }),
      row({ id: "b", action: "Narita Terminal 1, North Wing", remindAt: "2027-01-08T01:00:00Z" }),
      row({ id: "c", action: "Verify ZIPAIR meals and blanket kits", remindAt: "2027-01-05T10:00:00Z" }),
    ];
    const s = S.todoSummary(rows, [], none, "Ken", "Asia/Tokyo", NOW);
    expect(s.count).toBe(3);
    expect(s.next).toEqual({ title: "Verify ZIPAIR meals and blanket kits", day: "2027-01-05" });
  });

  it("someone else's to-do and a done one don't count; a ticked one of hers doesn't either", () => {
    const rows = [row({ owner: "Larisa" }), row({ status: "done" }), row({ id: "x", sheetRowRef: "Actions!A4", owner: "KR" })];
    const marks = new Map([[M.todoKey({ id: "x", sheetRowRef: "Actions!A4" }), { key: "k", label: "", byName: "Ken", at: "2026-12-10T00:00:00Z" }]]);
    expect(S.todoSummary(rows, [], marks, "Ken", "Asia/Tokyo", NOW)).toEqual({ count: 0, next: null });
  });

  it("a group to-do added in Wander is everyone's", () => {
    expect(S.todoSummary([row({ owner: "Both" })], [], none, "Pat", "Asia/Tokyo", NOW).count).toBe(1);
  });

  it("her 'Both' is Andy and Larisa, not Ken", () => {
    const rows = [row({ owner: "Both", sheetRowRef: "Actions!A9" })];
    expect(S.todoSummary(rows, [], none, "Ken", "Asia/Tokyo", NOW).count).toBe(0);
    expect(S.todoSummary(rows, [], none, "Andy", "Asia/Tokyo", NOW).count).toBe(1);
  });

  it("a deadline that asks something and names no one counts, and leads when it's sooner", () => {
    const s = S.todoSummary([row({ remindAt: "2027-01-05T10:00:00Z" })], [deadline({})], none, "Ken", "Asia/Tokyo", NOW);
    expect(s.count).toBe(2);
    expect(s.next).toEqual({ title: "Pay the balance", day: "2026-12-15" });
  });

  it("a deadline that asks nothing, one for someone else, one past or ticked, one beyond two weeks: none count", () => {
    const items = [
      deadline({ title: "Free cancellation ends" }),
      deadline({ title: "Pay the deposit", forWhom: "Larisa" }),
      deadline({ title: "Book the boat", date: "2026-12-01" }),
      deadline({ title: "Confirm the van", date: "2027-01-02" }),
      deadline({ title: "Call the hotel", date: "2026-12-16" }),
    ];
    const marks = new Map([[M.deadlineKey({ title: "Call the hotel", date: "2026-12-16" }), { key: "k", label: "", byName: "Ken", at: "2026-12-10T00:00:00Z" }]]);
    expect(S.todoSummary([], items, marks, "Ken", "Asia/Tokyo", NOW).count).toBe(0);
  });

  it("a to-do past its date leads only when nothing is ahead", () => {
    const old = row({ id: "o", action: "Old one", dueDate: "2026-12-01" });
    const ahead = row({ id: "n", action: "New one", dueDate: "2026-12-20" });
    expect(S.todoSummary([old, ahead], [], none, "Ken", "Asia/Tokyo", NOW).next?.title).toBe("New one");
    expect(S.todoSummary([old], [], none, "Ken", "Asia/Tokyo", NOW).next?.title).toBe("Old one");
  });
});
