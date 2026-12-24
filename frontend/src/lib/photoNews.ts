/**
 * Photos people talk about (Batch 222, Dec 2026): reactions as in the iPhone's Messages, a few words under a photo, Home's
 * Photos row, the evening line, and the follower's morning card. Ken (Dec 18 2026): "Think through real world use cases
 * and the way real humans might allow themselves to be drawn into other people's photos… Think about optimizing for them
 * from home AND [another family] sharing and getting excited about sharing and triggering discussion." And: "Write it. And
 * not just heart. Copy the full flexible emoji options in iPhone iMessage. Other than that all your suggestions."
 * Pure: no screen, no storage, no request (backend/tests/photo-news-phone.test.ts checks them).
 */
import { firstName, type PagePhoto } from "./photosPage";

export type Reaction = { emoji: string; name: string; mine: boolean; at: string };
export type PhotoWords = { id: string; name: string; words: string; at: string; mine: boolean };
export interface NewsPhoto extends PagePhoto { sharedAt?: string | null; reactions?: Reaction[]; words?: PhotoWords[] }

/** Messages' six, in its order */
export const MESSAGES_SIX = ["❤️", "👍", "👎", "😂", "‼️", "❓"];
/** The bar: the six, then this person's three most recent others */
export function barEmoji(recents: string[]): string[] {
  return [...MESSAGES_SIX, ...recents.filter((e) => !MESSAGES_SIX.includes(e)).slice(0, 3)];
}
/** This person's recent others after choosing `emoji`: newest first, three kept, never one of the six */
export function nextRecents(recents: string[], emoji: string): string[] {
  if (MESSAGES_SIX.includes(emoji)) return recents;
  return [emoji, ...recents.filter((e) => e !== emoji)].slice(0, 3);
}

/** Each different emoji once, most used first (a tie: the one chosen first), with its count, and whether mine is it */
export function reactionSummary(reactions: Reaction[]): { emoji: string; count: number; mine: boolean }[] {
  const by = new Map<string, { emoji: string; count: number; mine: boolean; first: number }>();
  reactions.forEach((r, i) => {
    const had = by.get(r.emoji);
    if (had) { had.count++; had.mine ||= r.mine; } else by.set(r.emoji, { emoji: r.emoji, count: 1, mine: r.mine, first: i });
  });
  return [...by.values()].sort((a, b) => b.count - a.count || a.first - b.first).map(({ emoji, count, mine }) => ({ emoji, count, mine }));
}
/** "❤️ 3  😂": a count only above one */
export const summaryWords = (s: { emoji: string; count: number }[]) => s.map((x) => (x.count > 1 ? `${x.emoji} ${x.count}` : x.emoji)).join("  ");
/** A thumbnail's corner, as Messages stacks them on a bubble: at most three different, most used first */
export const pillEmoji = (reactions: Reaction[]) => reactionSummary(reactions).slice(0, 3).map((x) => x.emoji);

/** The full set's search: every emoji whose name holds a word starting with each word typed ("bow" finds "steaming
 *  bowl" and "bow and arrow"). Nothing typed: all of them. */
export function emojiMatch<T extends { n: string }>(list: T[], typed: string): T[] {
  const words = typed.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (!words.length) return list;
  return list.filter((x) => {
    const name = x.n.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    return words.every((w) => name.some((n) => n.startsWith(w)));
  });
}

/** "Mara", "Mara and Ken", "Mara, Ken and Larisa", "Mara, Ken and 2 others" */
export function namesLine(names: string[]): string {
  if (names.length <= 1) return names.join("");
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  if (names.length === 3) return `${names[0]}, ${names[1]} and ${names[2]}`;
  return `${names[0]}, ${names[1]} and ${names.length - 2} others`;
}

/** When a photo became new to the others: when it was shared, else when it was added */
const sharedWhen = (p: NewsPhoto) => p.sharedAt || p.createdAt;
const takenWhen = (p: NewsPhoto) => `${p.dayDate}|${p.takenAt || p.createdAt.slice(0, 16)}`;
/** Others' shared photos since this person last opened Photos: the latest shared first (shared together: the later
 *  taken first). `seenAt` null: they never have, so all of them. */
export function newFromOthers<T extends NewsPhoto>(photos: T[], seenAt: string | null): T[] {
  const since = seenAt ? Date.parse(seenAt) : -Infinity;
  return photos.filter((p) => !p.mine && p.shared && Date.parse(sharedWhen(p)) > since)
    .sort((a, b) => Date.parse(sharedWhen(b)) - Date.parse(sharedWhen(a)) || takenWhen(b).localeCompare(takenWhen(a)));
}

/** A reaction or words by someone else on my shared photos since I last looked, newest first */
export type NewsItem = { photoId: string; name: string; text: string; at: string };
export function newsOnMine(photos: NewsPhoto[], seenAt: string | null): NewsItem[] {
  const since = seenAt ? Date.parse(seenAt) : -Infinity;
  const out: NewsItem[] = [];
  for (const p of photos) {
    if (!p.mine || !p.shared) continue;
    for (const r of p.reactions || []) if (!r.mine && Date.parse(r.at) > since) out.push({ photoId: p.id, name: firstName(r.name), text: `${firstName(r.name)} ${r.emoji}`, at: r.at });
    for (const w of p.words || []) if (!w.mine && Date.parse(w.at) > since) out.push({ photoId: p.id, name: firstName(w.name), text: `${firstName(w.name)}: ${firstWords(w.words)}`, at: w.at });
  }
  return out.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}
export const newsWords = (items: NewsItem[]) => items.slice(0, 3).map((n) => n.text).join(" · ");
/** The first words of what someone wrote, cut at a word with "…" when longer than `n` characters */
export function firstWords(text: string, n = 28): string {
  const t = text.trim().replace(/\s+/g, " ");
  if (Array.from(t).length <= n) return t;
  const cut = Array.from(t).slice(0, n).join("");
  const at = cut.lastIndexOf(" ");
  return `${(at > 8 ? cut.slice(0, at) : cut).replace(/[\s,;:.]+$/, "")}…`;
}

export const PLAIN_LINE = "Everyone's shared photos, and yours, by day";
export type HomeRow =
  | { form: "new"; title: string; day: string; thumbs: NewsPhoto[] }
  | { form: "news"; title: string; line: string; open: string }
  | { form: "plain"; title: string; line: string };
/** Home's Photos row for someone on the trip, the first form that is true; null while there is no photo they may see */
export function homeRow<T extends NewsPhoto>(photos: T[], seen: { photos: string | null; news: string | null }): HomeRow | null {
  if (!photos.length) return null;
  const fresh = newFromOthers(photos, seen.photos);
  if (fresh.length) {
    const names: string[] = [];
    for (const p of fresh) { const n = firstName(p.authorName); if (!names.includes(n)) names.push(n); }
    return { form: "new", title: `New photos from ${namesLine(names)}`, day: fresh[0].dayDate, thumbs: fresh.slice(0, 4) };
  }
  const news = newsOnMine(photos, seen.news);
  if (news.length) return { form: "news", title: "On your photos", line: newsWords(news), open: news[0].photoId };
  return { form: "plain", title: "Photos", line: PLAIN_LINE };
}

/** Today's photos that are just mine, of all of mine today */
export function eveningCount(photos: PagePhoto[], today: string): { n: number; total: number; ids: string[] } {
  const mine = photos.filter((p) => p.mine && p.dayDate === today);
  const ids = mine.filter((p) => !p.shared).map((p) => p.id);
  return { n: ids.length, total: mine.length, ids };
}
export function eveningWords(n: number, total: number): string {
  if (n === total) return n === 1 ? "Today's photo is just yours." : `Today's ${n} photos are just yours.`;
  return n === 1 ? "1 of today's photos is just yours." : `${n} of today's photos are just yours.`;
}
export const homeEveningWords = (n: number) => `${n === 1 ? "1 of today's photos is" : `${n} of today's photos are`} just yours. Share some?`;
/** From 8 PM in the trip's time, while there are some, until they answer for today */
export const eveningDue = (hour: number, n: number, answered: boolean) => hour >= 20 && n > 0 && !answered;
export const EVENING_KEY = (date: string) => `wander:photos-evening:${date}`;

/** The follower's morning card: today's photos once today has any, else yesterday's; up to four, in the day's order */
export function followerCard<T extends PagePhoto>(photos: T[], today: string, yesterday: string): { when: "Today" | "Yesterday"; date: string; photos: T[] } | null {
  for (const [when, date] of [["Today", today], ["Yesterday", yesterday]] as const) {
    const day = photos.filter((p) => p.dayDate === date);
    if (day.length) return { when, date, photos: day.slice(0, 4) };
  }
  return null;
}
