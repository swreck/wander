/**
 * Batch 222 (Dec 2026): the phone's rules for photos people talk about (frontend/src/lib/photoNews.ts, pure). Ken (Dec 18
 * 2026): "Think through real world use cases and the way real humans might allow themselves to be drawn into other
 * people's photos… Think about optimizing for them from home AND [another family] sharing and getting excited about
 * sharing and triggering discussion." And: "Write it. And not just heart. Copy the full flexible emoji options in iPhone
 * iMessage. Other than that all your suggestions."
 */
import { describe, it, expect } from "vitest";
import {
  MESSAGES_SIX, namesLine, newFromOthers, homeRow, newsOnMine, newsWords, reactionSummary, summaryWords, pillEmoji, nextRecents, barEmoji,
  emojiMatch, eveningCount, eveningWords, eveningDue, homeEveningWords, followerCard, firstWords, PLAIN_LINE,
} from "../../frontend/src/lib/photoNews.ts";

type R = { emoji: string; name: string; mine: boolean; at: string };
type W = { id: string; name: string; words: string; at: string; mine: boolean };
type P = { id: string; dayDate: string; takenAt: string | null; createdAt: string; mine: boolean; shared: boolean; authorName: string; sharedAt: string | null; reactions: R[]; words: W[] };
const p = (id: string, dayDate: string, o: Partial<P> = {}): P => ({ id, dayDate, takenAt: null, createdAt: `${dayDate}T10:00:00.000Z`, mine: false, shared: true, authorName: "Ken", sharedAt: null, reactions: [], words: [], ...o });
const r = (emoji: string, name: string, at: string, mine = false): R => ({ emoji, name, at, mine });

describe("names on Home's row", () => {
  it("one, two, then the first two and how many more", () => {
    expect(namesLine(["Mara"])).toBe("Mara");
    expect(namesLine(["Mara", "Ken"])).toBe("Mara and Ken");
    expect(namesLine(["Mara", "Ken", "Larisa"])).toBe("Mara, Ken and Larisa");
    expect(namesLine(["Mara", "Ken", "Larisa", "Quinn"])).toBe("Mara, Ken and 2 others");
  });
});

describe("Home's Photos row, the first form that is true", () => {
  const photos = [
    p("k1", "2026-12-19", { authorName: "Ken Rosen", sharedAt: "2026-12-21T13:00:00.000Z", takenAt: "2026-12-19T09:00" }),
    p("k2", "2026-12-20", { authorName: "Ken Rosen", sharedAt: "2026-12-21T13:00:00.000Z", takenAt: "2026-12-20T09:00" }),
    p("l1", "2026-12-21", { authorName: "Larisa", sharedAt: "2026-12-21T11:00:00.000Z" }),
    p("e1", "2026-12-18", { authorName: "Mara", sharedAt: "2026-12-19T11:00:00.000Z" }),
    p("m1", "2026-12-21", { mine: true, authorName: "Quinn", sharedAt: "2026-12-21T09:00:00.000Z", reactions: [r("😂", "Ken", "2026-12-21T14:00:00.000Z"), r("❤️", "Quinn", "2026-12-21T14:30:00.000Z", true)], words: [{ id: "w1", name: "Larisa", words: "that's my noodle face, from last night at the market", at: "2026-12-21T14:10:00.000Z", mine: false }] }),
    p("m2", "2026-12-21", { mine: true, shared: false, authorName: "Quinn" }),
  ];
  it("new photos from others since this person last opened Photos: who shared last first, the newest one's day, four at most", () => {
    const row = homeRow(photos, { photos: "2026-12-20T00:00:00.000Z", news: null })!;
    expect(row.form).toBe("new");
    expect(row.title).toBe("New photos from Ken and Larisa");
    // (Ken shared two at the same moment: the later-taken first)
    expect(row.thumbs!.map((x) => x.id)).toEqual(["k2", "k1", "l1"]);
    expect(row.day).toBe("2026-12-20");
    expect(homeRow(photos, { photos: null, news: null })!.title).toBe("New photos from Ken, Larisa and Mara");
    expect(newFromOthers(photos, null).length).toBe(4);
    // (a shared photo with no sharedAt counts from when it was added)
    expect(newFromOthers([p("x", "2026-12-21", { createdAt: "2026-12-21T12:00:00.000Z" })], "2026-12-21T11:00:00.000Z").map((x) => x.id)).toEqual(["x"]);
    expect(newFromOthers([p("x", "2026-12-21", { createdAt: "2026-12-21T12:00:00.000Z" })], "2026-12-21T12:30:00.000Z")).toEqual([]);
    // (never my own, never one not shared)
    expect(newFromOthers(photos, null).some((x) => x.mine || !x.shared)).toBe(false);
  });
  it("then something new on my photos since I last looked: the newest three, a name and an emoji or the first words", () => {
    const row = homeRow(photos, { photos: "2026-12-21T13:30:00.000Z", news: "2026-12-21T13:00:00.000Z" })!;
    expect(row.form).toBe("news");
    expect(row.title).toBe("On your photos");
    expect(row.line).toBe("Larisa: that's my noodle face, from… · Ken 😂");
    expect(row.open).toBe("m1");
    // (my own reaction is no news to me)
    expect(newsOnMine(photos, null).map((n) => n.name)).toEqual(["Larisa", "Ken"]);
  });
  it("otherwise Photos, with its plain line; and no row with no photo", () => {
    const row = homeRow(photos, { photos: "2026-12-21T13:30:00.000Z", news: "2026-12-21T15:00:00.000Z" })!;
    expect(row).toEqual({ form: "plain", title: "Photos", line: PLAIN_LINE });
    expect(PLAIN_LINE).toBe("Everyone's shared photos, and yours, by day");
    expect(homeRow([], { photos: null, news: null })).toBeNull();
  });
  it("the news line takes the newest three, newest first, and shortens long words at a word", () => {
    const many = [p("m", "2026-12-21", { mine: true, reactions: [r("❤️", "Ann", "2026-12-21T10:00:00Z"), r("👍", "Bo", "2026-12-21T11:00:00Z"), r("‼️", "Cy", "2026-12-21T12:00:00Z"), r("❓", "Di", "2026-12-21T13:00:00Z")] })];
    expect(newsWords(newsOnMine(many, null))).toBe("Di ❓ · Cy ‼️ · Bo 👍");
    expect(firstWords("short words")).toBe("short words");
    expect(firstWords("the lane behind the market at dusk was lovely")).toBe("the lane behind the market…");
  });
});

describe("reactions as Messages shows them", () => {
  const rs = [r("😂", "Ann", "1"), r("❤️", "Bo", "2"), r("❤️", "Cy", "3", true), r("❤️", "Di", "4"), r("👍", "Ed", "5"), r("😂", "Fy", "6")];
  it("each different emoji once, most used first, with its count above one, mine marked", () => {
    const s = reactionSummary(rs);
    expect(s).toEqual([{ emoji: "❤️", count: 3, mine: true }, { emoji: "😂", count: 2, mine: false }, { emoji: "👍", count: 1, mine: false }]);
    expect(summaryWords(s)).toBe("❤️ 3  😂 2  👍");
    expect(reactionSummary([])).toEqual([]);
  });
  it("a thumbnail's pill: at most three different, most used first, no count", () => {
    expect(pillEmoji([...rs, r("‼️", "Gu", "7")])).toEqual(["❤️", "😂", "👍"]);
    expect(pillEmoji([])).toEqual([]);
  });
  it("the bar: Messages' six in its order, then this person's three most recent others", () => {
    expect(MESSAGES_SIX).toEqual(["❤️", "👍", "👎", "😂", "‼️", "❓"]);
    expect(barEmoji([])).toEqual(MESSAGES_SIX);
    let recents: string[] = [];
    for (const e of ["🍜", "❤️", "🤩", "🎉", "🫨"]) recents = nextRecents(recents, e);
    expect(recents).toEqual(["🫨", "🎉", "🤩"]);
    expect(nextRecents(recents, "🤩")).toEqual(["🤩", "🫨", "🎉"]);
    expect(barEmoji(recents)).toEqual([...MESSAGES_SIX, "🫨", "🎉", "🤩"]);
    // (whatever the phone kept, the bar never shows more than three of them, nor one of the six twice)
    expect(barEmoji(["❤️", "a1", "a2", "a3", "a4"])).toEqual([...MESSAGES_SIX, "a1", "a2", "a3"]);
  });
});

describe("searching the full set", () => {
  const list = [{ e: "🍜", n: "steaming bowl", g: "Food & Drink" }, { e: "🏹", n: "bow and arrow", g: "Activity" }, { e: "🦉", n: "owl", g: "Animals & Nature" }, { e: "🎳", n: "bowling", g: "Activity" }, { e: "🙇", n: "person bowing", g: "Smileys & People" }, { e: "🇻🇳", n: "flag: Vietnam", g: "Flags" }];
  it("finds every emoji with a word that starts with what was typed", () => {
    expect(emojiMatch(list, "bow").map((x) => x.e)).toEqual(["🍜", "🏹", "🎳", "🙇"]);
    expect(emojiMatch(list, "bowl").map((x) => x.e)).toEqual(["🍜", "🎳"]);
    expect(emojiMatch(list, "owl").map((x) => x.e)).toEqual(["🦉"]);
    expect(emojiMatch(list, "  Viet").map((x) => x.e)).toEqual(["🇻🇳"]);
    expect(emojiMatch(list, "steaming bo").map((x) => x.e)).toEqual(["🍜"]);
    expect(emojiMatch(list, "zebra")).toEqual([]);
    expect(emojiMatch(list, "   ")).toEqual(list);
  });
});

describe("the evening line", () => {
  const today = "2026-12-21";
  const photos = [
    ...[1, 2, 3, 4, 5, 6].map((n) => p(`j${n}`, today, { mine: true, shared: false })),
    p("s1", today, { mine: true, shared: true }),
    p("o1", today, { mine: false, shared: true }),
    p("y1", "2026-12-20", { mine: true, shared: false }),
  ];
  it("counts today's photos that are just mine, of all of mine today", () => {
    expect(eveningCount(photos, today)).toEqual({ n: 6, total: 7, ids: ["j1", "j2", "j3", "j4", "j5", "j6"] });
    expect(eveningCount(photos, "2026-12-22")).toEqual({ n: 0, total: 0, ids: [] });
  });
  it("says it as a person would", () => {
    expect(eveningWords(6, 7)).toBe("6 of today's photos are just yours.");
    expect(eveningWords(1, 3)).toBe("1 of today's photos is just yours.");
    expect(eveningWords(4, 4)).toBe("Today's 4 photos are just yours.");
    expect(eveningWords(1, 1)).toBe("Today's photo is just yours.");
    expect(homeEveningWords(6)).toBe("6 of today's photos are just yours. Share some?");
    expect(homeEveningWords(1)).toBe("1 of today's photos is just yours. Share some?");
  });
  it("from 8 PM in the trip's time, while there are some, until answered for today", () => {
    expect(eveningDue(19, 6, false)).toBe(false);
    expect(eveningDue(20, 6, false)).toBe(true);
    expect(eveningDue(23, 6, false)).toBe(true);
    expect(eveningDue(21, 0, false)).toBe(false);
    expect(eveningDue(21, 6, true)).toBe(false);
  });
});

describe("the follower's morning card", () => {
  const photos = [
    p("a", "2026-12-20", { takenAt: "2026-12-20T09:00" }), p("b", "2026-12-20", { takenAt: "2026-12-20T12:00" }),
    p("c", "2026-12-20", { takenAt: "2026-12-20T15:00" }), p("d", "2026-12-20", { takenAt: "2026-12-20T18:00" }),
    p("e", "2026-12-20", { takenAt: "2026-12-20T20:00" }), p("f", "2026-12-19"),
  ];
  it("yesterday's photos, up to four, in the day's own order", () => {
    expect(followerCard(photos, "2026-12-21", "2026-12-20")).toEqual({ when: "Yesterday", date: "2026-12-20", photos: photos.slice(0, 4) });
  });
  it("today's, once today has any", () => {
    const withToday = [...photos, p("t", "2026-12-21")];
    expect(followerCard(withToday, "2026-12-21", "2026-12-20")).toEqual({ when: "Today", date: "2026-12-21", photos: [withToday[6]] });
  });
  it("none for today or yesterday: no card", () => {
    expect(followerCard(photos, "2026-12-23", "2026-12-22")).toBeNull();
  });
});
