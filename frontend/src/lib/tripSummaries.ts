/**
 * Scout's story of your trip, on the phone (Batch 264; plan trip-data/december-plan/batch-264-notes.md, sections 2.8 and
 * 2.14; backend routes/tripSummaries.ts and services/tripSummaries/story/view.ts). One story for each person on a trip,
 * told by Scout in stretches of finished days from the plan, their notes and their photos, and kept. The words on screen
 * are the plan's, exactly (2.8 and 2.14 e); none says "summary".
 *
 * Length comes from each sentence's level: "A line a day" and "Short" read a stretch's short telling (levels 1 and 2),
 * "The story", "Longer" and "Everything" read the story (levels 3, 4, 5). Photos, background and voice are dials behind
 * "More". How the page lays a stretch out for a choice of the dials is `daysOf` below, ported from the sample's
 * trip-data/session-tools/december/b264-story3-build.mjs (forPage).
 */
import { api } from "./api";
import type { TripPhoto } from "./tripPhotos";

// ── What the server sends (story/view.ts) ──
export type StoryPhoto = { id: string; url: string; thumbUrl: string; width: number | null; height: number | null; takenAt: string | null };
export type Sent = { t: string; lv: number; bg: boolean };
export type StoryBlock = { type: "day"; date: string; city: string | null; heading: string; photo: string | null }
  | { type: "para"; sents: Sent[] }
  | { type: "photos"; photos: StoryPhoto[] };
export type Told = { notes: number; photosIn: number; photosAll: number; tour: boolean; tourName: string | null; sheet: boolean; background: boolean };
export type Why = "ceiling" | "down" | "check";
export type Lively = null | { state: "writing" } | { state: "done" | "couldnt"; why?: Why; blocks?: StoryBlock[]; short?: StoryBlock[] | null; told?: Told | null };
export type StoryNote = { id: string; words: string; written: string; at: string };
export type Stretch = {
  key: string; from: string; to: string; heading: string; dates: string; state: "writing" | "done" | "couldnt"; why?: Why; changed: boolean;
  blocks: StoryBlock[]; short: StoryBlock[] | null; lively: Lively; photosAll: (StoryPhoto & { date: string })[];
  notes: Record<string, StoryNote[]>; told: Told | null;
};
export type None = "nothing" | "no-day" | null;
export type StoryView = {
  id: string; status: "writing" | "stopped" | "done" | "none"; toldThrough: string | null; tripOver: boolean; changed: boolean;
  stretches: Stretch[]; more: { days: number } | null; none: None; telling: { from: string; to: string } | null;
};
export type StoryRow = { story: { id: string; status: StoryView["status"]; toldThrough: string | null; changed: boolean; more: { days: number } | null; telling: { from: string; to: string } | null } | null; none: None; tripOver: boolean };

// ── The words (plan 2.8 and 2.14 e, exactly; today's ceiling, down and no-signal lines kept, "summary" now "story") ──
export const W = {
  row: "Scout's story of your trip ›",
  rowNever: "Scout tells it from the plan, your notes and your photos.",
  rowTelling: "Scout is telling it now.",
  rowChanged: "Your notes or photos have changed since Scout told it.",
  photosRow: "Scout's story of your trip, with these photos ›",
  top: "Scout's story",
  heading: "Your trip, as Scout tells it",
  intro: "Scout tells the story of your trip so far, from the plan, your notes and your photos. To do that, Scout reads your notes and looks at each of your photos. Your notes stay in Notes, word for word.",
  introOver: "Scout tells the story of your trip, from the plan, your notes and your photos. To do that, Scout reads your notes and looks at each of your photos. Your notes stay in Notes, word for word.",
  tellSoFar: "Tell the story so far",
  tellTrip: "Tell the story of the trip",
  tellUnder: "Four days take about seven minutes. You can leave and come back.",
  nothing: "Scout tells the story from what you wrote and what you photographed. Write a note or add a photo on any day, and Scout has a story to tell.",
  writeNote: "Write a note ›",
  noDay: "Scout tells each day once it is over. Come back tomorrow.",
  tellThose: "Tell those days",
  tellThat: "Tell that day",
  changed: "Your notes or photos from these days have changed since Scout told them.",
  tellAgain: "Tell these days again",
  tryAgain: "Try again",
  // the bar and its sheet (2.14 e)
  stops: ["A line a day", "Short", "The story", "Longer", "Everything"] as const,
  more: "More",
  photos: "Photos",
  photoStops: { one: "One a day", scout: "Scout's choice", every: "Every photo" } as const,
  places: "About the places",
  placesUnder: "What Scout knows about the places you were.",
  placesShort: "In the story and longer.",
  voice: "Voice",
  plain: "Plain",
  lively: "Lively",
  livelyNot: "Scout tells your story again with more life. Four days take about seven minutes.",
  tellLively: "Tell it lively",
  livelyTelling: "Scout is telling it lively now. You can keep reading.",
  ownKnowledge: "What it says about the places themselves is Scout's own knowledge.",
  // (today's lines; "summary" became "story")
  ceiling: "Scout has written a lot today. Try again tomorrow.",
  down: "Scout couldn't write that just now. Your story is as it was. Try again in a minute.",
  downFirst: "Scout couldn't write that just now. Try again in a minute.",
  notSent: "That didn't go through. Try again.",
  offline: "Wander can't reach the internet. What is written so far is kept.",
  offlineTry: "Wander can't reach the internet. Nothing is lost: try again when you have a signal.",
  offlineWriting: "Wander can't reach the internet. The writing carries on, and shows here when you're back.",
  gone: "That story isn't here any more.",
  // versions (Batch 267, plan batch-267-notes.md section 2, exactly)
  tellNew: "Tell a new version",
  newTitle: "A new version",
  howLong: "How long",
  fewLines: "A few lines",
  longEnd: "Long",
  backgroundSwitch: "A little background on famous places",
  tellIt: "Tell it",
  tellItUnder: "Scout writes it new at this length, from everything it found. About a minute. The versions you have stay.",
  listTitle: "Versions of your story",
  versionCouldnt: "Scout couldn't write this one. Try again ›",
  versionCouldntHere: "Scout couldn't write this one.",
  close: "Close",
};

// ── Versions (Batch 267; backend story/telling.ts). The long story is "Everything Scout found"; any other length is a
// version written new for that length, and every version is kept. On screen the word is "version", never "telling" ──
export type VersionAsk = { words: number; voice: Voice; background: boolean };
export type VersionRow = { id: string; kind: "version"; state: "writing" | "done" | "couldnt"; why?: string; words: number | null; asked: VersionAsk | null; bgOffered: boolean; from: string | null; to: string | null; at: string | null };
export type LongRow = { id: string; kind: "story"; state: "done"; words: number; background: number; notes: number; photos: number; from: string; to: string; at: string };
export type Versions = { zone: string; through: string | null; range: { min: number; max: number } | null; rows: (VersionRow | LongRow)[] };
export type VersionView = VersionRow & { blocks: StoryBlock[] };

/** "6,240" */
export const fmt = (n: number) => n.toLocaleString("en-US");
/** "about 27 minutes to read", never under "about 1 minute": words at 230 a minute */
export const minutesToRead = (n: number) => { const m = Math.max(1, Math.round(n / 230)); return m === 1 ? "about 1 minute to read" : `about ${m} minutes to read`; };
/** The readout rounds to 10 under 200, to 50 under 1,000 and to 100 above, and stays inside the range */
const unitOf = (n: number) => (n < 200 ? 10 : n < 1000 ? 50 : 100);
export function roundWords(n: number, r: { min: number; max: number }): number {
  const u = unitOf(n);
  let x = Math.round(n / u) * u;
  if (x > r.max) x = Math.floor(r.max / u) * u;
  if (x < r.min) x = Math.ceil(r.min / u) * u;
  return Math.min(r.max, Math.max(r.min, x));
}
/** The slider runs 0 to 1000 on a log scale from the range's least to its most */
export const SLIDER_MAX = 1000;
export const wordsAt = (p: number, r: { min: number; max: number }) => roundWords(Math.exp(Math.log(r.min) + (p / SLIDER_MAX) * (Math.log(r.max) - Math.log(r.min))), r);
export const placeOf = (w: number, r: { min: number; max: number }) => (r.max <= r.min ? 0 : Math.round(((Math.log(w) - Math.log(r.min)) / (Math.log(r.max) - Math.log(r.min))) * SLIDER_MAX));
/** Where the slider starts: a fifth of the long story, at least 150, inside the range */
export const startWords = (longWords: number, r: { min: number; max: number }) => roundWords(Math.min(r.max, Math.max(150, longWords / 5)), r);
export const readoutLine = (n: number) => `About ${fmt(n)} words · ${minutesToRead(n)}`;

const zoneParts = (iso: string, zone: string) => Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).formatToParts(new Date(iso)).map((p) => [p.type, p.value]));
/** "Sat Jan 2", in the trip's own zone */
export const toldDay = (iso: string, zone: string) => { const p = zoneParts(iso, zone); return `${p.weekday} ${p.month} ${p.day}`; };
/** "Sat Jan 2, 9:40 AM", in the trip's own zone */
export const toldAt = (iso: string, zone: string) => { const p = zoneParts(iso, zone); return `${p.weekday} ${p.month} ${p.day}, ${p.hour}:${p.minute} ${p.dayPeriod}`; };
/** "Dec 31" */
export const monthDay = (d: string) => `${month(d)} ${dayNum(d)}`;

/** "Everything Scout found · 6,240 words · about 27 minutes to read" */
export const longLine = (r: LongRow) => `Everything Scout found · ${fmt(r.words)} words · ${minutesToRead(r.words)}`;
/** "412 words · lively · told Sat Jan 2 ›" */
export const versionLine = (r: VersionRow, zone: string) => `${fmt(r.words || 0)} words · ${r.asked?.voice || "plain"} · told ${r.at ? toldDay(r.at, zone) : ""} ›`;
export const allVersions = (n: number) => `All versions (${n})`;
export const writingVersion = (n: number) => `Scout is writing about ${fmt(n)} words…`;
/** "Asked for about 400 words, lively, with background" (background named only when the long story held some) */
export const askedLine = (a: VersionAsk, bgOffered: boolean) => `Asked for about ${fmt(a.words)} words, ${a.voice}${bgOffered ? (a.background ? ", with background" : ", without background") : ""}`;
/** The list's two lines for a row (plan 2e) */
export function rowLines(r: VersionRow | LongRow, zone: string): [string, string | null] {
  if (r.kind === "story") {
    const from = [r.notes ? (r.notes === 1 ? "1 note" : `${fmt(r.notes)} notes`) : "", r.photos ? (r.photos === 1 ? "1 photo" : `${fmt(r.photos)} photos`) : ""].filter(Boolean).join(" and ");
    return [longLine(r), [span(r.from, r.to), from ? `from ${from}` : "", r.at ? `told ${toldDay(r.at, zone)}` : ""].filter(Boolean).join(" · ")];
  }
  if (r.state === "writing") return [writingVersion(r.asked?.words || 0), null];
  // (one that failed still says what was asked and when: "Asked for about 80 words, plain, with background · Sat Jan 2, 11:59 AM")
  if (r.state === "couldnt") return [W.versionCouldnt, [r.asked ? askedLine(r.asked, r.bgOffered) : "", r.at ? toldAt(r.at, zone) : ""].filter(Boolean).join(" · ") || null];
  return [`${fmt(r.words || 0)} words · ${minutesToRead(r.words || 0)}`, [r.asked ? askedLine(r.asked, r.bgOffered) : "", r.from && r.to ? span(r.from, r.to) : "", r.at ? `told ${toldAt(r.at, zone)}` : ""].filter(Boolean).join(" · ")];
}
/** "This version ends Dec 31. The story now goes to Jan 2." */
export const endsLine = (to: string, through: string) => `This version ends ${monthDay(to)}. The story now goes to ${monthDay(through)}.`;
export const againTo = (through: string) => `Tell it again to ${monthDay(through)}`;

/** Which version this phone had open, by story: a version's id, or "story" for the long story */
const OPEN_KEY = (id: string) => `wander:story-open:${id}`;
export const rememberedOpen = (id: string): string | null => { try { return localStorage.getItem(OPEN_KEY(id)); } catch { return null; } };
export const rememberOpen = (id: string, which: string) => { try { localStorage.setItem(OPEN_KEY(id), which); } catch { /* the page works without it */ } };

const at12 = (d: string) => new Date(`${d}T12:00:00Z`);
const month = (d: string) => at12(d).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
const dayNum = (d: string) => at12(d).getUTCDate();
/** "Dec 26", "Dec 26 to 29", "Dec 30 to Jan 2" */
export function span(from: string, to: string): string {
  if (!to || from === to) return `${month(from)} ${dayNum(from)}`;
  return month(from) === month(to) && from.slice(0, 4) === to.slice(0, 4) ? `${month(from)} ${dayNum(from)} to ${dayNum(to)}` : `${month(from)} ${dayNum(from)} to ${month(to)} ${dayNum(to)}`;
}
/** "Tuesday, Dec 29" */
export const longDay = (d: string) => `${at12(d).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" })}, ${month(d)} ${dayNum(d)}`;
/** "Backroads'" and "Trailways'", "Jo's" */
export const possessive = (name: string) => (/s$/i.test(name) ? `${name}'` : `${name}'s`);

/** The Notes row's line under "Scout's story of your trip ›" (2.8): telling, more days, changed, told, never told */
export function rowLine(r: StoryRow | null): string {
  const s = r?.story;
  if (!s) return W.rowNever;
  if (s.status === "writing") return W.rowTelling;
  const told = s.toldThrough ? `Told through ${longDay(s.toldThrough)}.` : null;
  if (told && s.more?.days) return `${told} ${s.more.days === 1 ? "1 more day is over." : `${s.more.days} more days are over.`}`;
  if (s.changed) return W.rowChanged;
  return told || W.rowNever;
}

/** The page's lines, each by the plan's words */
/** How long the telling of these days takes, said as it measured in the paid runs of Jan 1 2027: four days, about seven
 *  minutes; never under four */
export const tellMinutes = (t: { from: string; to: string }) => {
  const days = Math.round((Date.parse(`${t.to}T00:00:00Z`) - Date.parse(`${t.from}T00:00:00Z`)) / 86_400_000) + 1;
  return Math.max(4, Math.round(days * 1.75));
};
export const tellingLine = (t: { from: string; to: string }) => (t.from === t.to ? `Scout is telling ${span(t.from, t.to)} now.` : `Scout is telling ${span(t.from, t.to)} now. It takes about ${tellMinutes(t)} minutes. You can leave and come back.`);
export const stoppedLine = (t: { from: string; to: string }) => `Scout stopped partway through ${span(t.from, t.to)}.`;
export const couldntLine = (s: { from: string; to: string }) => `Scout couldn't tell ${span(s.from, s.to)} this time. The rest of your story is as it was.`;
export const moreLine = (n: number) => (n === 1 ? "1 more day is over since Scout told this." : `${n} more days are over since Scout told this.`);
export const dayNotesWords = (n: number) => (n === 1 ? "Your note from this day ›" : `Your ${n} notes from this day ›`);

/** Once, at the story's foot, small: what Scout told it from (2.8), and, with background showing, whose those
 *  sentences are (2.14 e). "Scout told this from the plan, Trailways' days, your 11 notes and 18 of your 22 photos. Every
 *  sentence comes from one of those. The other 4 photos are still in Photos." (A line under each stretch broke a
 *  whole trip's story five times: the real telling, notes 7.) */
export function toldLine(t: Told, background: boolean): string {
  const parts = ["the plan"];
  if (t.tour && t.tourName) parts.push(`${possessive(t.tourName)} days`);
  if (t.notes) parts.push(t.notes === 1 ? "your note" : `your ${t.notes} notes`);
  if (t.photosIn) parts.push(t.photosIn === t.photosAll ? (t.photosIn === 1 ? "your photo" : `your ${t.photosIn} photos`) : `${t.photosIn} of your ${t.photosAll} photos`);
  const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
  const own = background && t.background;
  const out = [`Scout told this from ${list}.`, own ? "Every sentence about your days comes from one of those." : "Every sentence comes from one of those."];
  if (own) out.push(W.ownKnowledge);
  const rest = t.photosAll - t.photosIn;
  if (rest > 0) out.push(t.photosIn ? (rest === 1 ? "The other photo is still in Photos." : `The other ${rest} photos are still in Photos.`) : (rest === 1 ? "Your photo is still in Photos." : `Your ${rest} photos are still in Photos.`));
  return out.join(" ");
}
/** What the whole story on screen was told from: its stretches' counts, added. `ownAt` is false when every stretch
 *  reads its short telling, which holds none of Scout's own knowledge */
export function toldAll(v: StoryView, voice: Voice, len: number): { told: Told; ownAt: boolean } | null {
  const all: Told = { notes: 0, photosIn: 0, photosAll: 0, tour: false, tourName: null, sheet: false, background: false };
  let any = false, ownAt = false;
  for (const s of v.stretches) {
    const tel = tellingOf(s, voice);
    if (!tel.blocks.length || !tel.told) continue;
    any = true;
    all.notes += tel.told.notes; all.photosIn += tel.told.photosIn; all.photosAll += tel.told.photosAll;
    if (tel.told.tour && tel.told.tourName) { all.tour = true; all.tourName = all.tourName || tel.told.tourName; }
    all.sheet = all.sheet || tel.told.sheet;
    if (tel.told.background && (len > 2 || !tel.short)) { all.background = true; ownAt = true; }
  }
  return any ? { told: all, ownAt } : null;
}

// ── The dials ──
export type Stop = 1 | 2 | 3 | 4 | 5;
export type PhotoMode = "one" | "scout" | "every";
export type Voice = "plain" | "lively";
export type Dials = { len: Stop; photos: PhotoMode; bg: boolean; voice: Voice };
export const DIALS: Dials = { len: 3, photos: "scout", bg: true, voice: "plain" };
const DIALS_KEY = "wander:story-dials";
/** The person's dials, kept on this phone (a phone that refuses storage opens at the plan's defaults) */
export function storedDials(): Dials {
  try {
    const x = JSON.parse(localStorage.getItem(DIALS_KEY) || "null");
    if (!x || typeof x !== "object") return DIALS;
    return {
      len: [1, 2, 3, 4, 5].includes(x.len) ? x.len : DIALS.len,
      photos: ["one", "scout", "every"].includes(x.photos) ? x.photos : DIALS.photos,
      bg: typeof x.bg === "boolean" ? x.bg : DIALS.bg,
      voice: x.voice === "lively" ? "lively" : "plain",
    };
  } catch { return DIALS; }
}
export const keepDials = (d: Dials) => { try { localStorage.setItem(DIALS_KEY, JSON.stringify(d)); } catch { /* the page works without it */ } };

// ── One stretch as the page lays it out ──
/** The telling a stretch reads in a voice: the lively one when it has one, else the plain one */
export function tellingOf(s: Stretch, voice: Voice): { blocks: StoryBlock[]; short: StoryBlock[] | null; told: Told | null; lively: boolean } {
  const l = s.lively;
  if (voice === "lively" && l && l.state !== "writing" && l.blocks && l.blocks.length) return { blocks: l.blocks, short: l.short ?? null, told: l.told ?? null, lively: true };
  return { blocks: s.blocks, short: s.short, told: s.told, lively: false };
}
/** A photo block's ids in each photo mode */
export type PhotoItem = { k: "ph"; scout: string[]; every: string[]; one: string[]; tail?: boolean };
export type ParaItem = { k: "p"; sents: Sent[] };
export type Day = { date: string; heading: string; photo: string | null; items: (ParaItem | PhotoItem)[]; short: Sent[] };

const timeOf = (p: { takenAt: string | null } | undefined) => (p?.takenAt ? Date.parse(p.takenAt) : null);
/**
 * The stretch's days for the page: each day's paragraphs and photo blocks, each photo block holding its ids for each
 * photo mode, and the day's sentences of the short telling. Every photo: a photo the telling left out goes, by its time,
 * into the block nearest in time on its day (a day the cut removed counts as the day before), or after the day's last
 * paragraph when it has no time or no block. One a day: the day's own `photo`, in the block that holds it under Every
 * photo; a day with none shows none. (The sample's forPage, ported.)
 */
export function daysOf(blocks: StoryBlock[], short: StoryBlock[] | null, photosAll: (StoryPhoto & { date: string })[]): Day[] {
  const byId = new Map<string, StoryPhoto>();
  for (const p of photosAll) byId.set(p.id, p);
  const days: Day[] = [];
  let cur: Day | null = null;
  const used = new Set<string>();
  for (const b of blocks) {
    if (b.type === "day") { cur = { date: b.date, heading: b.heading, photo: b.photo, items: [], short: [] }; days.push(cur); continue; }
    if (!cur) continue;
    if (b.type === "para") cur.items.push({ k: "p", sents: b.sents });
    else {
      const ids = b.photos.map((p) => { if (!byId.has(p.id)) byId.set(p.id, p); used.add(p.id); return p.id; });
      cur.items.push({ k: "ph", scout: ids, every: [...ids], one: [] });
    }
  }
  const holder = (date: string) => { let h: Day | null = null; for (const d of days) if (d.date <= date) h = d; return h; };
  for (const p of photosAll.filter((x) => !used.has(x.id))) {
    const d = holder(p.date);
    if (!d) continue;
    const tp = timeOf(p);
    let best: PhotoItem | null = null, gap = Infinity;
    if (tp != null) for (const x of d.items) if (x.k === "ph") for (const id of x.scout) { const ti = timeOf(byId.get(id)); if (ti != null && Math.abs(ti - tp) < gap) { gap = Math.abs(ti - tp); best = x; } }
    if (!best) {
      best = (d.items.find((x) => x.k === "ph" && x.tail) as PhotoItem | undefined) || null;
      if (!best) {
        best = { k: "ph", scout: [], every: [], one: [], tail: true };
        let at = -1;
        d.items.forEach((x, i) => { if (x.k === "p") at = i; });
        d.items.splice(at + 1, 0, best);
      }
    }
    best.every.push(p.id);
    best.every.sort((a, b) => (timeOf(byId.get(a)) ?? Infinity) - (timeOf(byId.get(b)) ?? Infinity));
  }
  for (const d of days) {
    if (!d.photo) continue;
    const blk = d.items.find((x): x is PhotoItem => x.k === "ph" && x.every.includes(d.photo!));
    if (blk) blk.one = [d.photo];
  }
  let sd: Day | null = null;
  for (const b of short || []) {
    if (b.type === "day") { sd = days.find((d) => d.date === b.date) || null; continue; }
    if (b.type === "para" && sd) sd.short.push(...b.sents);
  }
  return days;
}
/** Every photo the stretch's blocks and photosAll know, by id */
export function photoMap(s: Stretch): Map<string, StoryPhoto & { date?: string }> {
  const m = new Map<string, StoryPhoto & { date?: string }>();
  for (const p of s.photosAll) m.set(p.id, p);
  const add = (bs: StoryBlock[] | null | undefined) => { for (const b of bs || []) if (b.type === "photos") for (const p of b.photos) if (!m.has(p.id)) m.set(p.id, p); };
  add(s.blocks);
  if (s.lively && s.lively.state !== "writing") add(s.lively.blocks);
  return m;
}
/** A photo of the story as the photo viewer takes it (the person's own, never shared from here) */
export const asTripPhoto = (p: StoryPhoto & { date?: string }): TripPhoto => ({
  id: p.id, dayDate: p.date || (p.takenAt || "").slice(0, 10), takenAt: p.takenAt, caption: null, shared: false, authorName: "", mine: true,
  width: p.width, height: p.height, url: p.url, thumbUrl: p.thumbUrl, createdAt: "",
});
/** Is a sentence shown at this stop? In the story, background follows its switch; the short telling has none */
export const shows = (s: Sent, len: number, bg: boolean) => s.lv <= len && (bg || !s.bg);
/** Whether any telling of the story holds background (the switch shows only then) */
export const anyBackground = (v: StoryView) => v.stretches.some((s) => !!s.told?.background || (!!s.lively && s.lively.state !== "writing" && !!s.lively.told?.background));
/** Whether the story holds a lively telling, or one is being told */
export const livelyState = (v: StoryView): "none" | "writing" | "told" => {
  if (v.stretches.some((s) => s.lively?.state === "writing")) return "writing";
  return v.stretches.some((s) => !!s.lively && s.lively.state !== "writing" && !!s.lively.blocks?.length) ? "told" : "none";
};
const dayCount = (from: string, to: string) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000) + 1;
/** The days "more days are over" offers: the server's count, less the days of a stretch Scout couldn't tell with no
 *  earlier telling, which already shows its own "Try again" (the server counts those days again as untold) */
export const moreToTell = (v: StoryView) => (v.more ? Math.max(0, v.more.days - v.stretches.filter((s) => s.state === "couldnt" && !s.blocks.length).reduce((n, s) => n + dayCount(s.from, s.to), 0)) : 0);
/** The page asks again while Scout tells: a run, or a lively run */
export const isTelling = (v: StoryView) => v.status === "writing" || v.stretches.some((s) => s.state === "writing" || s.lively?.state === "writing");
/** No signal, or no answer from Wander's server (the phone's gateway answered for it) */
export const unreachable = (e: any) => !e?.status || [502, 503, 504].includes(e.status) || (typeof navigator !== "undefined" && navigator.onLine === false);

// ── The server ──
const base = "/trip-summaries";
export const storyRow = (tripId: string) => api.get<StoryRow>(`${base}/trip/${tripId}`, {});
export const startStory = (tripId: string) => api.post<{ id: string; started: boolean; writing?: boolean }>(`${base}/trip/${tripId}`, {});
/** A fresh read every time (the phone asks again every 1.5 s while Scout tells; never a shared copy) */
export const readStory = (id: string) => api.get<StoryView>(`${base}/${id}`, {});
export const tellRest = (id: string) => api.post<{ id: string; started: boolean }>(`${base}/${id}/rest`, {});
export const tellAgain = (id: string, key: string) => api.post<{ id: string; started: boolean }>(`${base}/${id}/again`, { key });
export const tellLively = (id: string) => api.post<{ id: string; started: boolean }>(`${base}/${id}/voice`, { voice: "lively" });
/** Versions (Batch 267): the list, one version, and a new one (each a fresh read, as the story's are) */
export const listVersions = (id: string) => api.get<Versions>(`${base}/${id}/tellings`, {});
export const readVersion = (id: string, tid: string) => api.get<VersionView>(`${base}/${id}/tellings/${tid}`, {});
export const startVersion = (id: string, ask: VersionAsk) => api.post<{ id: string; started: boolean; writing?: boolean }>(`${base}/${id}/tellings`, ask);
