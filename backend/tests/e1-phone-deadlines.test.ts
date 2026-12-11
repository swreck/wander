/**
 * E1 (Dec 2 2026), the phone's side: a deadline on its own row's clock, a row's own time first, and an opening that is not
 * a last chance (trip-data/december-plan/e1-design.md D1, D2, D7; P1–P4). Read straight from the phone's own lib, as
 * day-zone-phone.test.ts does; the phone's clock is the process's TZ. Invented hotel and train names; Ken, Larisa, Andy, Julie only.
 *
 * P4 is written first and holds TODAY's words for Japan's kind of rows (a Tokyo row with a time, one with none, the "any day
 * Oct 10–14" window, a charges-start row): it passed on the code as it stood before E1 and must pass unchanged after it.
 */
import { describe, it, expect } from "vitest";

const gd = await import("../../frontend/src/lib/guideDisplay.ts");
const { deadlineMinutes, deadlineTimeWords, deadlineOver, deadlineJustPassed, deadlineWhen } = gd;

const VN = "Asia/Ho_Chi_Minh", JP = "Asia/Tokyo", CA = "America/Los_Angeles";
const item = (o: Record<string, unknown>): any => ({
  id: `i-${Math.random()}`, date: null, time: null, endTime: null, timeZone: null, kind: "deadline", title: "A line", detail: null, forWhom: "Everyone",
  place: null, confirmation: null, link: null, source: "Larisa's notes", sortOrder: 0, ...o,
});
const withPhoneIn = <T>(zone: string, run: () => T): T => {
  const was = process.env.TZ;
  process.env.TZ = zone;
  try { return run(); } finally { if (was === undefined) delete process.env.TZ; else process.env.TZ = was; }
};
const at = (iso: string) => new Date(iso);

describe("P4 Japan's rows read as they always did", () => {
  const rows: Record<string, any> = {
    tokyoTimed: item({ date: "2026-10-14T00:00:00.000Z", time: "15:00", title: "Reconfirm Stay J", detail: "Free cancellation ends 3:00 PM" }),
    tokyoNoTime: item({ date: "2026-10-20T00:00:00.000Z", title: "Pay the balance" }),
    window: item({ date: "2026-10-14T00:00:00.000Z", windowStart: "2026-10-10", title: "Book the tea ceremony" }),
    windowTimed: item({ date: "2026-10-14T00:00:00.000Z", windowStart: "2026-10-10", title: "Book the tea ceremony by 11:59 PM Japan time" }),
    charges: item({ date: "2026-10-16T00:00:00.000Z", title: "Stay K (Oct 16): free cancellation ends — 60% charge from this date" }),
  };
  const DAYS = ["2026-10-09", "2026-10-10", "2026-10-12", "2026-10-14", "2026-10-15"];
  const OVER_AT = ["2026-10-14T05:59:00Z", "2026-10-14T06:01:00Z", "2026-10-14T14:58:00Z", "2026-10-14T15:00:00Z", "2026-10-15T15:01:00Z", "2026-10-15T14:50:00Z"];
  const JUST_AT = ["2026-10-14T06:01:00Z", "2026-10-15T07:00:00Z", "2026-10-16T07:00:00Z"];
  const read = (r: any) => ({
    minutes: deadlineMinutes(r), words: deadlineTimeWords(r, JP), when: DAYS.map((d) => deadlineWhen(r, d)),
    over: OVER_AT.map((t) => deadlineOver(r, JP, at(t))), just: JUST_AT.map((t) => deadlineJustPassed(r, JP, at(t))),
  });
  const T = true, F = false;
  const EXPECT_CA: Record<string, any> = {
    tokyoTimed: { minutes: 900, words: "Tue 11:00 PM your time", when: ["Wed, Oct 14", "Wed, Oct 14", "Wed, Oct 14", "Today", "Wed, Oct 14"], over: [F, T, T, T, T, T], just: [T, F, F] },
    tokyoNoTime: { minutes: null, words: "by the end of the day in Japan (Tue 7:59 AM your time)", when: ["Tue, Oct 20", "Tue, Oct 20", "Tue, Oct 20", "Tue, Oct 20", "Tue, Oct 20"], over: [F, F, F, F, F, F], just: [F, F, F] },
    window: { minutes: null, words: "by the end of the day in Japan (Wed 7:59 AM your time)", when: ["Sat, Oct 10 – Wed, Oct 14", "Any day through Wed, Oct 14", "Any day through Wed, Oct 14", "Today is the last day", "Wed, Oct 14"], over: [F, F, F, T, T, T], just: [F, T, F] },
    windowTimed: { minutes: 1439, words: "Wed 7:59 AM your time", when: ["Sat, Oct 10 – Wed, Oct 14", "Any day through Wed, Oct 14", "Any day through Wed, Oct 14", "Today", "Wed, Oct 14"], over: [F, F, F, T, T, T], just: [F, T, F] },
    charges: { minutes: null, words: "by the end of the day in Japan (Fri 7:59 AM your time)", when: ["Fri, Oct 16", "Fri, Oct 16", "Fri, Oct 16", "Fri, Oct 16", "Fri, Oct 16"], over: [F, F, F, F, T, F], just: [F, F, T] },
  };
  const EXPECT_JP: Record<string, any> = {
    tokyoTimed: { ...EXPECT_CA.tokyoTimed, words: null }, tokyoNoTime: { ...EXPECT_CA.tokyoNoTime, words: null }, window: { ...EXPECT_CA.window, words: null },
    windowTimed: { ...EXPECT_CA.windowTimed, words: null }, charges: { ...EXPECT_CA.charges, words: null },
  };
  for (const [name, r] of Object.entries(rows)) {
    it(`${name}: the words, the day line, over and just passed, with the phone in California`, () => {
      withPhoneIn(CA, () => expect(read(r)).toEqual(EXPECT_CA[name]));
    });
    it(`${name}: the same with the phone in Japan (no "your time")`, () => {
      withPhoneIn(JP, () => expect(read(r)).toEqual(EXPECT_JP[name]));
    });
  }
  it("a row that names Japan's clock itself reads as the same row with none", () => {
    const own = item({ date: "2026-10-14T00:00:00.000Z", timeZone: JP, time: "15:00", title: "Reconfirm Stay J", detail: "Free cancellation ends 3:00 PM" });
    withPhoneIn(CA, () => expect(read(own)).toEqual(EXPECT_CA.tokyoTimed));
    withPhoneIn(JP, () => expect(read(own)).toEqual(EXPECT_JP.tokyoTimed));
  });
});

describe("P1 a row's own time is read first", () => {
  it("time 18:00 with no time in its words is 1080", () => {
    expect(deadlineMinutes(item({ time: "18:00", title: "Free cancellation ends · Made Up Hanoi Hotel" }))).toBe(1080);
  });
  it("no time and 'ends 3:00 PM' in its words is 900", () => {
    expect(deadlineMinutes(item({ title: "Reconfirm Stay J", detail: "Free cancellation ends 3:00 PM" }))).toBe(900);
  });
  it("the row's time wins over a different time in its words", () => {
    expect(deadlineMinutes(item({ time: "18:00", title: "Pay by 3:00 PM" }))).toBe(1080);
  });
  it("no time and no words is null", () => {
    expect(deadlineMinutes(item({ title: "Pay the balance" }))).toBeNull();
  });
});

describe("P2 a hotel's cancellation is on the hotel's clock, whatever zone the caller passes", () => {
  const hanoi = item({ date: "2026-12-14T00:00:00.000Z", time: "18:00", timeZone: VN, title: "Free cancellation ends · Made Up Hanoi Hotel", forWhom: "Ken & Larisa" });
  it("with the phone in California: 6:00 PM Vietnam time, and the phone's own time beside it", () => {
    for (const tripZone of [JP, CA, VN]) withPhoneIn(CA, () => expect(deadlineTimeWords(hanoi, tripZone)).toBe("6:00 PM Vietnam time (Mon 3:00 AM your time)"));
  });
  it("with the phone in Vietnam: no 'your time'", () => {
    withPhoneIn(VN, () => expect(deadlineTimeWords(hanoi, JP)).toBe("6:00 PM Vietnam time"));
  });
  it("is over from 3:02 AM PST on Dec 14, not before", () => {
    for (const tripZone of [JP, CA, VN]) {
      expect(deadlineOver(hanoi, tripZone, at("2026-12-14T10:59:00Z")), `${tripZone} 02:59 PST`).toBe(false);
      expect(deadlineOver(hanoi, tripZone, at("2026-12-14T11:02:00Z")), `${tripZone} 03:02 PST`).toBe(true);
    }
  });
  it("a Japan-clock 11:59 PM row on a Cambodia day: 'Wed 9:59 PM your time' for a phone in Cambodia", () => {
    const kh = item({ date: "2026-12-30T00:00:00.000Z", time: "23:59", timeZone: JP, title: "Free cancellation ends · Made Up Tokyo Hotel" });
    withPhoneIn("Asia/Phnom_Penh", () => expect(deadlineTimeWords(kh, "Asia/Phnom_Penh")).toBe("11:59 PM Japan time (Wed 9:59 PM your time)"));
  });
});

describe("P3 an opening is told by the moment it opens", () => {
  const train = item({ date: "2027-01-07T00:00:00.000Z", windowStart: "2026-12-07", windowStartTime: "10:00", timeZone: JP, title: "Book Made Up Express 9 · Town A → Town B", forWhom: "Ken & Larisa", detail: "Gran Class\nThe train is on Thu, Jan 7." });
  it("phone in California, Dec 3: Opens Sun, Dec 6 · 5:00 PM your time (Mon 10:00 AM Japan time)", () => {
    withPhoneIn(CA, () => {
      const now = at("2026-12-03T20:00:00Z");
      expect(deadlineWhen(train, "2026-12-03", now)).toBe("Opens Sun, Dec 6");
      expect(deadlineTimeWords(train, VN, now)).toBe("5:00 PM your time (Mon 10:00 AM Japan time)");
    });
  });
  it("phone in Japan, Dec 3: Opens Mon, Dec 7 · 10:00 AM Japan time", () => {
    withPhoneIn(JP, () => {
      const now = at("2026-12-03T20:00:00Z");
      expect(deadlineWhen(train, "2026-12-04", now)).toBe("Opens Mon, Dec 7");
      expect(deadlineTimeWords(train, VN, now)).toBe("10:00 AM Japan time");
    });
  });
  it("phone in California, Dec 6 12:00 PST: Opens today", () => {
    withPhoneIn(CA, () => expect(deadlineWhen(train, "2026-12-06", at("2026-12-06T20:00:00Z"))).toBe("Opens today"));
  });
  // (Batch 172b, Dec 11 2026: a booking that has opened says when it opened, "Opened today", never "Open now"; this
  // test was left saying "Open now" and is brought in line in Batch 174)
  it("phone in California, Dec 6 5:01 PM PST: Opened today, and no clock words", () => {
    withPhoneIn(CA, () => {
      const now = at("2026-12-07T01:01:00Z");
      expect(deadlineWhen(train, "2026-12-06", now)).toBe("Opened today");
      expect(deadlineTimeWords(train, VN, now)).toBeNull();
    });
  });
  it("just before it opens (4:59 PM PST) it is still 'Opens today'", () => {
    withPhoneIn(CA, () => expect(deadlineWhen(train, "2026-12-06", at("2026-12-07T00:59:00Z"))).toBe("Opens today"));
  });
  it("never 'Any day through', 'last day' or 'by the end of the day'", () => {
    withPhoneIn(CA, () => {
      for (const iso of ["2026-12-03T20:00:00Z", "2026-12-07T01:01:00Z", "2026-12-20T20:00:00Z", "2027-01-07T10:00:00Z"]) {
        const text = `${deadlineWhen(train, iso.slice(0, 10), at(iso))} ${deadlineTimeWords(train, VN, at(iso)) ?? ""}`;
        expect(text, iso).not.toMatch(/any day|last day|end of the day|by the end/i);
      }
    });
  });
  it("is not over until the end of Jan 7 in Japan", () => {
    expect(deadlineOver(train, VN, at("2026-12-20T00:00:00Z"))).toBe(false);
    expect(deadlineOver(train, VN, at("2027-01-07T14:58:00Z"))).toBe(false);   // 11:58 PM Japan
    expect(deadlineOver(train, VN, at("2027-01-07T15:02:00Z"))).toBe(true);    // 12:02 AM Jan 8 Japan
  });
});

describe("P6 a tap on an opening goes to the train's own row", () => {
  const { rowToOpen } = gd;
  const opening = item({ id: "open-1", date: "2027-01-07T00:00:00.000Z", windowStart: "2026-12-07", windowStartTime: "10:00", timeZone: JP, title: "Book Train 9", sourceRef: "plan:leg:x:opens" });
  const trainRow = item({ id: "train-1", kind: "train", date: "2027-01-07T00:00:00.000Z", time: "19:05", title: "Train 9", sourceRef: "plan:leg:x" });
  const cancel = item({ id: "fc-1", date: "2026-12-30T00:00:00.000Z", time: "23:59", timeZone: JP, title: "Free cancellation ends · Stay M", sourceRef: "plan:stay:m:freecancel" });
  it("returns the train row when it is there", () => expect(rowToOpen(opening, [cancel, trainRow, opening])).toBe(trainRow));
  it("returns the opening itself when no such row is there", () => expect(rowToOpen(opening, [cancel, opening])).toBe(opening));
  it("returns a free-cancellation row itself", () => expect(rowToOpen(cancel, [cancel, trainRow, opening])).toBe(cancel));
  it("returns a row with no sourceRef itself", () => {
    const bare = item({ id: "bare", windowStart: "2026-12-07", windowStartTime: "10:00", date: "2027-01-07T00:00:00.000Z" });
    expect(rowToOpen(bare, [trainRow, bare])).toBe(bare);
  });
});

describe("P7 another family's deadline is not on my day page", () => {
  const { deadlineNotMyParty } = gd;
  // (the booking row for the train carries the party line; partiesOf reads deadline, flight, check-in and check-out rows)
  const trainBook = item({ id: "tb", date: "2027-01-07T00:00:00.000Z", forWhom: "Ken, Larisa & Sam", title: "Book Train 9", sourceRef: "plan:leg:a:opens" });
  const flights = item({ id: "fl", kind: "flight", date: "2026-12-14T00:00:00.000Z", time: "10:00", forWhom: "Andy & Julie", title: "Flight to Stay M", sourceRef: "plan:leg:b" });
  const cancelKL = item({ id: "ckl", date: "2026-12-30T00:00:00.000Z", time: "23:59", timeZone: JP, forWhom: "Ken & Larisa", title: "Free cancellation ends · Stay M", sourceRef: "plan:stay:m:freecancel" });
  const cancelSam = item({ id: "cs", date: "2026-12-29T00:00:00.000Z", timeZone: JP, forWhom: "Sam", title: "Free cancellation ends · Stay N", sourceRef: "plan:stay:n:freecancel" });
  const everyone = item({ id: "ev", date: "2026-12-30T00:00:00.000Z", forWhom: "Everyone", title: "Pay the balance", sourceRef: "plan:pay:z" });
  const bareKL = item({ id: "bk", date: "2026-12-30T00:00:00.000Z", forWhom: "Ken & Larisa", title: "Free cancellation ends · Stay M" });
  const items = [trainBook, flights, cancelKL, cancelSam, everyone, bareKL];
  it("Andy: both free-cancellation rows are another family's", () => {
    expect(deadlineNotMyParty(cancelKL, items, "Andy")).toBe(true);
    expect(deadlineNotMyParty(cancelSam, items, "Andy")).toBe(true);
  });
  it("Julie: both are another family's", () => {
    expect(deadlineNotMyParty(cancelKL, items, "Julie")).toBe(true);
    expect(deadlineNotMyParty(cancelSam, items, "Julie")).toBe(true);
  });
  it("Ken: his own row, and Sam's, who shares the train's line with him, both stay", () => {
    expect(deadlineNotMyParty(cancelKL, items, "Ken")).toBe(false);
    expect(deadlineNotMyParty(cancelSam, items, "Ken")).toBe(false);
  });
  it("Larisa: the same", () => {
    expect(deadlineNotMyParty(cancelKL, items, "Larisa")).toBe(false);
    expect(deadlineNotMyParty(cancelSam, items, "Larisa")).toBe(false);
  });
  it("a row for Everyone is nobody's other family", () => expect(deadlineNotMyParty(everyone, items, "Julie")).toBe(false));
  it("the same row with no sourceRef (Japan's kind) is left alone for Julie", () => expect(deadlineNotMyParty(bareKL, items, "Julie")).toBe(false));
  it("no person set, or a row that is no deadline: false", () => {
    expect(deadlineNotMyParty(cancelKL, items, null)).toBe(false);
    expect(deadlineNotMyParty(flights, items, "Ken")).toBe(false);
  });
});

describe("P8 a deadline with no time, on another clock, says its moment on the day's", () => {
  const { quietDeadlineTime } = gd;
  const noTime = item({ date: "2026-12-29T00:00:00.000Z", timeZone: JP, title: "Free cancellation ends · Stay N", sourceRef: "plan:stay:n:freecancel" });
  it("Tokyo row on a Vietnam day: Tue 10:00 PM Vietnam time", () => expect(quietDeadlineTime(noTime, VN)).toBe("Tue 10:00 PM Vietnam time"));
  it("Tokyo row on a Tokyo day: nothing to convert", () => expect(quietDeadlineTime(noTime, JP)).toBeNull());
  it("the same row with a time: its own time column says it", () => expect(quietDeadlineTime({ ...noTime, time: "23:59" }, VN)).toBeNull());
  it("no sourceRef (Japan's kind): null", () => expect(quietDeadlineTime({ ...noTime, sourceRef: null }, VN)).toBeNull());
  it("an opening: null", () => {
    const opening = item({ date: "2027-01-07T00:00:00.000Z", windowStart: "2026-12-07", windowStartTime: "10:00", timeZone: JP, title: "Book Train 9", sourceRef: "plan:leg:a:opens" });
    expect(quietDeadlineTime(opening, VN)).toBeNull();
  });
});

describe("P9 the train's own row says 'Not booked yet' until its booking is done or the day is over", () => {
  const { notBookedYet } = gd;
  const opening = item({ id: "o", date: "2027-01-07T00:00:00.000Z", windowStart: "2026-12-07", windowStartTime: "10:00", timeZone: JP, title: "Book Train 9", sourceRef: "plan:leg:a:opens" });
  const train = item({ id: "t", kind: "train", date: "2027-01-07T00:00:00.000Z", time: "19:05", title: "Train 9", sourceRef: "plan:leg:a" });
  const items = [train, opening];
  const notDone = () => false;
  const now = at("2026-12-30T09:00:00+07:00");
  it("not done, Dec 30: true", () => expect(notBookedYet(train, items, notDone, JP, now)).toBe(true));
  it("marked done: false", () => expect(notBookedYet(train, items, (o) => o === opening, JP, now)).toBe(false));
  it("after the train's day (Jan 8, 12:30 AM Japan): false", () => expect(notBookedYet(train, items, notDone, JP, at("2027-01-08T00:30:00+09:00"))).toBe(false));
  it("a row with no sourceRef: false", () => expect(notBookedYet({ ...train, sourceRef: null }, items, notDone, JP, now)).toBe(false));
  it("the opening itself: false", () => expect(notBookedYet(opening, items, notDone, JP, now)).toBe(false));
});

describe("P10 the train's own row says its reservations are open once they are", () => {
  const { reservationsOpenNow, notBookedYet } = gd;
  const opening = item({ id: "o", date: "2027-01-07T00:00:00.000Z", windowStart: "2026-12-07", windowStartTime: "10:00", timeZone: JP, title: "Book Train 9", sourceRef: "plan:leg:a:opens" });
  const train = item({ id: "t", kind: "train", date: "2027-01-07T00:00:00.000Z", time: "19:05", title: "Train 9", sourceRef: "plan:leg:a" });
  const items = [train, opening];
  const notDone = () => false;
  const before = at("2026-12-06T16:55:00-08:00"), after = at("2026-12-06T17:05:00-08:00");
  it("4:55 PM Pacific, five minutes before: false, and still not booked yet", () => {
    expect(reservationsOpenNow(train, items, notDone, JP, before)).toBe(false);
    expect(notBookedYet(train, items, notDone, JP, before)).toBe(true);
  });
  it("5:05 PM Pacific, five minutes after: true", () => expect(reservationsOpenNow(train, items, notDone, JP, after)).toBe(true));
  it("the same moment, marked done: false", () => expect(reservationsOpenNow(train, items, (o) => o === opening, JP, after)).toBe(false));
  it("Jan 8, 12:30 AM Japan: false", () => expect(reservationsOpenNow(train, items, notDone, JP, at("2027-01-08T00:30:00+09:00"))).toBe(false));
  it("a row with no sourceRef: false", () => expect(reservationsOpenNow({ ...train, sourceRef: null }, items, notDone, JP, after)).toBe(false));
  it("the opening itself: false", () => expect(reservationsOpenNow(opening, items, notDone, JP, after)).toBe(false));
});
