/**
 * The Photos page's rules (Batch 221, Dec 2026; pages/PhotosPage.tsx draws them, backend/tests/photos-page-phone.test.ts
 * checks them). Ken (Dec 18 2026): "Make sharing a flexible feature: one, all, or select in a way similar to iPhone photo
 * app selection from all available photos". Ken (Dec 19 2026): "It's not intended to be a full album, but it is intended
 * to allow sharing. I might want to download other people's photos that are made visible to me into my own photo
 * library. I want to look with joy at what someone else posted about their trip".
 * Pure: no screen, no storage, no request.
 */

export interface PagePhoto { id: string; dayDate: string; takenAt: string | null; createdAt: string; mine: boolean; shared: boolean; authorName: string }

export const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

/** "Sat, Dec 19 · Ho Chi Minh City", as a day's page heads it */
export function dayHeading(date: string, city?: string | null): string {
  const day = new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" });
  return city ? `${day} · ${city}` : day;
}

/** Newest day first; inside a day, the order the day's own row uses (the server's: by the photo's clock) */
export function byDay<T extends PagePhoto>(photos: T[]): { date: string; photos: T[] }[] {
  const days = new Map<string, T[]>();
  for (const p of photos) { const d = days.get(p.dayDate); if (d) d.push(p); else days.set(p.dayDate, [p]); }
  return [...days.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([date, list]) => ({ date, photos: list }));
}

/** The viewer's order from this page: day by day as the page shows them, so a swipe carries on into the next day */
export function pageOrder<T extends PagePhoto>(groups: { photos: T[] }[]): T[] {
  return groups.flatMap((g) => g.photos);
}

/** When a photo was taken, for "newest": its own clock, else when it was kept */
const when = (p: PagePhoto) => `${p.dayDate}|${p.takenAt ? p.takenAt : p.createdAt.slice(0, 16)}`;
/** The newest few, newest first (Home's Photos row) */
export function newestFirst<T extends PagePhoto>(photos: T[], n = 4): T[] {
  return [...photos].sort((a, b) => when(b).localeCompare(when(a))).slice(0, n);
}

/** Save to my Photos: on a shared photo someone else added */
export const canSave = (p: PagePhoto) => !p.mine && p.shared;

/** Batch 247: the words on the viewer's button that hands the photo to the iPhone's share sheet, or null for none.
 *  Someone else's shared photo: "Save to my Photos", as in Batch 221, a follower's view included. One's own photo, shared
 *  or just theirs: "Send or save", since a collage or a cropped photo is in no iPhone's Photos and sending it home is the
 *  point. Never on one's own photo for someone following from home. */
export function sheetWords(p: PagePhoto, following: boolean): string | null {
  if (canSave(p)) return "Save to my Photos";
  return p.mine && !following ? "Send or save" : null;
}

/** What a thumbnail says on its lower edge: another person's first name; "Just me" on my own kept back; nothing on my
 *  own shared one */
export function tileMark(p: PagePhoto): string | null {
  if (!p.mine) return firstName(p.authorName);
  return p.shared ? null : "Just me";
}

export const chosenWords = (n: number) => (n === 0 ? "Tap photos to choose them" : `${n} photo${n === 1 ? "" : "s"} chosen`);
export const doneWords = (n: number, shared: boolean) =>
  shared ? `${n} photo${n === 1 ? "" : "s"} shared with the trip.` : n === 1 ? "1 photo is just yours again." : `${n} photos are just yours again.`;

/** What the select bar offers for what is chosen. Share and Keep act on my own chosen photos only, each off when every
 *  one of them is already that way; another person's shared photo can be chosen only to save it. */
export function barState(photos: PagePhoto[], chosen: Set<string>) {
  const picked = photos.filter((p) => chosen.has(p.id));
  const mine = picked.filter((p) => p.mine);
  const others = picked.filter(canSave);
  const own = photos.filter((p) => p.mine);
  return {
    mine: mine.map((p) => p.id),
    others: others.map((p) => p.id),
    canShare: mine.some((p) => !p.shared),
    canKeep: mine.some((p) => p.shared),
    saveCount: others.length,
    allMine: own.length > 0 && own.every((p) => chosen.has(p.id)),
  };
}

/** Why Share or Keep is grey: every one of my chosen photos is already that way. Null while both can act, or none of
 *  mine is chosen. */
export function alreadyWords(state: { mine: string[]; canShare: boolean; canKeep: boolean }): string | null {
  if (!state.mine.length || (state.canShare && state.canKeep)) return null;
  const which = state.mine.length === 1 ? "The photo you chose is" : "The photos you chose are";
  return state.canShare ? `${which} just for you now.` : `${which} already shared with the trip.`;
}

/** Batch 248: "Delete" on the select bar's count line, and the question it asks in the bar before anything goes. Ken
 *  (Dec 24 2026): "From this spot, can a user delete from wander? There should be a way. Perhaps next to "share," with
 *  confirmation." Only one's own chosen photos go; someone else's chosen photo stays, and the question says so. Never for
 *  someone following from home. */
export function deleteChoice(photos: PagePhoto[], chosen: Set<string>, following: boolean) {
  const picked = following ? [] : photos.filter((p) => chosen.has(p.id));
  const own = picked.filter((p) => p.mine).map((p) => p.id);
  const others = picked.length - own.length;
  const n = own.length;
  const question = !n ? null
    : !others ? (n === 1 ? "Delete this photo from Wander for good?" : `Delete ${n} photos from Wander for good?`)
    : `Delete your ${n === 1 ? "photo" : `${n} photos`} from Wander for good? ${others === 1 ? "The other 1 is not yours and stays." : `The other ${others} are not yours and stay.`}`;
  return { shows: n > 0, own, others, question };
}

/** The bar's line after "Delete for good": how many went, and what did not. bad: it stays until the next try. */
export function deletedWords(gone: number, failed: number): { words: string; bad: boolean } | null {
  const again = "Try again when you have signal.";
  if (!gone && !failed) return null;
  if (!gone) return { words: `That didn't go through. ${again}`, bad: true };
  if (!failed) return { words: gone === 1 ? "Photo deleted." : `${gone} photos deleted.`, bad: false };
  return { words: `${gone} photo${gone === 1 ? "" : "s"} deleted. ${failed} didn't go through. ${again}`, bad: true };
}

/** A delete the server answered, or answered 404 (already gone: deleted on another phone a moment before), counts as
 *  deleted. No answer, or any other answer, does not. */
export const countsAsGone = (ok: boolean, status?: number) => ok || status === 404;

/** Batch 252: what the select bar's "Send or save" hands the iPhone's share sheet. Every chosen photo the person may send,
 *  the viewer's own rule (sheetWords): their own, shared or just theirs, and anyone's shared one; never someone else's
 *  photo that is not shared, and never one's own for someone following from home. In the page's order. More than
 *  SEND_MAX: the tap says TOO_MANY_TO_SEND and nothing else happens. `fetch`: the files the phone gets ready ahead of the
 *  tap, none while more than SEND_MAX are chosen, so a phone never fetches or holds more than SEND_MAX. */
export const SEND_MAX = 20;
export const TOO_MANY_TO_SEND = `Choose ${SEND_MAX} or fewer to send at once.`;
export function sendChoice<T extends PagePhoto>(photos: T[], chosen: Set<string>, following: boolean) {
  const ids = photos.filter((p) => chosen.has(p.id) && sheetWords(p, following) !== null).map((p) => p.id);
  const tooMany = ids.length > SEND_MAX;
  return { ids, count: ids.length, tooMany, fetch: tooMany ? [] : ids };
}

const nextDay = (ymd: string) => new Date(Date.parse(`${ymd}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
/** Batch 252: the days of the trip so far for this person, oldest first: from their own first day on the trip (the day
 *  page's own reading of it, lib/planScreens myDays; the trip's first day when the phone has none) to today by the
 *  trip's clock, never past the trip's last day. None before it begins, and none for someone following from home. */
export function daysSoFar(o: { tripFirst: string; tripLast: string; myFirst: string | null; today: string; following: boolean }): string[] {
  if (o.following || !o.tripFirst || !o.tripLast || !o.today) return [];
  const from = o.myFirst && o.myFirst >= o.tripFirst && o.myFirst <= o.tripLast ? o.myFirst : o.tripFirst;
  const to = o.today < o.tripLast ? o.today : o.tripLast;
  const out: string[] = [];
  for (let d = from; d <= to && out.length < 400; d = nextDay(d)) out.push(d);
  return out;
}

/** Batch 252: the page's rows, newest first. Each day with photos, as byDay gives them, and each day of the trip so far
 *  with none ("empty": its heading, "No photos", and "Add"). A day of the trip so far that has only other people's
 *  photos says "None of yours on this day." (noneOfMine). With no days so far (someone following from home, a trip not
 *  begun) the page is the photo days alone, as it was. */
export function pageDays<T extends PagePhoto>(photos: T[], soFar: string[]): { date: string; photos: T[]; kind: "photos" | "empty"; noneOfMine: boolean }[] {
  const there = new Set(soFar);
  const rows = byDay(photos).map((g) => ({ ...g, kind: "photos" as const, noneOfMine: there.has(g.date) && !g.photos.some((p) => p.mine) }));
  const has = new Set(rows.map((r) => r.date));
  const empty = soFar.filter((d) => !has.has(d)).map((date) => ({ date, photos: [] as T[], kind: "empty" as const, noneOfMine: false }));
  return [...rows, ...empty].sort((a, b) => b.date.localeCompare(a.date));
}

/** Batch 252: the strip of day numbers under the title, oldest at the left: "Dec 14 15 16 … 31 Jan 1 2". The days of the
 *  trip so far for this person, so each pale day has its row with "Add" below (someone who joined late finds the others'
 *  earlier photos on the page, not on the strip). A month word on its first cell and where a month starts; `has`: a
 *  photo of this person's own is on that day. Ken (Dec 26 2026): "to quickly tell me if a date gap exists in case I
 *  forget to save anything". A day that carries only what someone else shared is still a day he added nothing to, so it
 *  stays pale, and its section says "None of yours on this day." None with no days so far. */
export function stripCells(soFar: string[], photos: PagePhoto[]): { date: string; day: string; month: string | null; has: boolean }[] {
  const withPhotos = new Set(photos.filter((p) => p.mine).map((p) => p.dayDate));
  return soFar.map((d, i) => {
    const dt = new Date(`${d}T12:00:00Z`);
    const month = !i || d.slice(8) === "01" ? dt.toLocaleDateString("en-US", { timeZone: "UTC", month: "short" }) : null;
    return { date: d, day: String(dt.getUTCDate()), month, has: withPhotos.has(d) };
  });
}

/** "Select this day": that day's own photos */
export const mineOfDay = (photos: PagePhoto[], date: string) => photos.filter((p) => p.mine && p.dayDate === date).map((p) => p.id);

const namesAnd = (a: string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);
/** Said to Ken and Larisa wherever they share, while someone follows them from home */
export function seenFromHome(names: string[]): string | null {
  if (!names.length) return null;
  return `${namesAnd(names)} ${names.length === 1 ? "sees" : "see"} what you share, from home.`;
}
