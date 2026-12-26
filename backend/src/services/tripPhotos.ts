/**
 * Your own photos, on the day you took them (Oct 15 2026 — Ken: "Yes. Value, delight. Not gimmicks. Go"). Andy comes
 * from Instagram: the trip's own pictures are what it lacked — every photo in Wander came from Google or the city.
 *
 * A photo is its taker's alone until they share it with the trip; shared, all four see it on its day, in "Play the day"
 * and in the trip's story. Only its taker can change or delete it, and deleting removes it for real. Each person's
 * last choice ("share" or not) is remembered as their next default (preferences.photos.share).
 */
import jwt from "jsonwebtoken";
import prisma from "./db.js";
import { FOLLOWER, followedIds } from "./follower.js";

const SECRET = process.env.JWT_SECRET || "dev-secret";
const MAX_FULL = 4 * 1024 * 1024, MAX_THUMB = 400 * 1024;

/** A reaction and a few words, as the list sends them to one viewer (Batch 222). `name`: the person's name in Wander */
export type ReactionView = { emoji: string; name: string; mine: boolean; at: string };
export type WordsView = { id: string; name: string; words: string; at: string; mine: boolean };
/** A crop's box, as parts of the photo's first picture: left, top, right, bottom, each 0 to 1 (Batch 219) */
export type CropBox = { l: number; t: number; r: number; b: number };
export type PhotoView = {
  id: string; dayDate: string; takenAt: string | null; caption: string | null; shared: boolean; authorName: string; mine: boolean;
  width: number | null; height: number | null; url: string; thumbUrl: string; createdAt: string;
  sharedAt: string | null; reactions: ReactionView[]; words: WordsView[];
  /** Batch 219, to the taker only, on a photo they have cropped: the first picture's address, and the box on it now
   *  (null: the whole photo is showing again) */
  original?: { url: string; box: CropBox | null };
};

/** A link to a photo for one viewer, for an <img> (which carries no sign-in) — the same all day. The picture route checks,
 *  every time, that the photo is still the viewer's or still shared (tourist75: a link kept working after its taker made
 *  the photo private again). "original": a cropped photo's first picture, answered to its taker only (Batch 219) */
function linkFor(id: string, size: "full" | "thumb" | "original", viewer: string) {
  const day = Math.floor(Date.now() / 86_400_000) * 86_400;
  return `/api/trip-photos/image/${id}/${size}?t=${jwt.sign({ photo: id, viewer, iat: day }, SECRET, { expiresIn: "2d" })}`;
}
/** A cropped photo's picture changes while its id stays (Batch 219): its addresses carry when, so every phone asks for the
 *  new picture, and the link check above ignores it */
const versionOf = (original: { changedAt: Date } | null | undefined) => (original ? `&v=${original.changedAt.getTime()}` : "");
/** The viewer a link was made for, when it's a good link to this photo */
export function viewerFromLink(id: string, token: string): string | null {
  try { const p = jwt.verify(token, SECRET) as any; return p?.photo === id && typeof p.viewer === "string" ? p.viewer : null; } catch { return null; }
}

/**
 * Whose shared photos on this trip this viewer may see: null for everyone on the trip (every shared photo, as since Oct
 * 15), or, for someone following from home (Batch 221; Ken, Dec 18 2026: "yes to andy and Julie", and "they're only
 * following [Larisa and] me, not the others"), the traveler ids of the people they follow. Throws when it can't be
 * read, so the list and the picture fail closed.
 */
export async function photoAudience(tripId: string, viewer: string): Promise<string[] | null> {
  const m = await prisma.tripMember.findUnique({ where: { tripId_travelerId: { tripId, travelerId: viewer } }, select: { role: true, followsTravelerId: true } });
  if (!m || m.role !== FOLLOWER) return null;
  return m.followsTravelerId ? followedIds(tripId, m.followsTravelerId) : [];
}
/** Each person following the trip from home, and the people they follow (Batch 222: whose reactions reach whom). Throws
 *  when it can't be read, so a list fails closed. */
export type Followers = Map<string, string[]>;
export async function followersOf(tripId: string): Promise<Followers> {
  const rows = await prisma.tripMember.findMany({ where: { tripId, role: FOLLOWER }, select: { travelerId: true, followsTravelerId: true } });
  const out: Followers = new Map();
  for (const f of rows) out.set(f.travelerId, f.followsTravelerId ? await followedIds(tripId, f.followsTravelerId) : []);
  return out;
}

/**
 * May this viewer see this photo? Its taker always; a shared photo, anyone on the trip, and someone following from home
 * when one of the people they follow added it. The one decision, asked by the list and by the picture itself.
 *
 * `by` (Batch 222): and may they see what this person said about it, a reaction or a few words? Only on a shared photo
 * they may see. Ken's ruling of Dec 18 2026, "they're only following [Larisa and] me, not the others", both ways:
 * - someone on the trip hears everyone on the trip; a follower's reaction and name reach only the people that follower
 *   follows (Ken and Larisa), never another traveler;
 * - a follower hears themselves, the people they follow, and another follower who may see this same photo; never
 *   another traveler.
 */
export function maySee(row: { travelerId: string; shared: boolean }, viewer: string, audience: string[] | null, by?: { author: string; followers: Followers }): boolean {
  const photo = row.travelerId === viewer || (row.shared && (audience === null || audience.includes(row.travelerId)));
  if (!photo || !by) return photo;
  if (!row.shared) return false;
  if (by.author === viewer) return true;
  const theyFollow = by.followers.get(by.author);
  if (audience === null) return !theyFollow || theyFollow.includes(viewer);
  return audience.includes(by.author) || (!!theyFollow && theyFollow.includes(row.travelerId));
}

export async function listPhotos(tripId: string, me: string, date?: string | null): Promise<PhotoView[]> {
  const audience = await photoAudience(tripId, me);
  const rows = (await prisma.tripPhoto.findMany({
    where: { tripId, ...(date ? { dayDate: date } : {}), OR: [{ travelerId: me }, { shared: true, ...(audience ? { travelerId: { in: audience } } : {}) }] },
    select: { id: true, dayDate: true, takenAt: true, caption: true, shared: true, authorName: true, travelerId: true, width: true, height: true, createdAt: true, sharedAt: true,
      original: { select: { box: true, changedAt: true } } },
  // (the same decision the picture asks: what the query chose, checked once more by maySee)
  })).filter((r) => maySee(r, me, audience));
  // (Batch 222: what people said about the shared ones, each line asked of the same decision with its author. A photo
  // kept back keeps its rows; they are not sent until it is shared again)
  const shared = rows.filter((r) => r.shared).map((r) => r.id);
  const [reactions, words, followers, members] = shared.length
    ? await Promise.all([
      prisma.tripPhotoReaction.findMany({ where: { photoId: { in: shared } }, select: { photoId: true, travelerId: true, emoji: true, createdAt: true, traveler: { select: { displayName: true } } }, orderBy: { createdAt: "asc" } }),
      prisma.tripPhotoWords.findMany({ where: { photoId: { in: shared } }, select: { id: true, photoId: true, travelerId: true, authorName: true, words: true, createdAt: true }, orderBy: { createdAt: "asc" } }),
      followersOf(tripId),
      prisma.tripMember.findMany({ where: { tripId }, select: { travelerId: true } }),
    ])
    : [[], [], new Map() as Followers, []];
  // (an author with no row on the trip any more is heard by no one but themself: who they were, traveler or follower,
  // can no longer be told, so the rule fails closed. The one reader's finding, Batch 222)
  const onTrip = new Set(members.map((m) => m.travelerId));
  const heard = (r: { travelerId: string; shared: boolean }, author: string) => (author === me || onTrip.has(author)) && maySee(r, me, audience, { author, followers });
  return rows
    // (by the photo's own clock; one without a clock after them, in the order kept — as "Play the day" plays them)
    .sort((a, b) => (a.dayDate + (a.takenAt ? `0${a.takenAt}` : `1${a.createdAt.toISOString()}`)).localeCompare(b.dayDate + (b.takenAt ? `0${b.takenAt}` : `1${b.createdAt.toISOString()}`)))
    .map((r) => ({ id: r.id, dayDate: r.dayDate, takenAt: r.takenAt, caption: r.caption, shared: r.shared, authorName: r.authorName, mine: r.travelerId === me,
      width: r.width, height: r.height, url: linkFor(r.id, "full", me) + versionOf(r.original), thumbUrl: linkFor(r.id, "thumb", me) + versionOf(r.original), createdAt: r.createdAt.toISOString(),
      sharedAt: r.shared && r.sharedAt ? r.sharedAt.toISOString() : null,
      ...(r.travelerId === me && r.original ? { original: { url: linkFor(r.id, "original", me), box: boxOf(r.original.box) } } : {}),
      reactions: reactions.filter((x) => x.photoId === r.id && heard(r, x.travelerId))
        .map((x) => ({ emoji: x.emoji, name: x.traveler.displayName, mine: x.travelerId === me, at: x.createdAt.toISOString() })),
      words: words.filter((x) => x.photoId === r.id && heard(r, x.travelerId))
        .map((x) => ({ id: x.id, name: x.authorName, words: x.words, at: x.createdAt.toISOString(), mine: x.travelerId === me })) }));
}

/**
 * Exactly one emoji (Batch 222): one grapheme, and an RGI emoji. A server whose Unicode is older than the phone's emoji
 * (production runs Node 20; the phone's set is Emoji 15.1) still takes a newer one: one grapheme built only of emoji
 * parts, with a picture, a flag pair or a keycap in it. `rgi`: for the tests of that second path.
 */
const RGI = (() => { try { return new RegExp("^\\p{RGI_Emoji}$", "v"); } catch { return null; } })();
const EMOJI_PARTS = /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|[‍️⃣#*0-9]|[\u{E0020}-\u{E007F}])+$/u;
const graphemes = new Intl.Segmenter("en", { granularity: "grapheme" });
export function oneEmoji(s: unknown, rgi: RegExp | null = RGI): s is string {
  if (typeof s !== "string" || !s || s.length > 40) return false;
  let n = 0;
  for (const _ of graphemes.segment(s)) if (++n > 1) return false;
  if (rgi) return rgi.test(s);
  return EMOJI_PARTS.test(s) && (/\p{Extended_Pictographic}/u.test(s) || /^\p{Regional_Indicator}{2}$/u.test(s) || /^[#*0-9]️?⃣$/u.test(s));
}

/** A shared photo this person may react to or write under: on their trip, and theirs to see. null for anything else
 *  (the routes answer 404, as for an unknown photo) */
async function sharedFor(id: string, me: string): Promise<{ id: string; tripId: string; travelerId: string; role: string | null } | null> {
  if (typeof id !== "string" || !id || id.length > 64) return null;
  const row = await prisma.tripPhoto.findUnique({ where: { id }, select: { id: true, tripId: true, travelerId: true, shared: true } });
  if (!row || !row.shared) return null;
  const member = await prisma.tripMember.findUnique({ where: { tripId_travelerId: { tripId: row.tripId, travelerId: me } }, select: { role: true } });
  if (!member) return null;
  return maySee(row, me, await photoAudience(row.tripId, me)) ? { id: row.id, tripId: row.tripId, travelerId: row.travelerId, role: member.role } : null;
}

/** One reaction a person, a photo, as in Messages: `emoji` puts theirs (a new choice replaces it), null takes it off.
 *  "bad": not exactly one emoji. null: not a photo they may react to. */
export async function reactTo(photoId: string, me: string, emoji: unknown | null): Promise<Touched | "bad" | null> {
  if (emoji !== null && !oneEmoji(emoji)) return "bad";
  const row = await sharedFor(photoId, me);
  if (!row) return null;
  if (emoji === null) await prisma.tripPhotoReaction.deleteMany({ where: { photoId: row.id, travelerId: me } });
  else await prisma.tripPhotoReaction.upsert({ where: { photoId_travelerId: { photoId: row.id, travelerId: me } }, create: { photoId: row.id, travelerId: me, emoji }, update: { emoji, createdAt: new Date() } });
  return { tripId: row.tripId, others: true };
}

/** A few words under a shared photo: up to 280 characters as a person counts them, kept exactly as written. Someone
 *  following from home writes none, whatever route asks. "bad": none, or too long. null: not a photo they may write under. */
export const WORDS_MAX = 280;
export async function addWords(photoId: string, me: string, name: string, words: unknown): Promise<(Touched & { id: string }) | "bad" | null> {
  if (typeof words !== "string" || !words.trim() || Array.from(words).length > WORDS_MAX) return "bad";
  const row = await sharedFor(photoId, me);
  if (!row || row.role === FOLLOWER) return null;
  const w = await prisma.tripPhotoWords.create({ data: { photoId: row.id, travelerId: me, authorName: name, words } });
  return { tripId: row.tripId, others: true, id: w.id };
}
/** Its writer, or the photo's taker, takes words away. null for anyone else, or words not there */
export async function removeWords(wordsId: string, me: string): Promise<Touched | null> {
  if (typeof wordsId !== "string" || !wordsId || wordsId.length > 64) return null;
  const w = await prisma.tripPhotoWords.findUnique({ where: { id: wordsId }, select: { id: true, travelerId: true, photo: { select: { tripId: true, travelerId: true } } } });
  if (!w || (w.travelerId !== me && w.photo.travelerId !== me)) return null;
  await prisma.tripPhotoWords.deleteMany({ where: { id: w.id } });
  return { tripId: w.photo.tripId, others: true };
}

/** When this person last opened Photos ("photos") or last read what is new on their own photos ("news"), by Wander's
 *  clock, kept in their preferences beside the rest (Home's Photos row, Batch 222) */
export const SEEN_KEYS = { photos: "photosSeenAt", news: "photoNewsSeenAt" } as const;
export async function markSeen(me: string, what: unknown): Promise<boolean> {
  if (what !== "photos" && what !== "news") return false;
  const t = await prisma.traveler.findUnique({ where: { id: me }, select: { preferences: true } });
  const prefs = (t?.preferences as any) || {};
  await prisma.traveler.update({ where: { id: me }, data: { preferences: { ...prefs, [SEEN_KEYS[what]]: new Date().toISOString() } } });
  return true;
}
export async function seenOf(me: string): Promise<{ photos: string | null; news: string | null }> {
  const prefs = ((await prisma.traveler.findUnique({ where: { id: me }, select: { preferences: true } }))?.preferences as any) || {};
  const at = (v: unknown) => (typeof v === "string" ? v : null);
  return { photos: at(prefs[SEEN_KEYS.photos]), news: at(prefs[SEEN_KEYS.news]) };
}

const b64 = (s: unknown) => (typeof s === "string" ? Buffer.from(s.replace(/^data:[^,]+,/, ""), "base64") : null);

export async function addPhoto(input: { tripId: string; travelerId: string; authorName: string; image: string; thumb: string; dayDate: string; takenAt?: string | null;
  caption?: string | null; shared?: boolean; width?: number | null; height?: number | null }): Promise<{ id: string } | { error: string }> {
  const image = b64(input.image), thumb = b64(input.thumb);
  if (!image?.length || !thumb?.length) return { error: "That photo didn't come through — try it again." };
  if (image.length > MAX_FULL || thumb.length > MAX_THUMB) return { error: "That photo is too large to keep." };
  // (a JPEG, as the phone makes it — never anything else stored as a photo)
  if (!(image[0] === 0xff && image[1] === 0xd8) || !(thumb[0] === 0xff && thumb[1] === 0xd8)) return { error: "That isn't a photo Wander can keep." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.dayDate)) return { error: "Which day is it from?" };
  const takenAt = typeof input.takenAt === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(input.takenAt) ? input.takenAt.slice(0, 16) : null;
  const row = await prisma.tripPhoto.create({ data: { tripId: input.tripId, travelerId: input.travelerId, authorName: input.authorName, dayDate: input.dayDate, takenAt,
    caption: (input.caption || "").trim().slice(0, 300) || null, shared: input.shared === true, sharedAt: input.shared === true ? new Date() : null, image, thumb,
    width: Number.isFinite(input.width) ? Math.round(input.width!) : null, height: Number.isFinite(input.height) ? Math.round(input.height!) : null } });
  await rememberShare(input.travelerId, input.shared === true);
  return { id: row.id };
}

/** What a change touched: its trip, and whether the others could see it before or after (then their open screens must
 *  catch up at once — tourist77: a day left open kept showing a photo its taker had made private) */
export type Touched = { tripId: string; others: boolean };

/** Share, unshare, or say what it is — its taker only */
export async function changePhoto(id: string, me: string, change: { shared?: boolean; caption?: string | null }): Promise<Touched | null> {
  const row = await prisma.tripPhoto.findFirst({ where: { id, travelerId: me }, select: { id: true, tripId: true, shared: true } });
  if (!row) return null;
  await prisma.tripPhoto.update({ where: { id }, data: {
    // (Batch 222: when it was shared, for Home's "New photos from …": set as it turns shared, cleared as it is kept back)
    ...(typeof change.shared === "boolean" ? { shared: change.shared, ...(change.shared !== row.shared ? { sharedAt: change.shared ? new Date() : null } : {}) } : {}),
    ...(change.caption !== undefined ? { caption: (change.caption || "").trim().slice(0, 300) || null } : {}),
  } });
  // (one photo shared or kept back is about that photo — the box when adding says what new ones do; user-andy1, Oct 16:
  // sharing one in the viewer turned "Share with the trip" on for everything he added after)
  return { tripId: row.tripId, others: row.shared || change.shared === true };
}

/**
 * Share many of your own photos with the trip, or keep them just for you, in one go (Batch 221; Ken, Dec 18 2026: "one,
 * all, or select in a way similar to iPhone photo app selection"). Only the caller's own photos on this trip change; an
 * id that is someone else's or another trip's is left alone and never named back. `changed`: how many actually changed
 * (one already that way is counted in `ids`, not in `changed`). As one photo's change, the default for new ones stays.
 */
export const SHARE_MANY_MAX = 500;
export async function shareMany(tripId: string, me: string, ids: unknown, shared: unknown): Promise<(Touched & { changed: number; ids: string[] }) | { error: string }> {
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > SHARE_MANY_MAX || !ids.every((x) => typeof x === "string" && x.length > 0 && x.length <= 64)) {
    return { error: `Choose between 1 and ${SHARE_MANY_MAX} photos.` };
  }
  if (typeof shared !== "boolean") return { error: "Share them, or keep them just for you?" };
  const asked = [...new Set(ids as string[])];
  const mine = await prisma.tripPhoto.findMany({ where: { id: { in: asked }, tripId, travelerId: me }, select: { id: true } });
  const own = mine.map((r) => r.id);
  const r = own.length ? await prisma.tripPhoto.updateMany({ where: { id: { in: own }, tripId, travelerId: me, shared: !shared }, data: { shared, sharedAt: shared ? new Date() : null } }) : { count: 0 };
  return { tripId, others: r.count > 0, changed: r.count, ids: own };
}

/** Gone for real — its taker only */
export async function deletePhoto(id: string, me: string): Promise<Touched | null> {
  const row = await prisma.tripPhoto.findFirst({ where: { id, travelerId: me }, select: { tripId: true, shared: true } });
  if (!row) return null;
  const r = await prisma.tripPhoto.deleteMany({ where: { id, travelerId: me } });
  return r.count === 1 ? { tripId: row.tripId, others: row.shared } : null;
}

/** What Scout is told of the crop, with each traveler's question (routes/chat.ts): Scout's own prompt had no words for it,
 *  and a question about cropping found nothing. Never sent to someone following from home, who cannot crop. */
/** Batch 247: how a traveler makes a collage, for Scout, which cannot make one itself. Never in a follower's prompt. */
export const SCOUT_COLLAGE_LINE = "MAKING A COLLAGE: a traveler can make one picture from 2 to 9 trip photos in Wander. They open Photos, tap \"Select\", choose the photos (their own or anyone's shared ones), tap \"Make a collage\", pick a layout, and tap \"Save\". It becomes their own photo, just for them, until they share it. A day with four or more photos also shows \"This day as a collage\" beside its heading in Photos, once the day is over or after 6 PM. You can't make a collage for them: asked, give these steps.";
/** Batch 248: how a traveler deletes their own photos, one or several, for Scout, which cannot delete one itself. Never in
 *  a follower's prompt. */
export const SCOUT_DELETE_LINE = "DELETING PHOTOS: the person who took a trip photo can delete it from Wander for good. For one, they open the photo, tap \"Delete\", then \"Delete for good\". For several, they open Photos, tap \"Select\", choose them, tap \"Delete\", then \"Delete for good\". Someone else's chosen photo stays. A deleted photo can't be brought back. You can't delete photos for them: asked, give these steps.";
/** Batch 252: how a traveler sends trip photos or puts them in their iPhone's Photos, for Scout, which can do neither.
 *  Never in a follower's prompt. */
export const SCOUT_SEND_LINE = "SENDING OR SAVING PHOTOS: a traveler can send trip photos to someone, or put them in their iPhone's Photos. For one, they open the photo and tap the send button at the top, the square with an arrow rising out of it, then choose Messages, Mail or \"Save Image\". For several (up to 20), they open Photos, tap \"Select\", choose them, and tap \"Send or save\". On someone else's shared photo, \"Save to my Photos\" does the same. You can't send or save a photo for them: asked, give these steps.";
export const SCOUT_CROP_LINE ="CROPPING A PHOTO: the person who took a trip photo can crop it in Wander. They open the photo, tap \"Crop\", drag a side or a corner of the box, and tap \"Save\". The whole first picture is always kept: tapping \"Crop\" again shows it, with \"Back to the whole photo\" to put it back. Only the person who took a photo can crop it, and you can't crop one for them: asked, give these steps.";

/**
 * A crop, by the photo's taker (Batch 219; Ken, Dec 17 2026: "Can you add simple crops function to all photos to pull in
 * from sides and corners instead of just each corner individually"). The phone cuts the box out of the photo's first
 * picture and sends the new picture, its small copy and the box. The photo stays the same photo: id, day, caption, who
 * sees it, reactions and words. Its first picture is kept the first time, inside the database itself, and never
 * overwritten (CLAUDE.md §6: the original always kept). A box that is the whole photo puts the first picture back.
 * "bad": not a picture Wander can keep, or not a box. null: not this person's photo (the route answers as for an unknown
 * one).
 */
export async function cropPhoto(id: string, me: string, input: { image?: unknown; thumb?: unknown; width?: unknown; height?: unknown; box?: unknown }): Promise<Touched | "bad" | null> {
  if (typeof id !== "string" || !id || id.length > 64) return null;
  const row = await prisma.tripPhoto.findFirst({ where: { id, travelerId: me }, select: { id: true, tripId: true, shared: true } });
  if (!row) return null;
  const box = boxOf(input.box);
  if (!box) return "bad";
  if (isWholeBox(box)) return wholePhoto(id, me);
  const image = b64(input.image), thumb = b64(input.thumb);
  if (!image?.length || !thumb?.length || image.length > MAX_FULL || thumb.length > MAX_THUMB) return "bad";
  if (!(image[0] === 0xff && image[1] === 0xd8) || !(thumb[0] === 0xff && thumb[1] === 0xd8)) return "bad";
  const size = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 && v < 100_000 ? Math.round(v) : null);
  try {
    await prisma.$transaction([
      // (the first picture is copied inside the database, before the new one goes in: kept at the first crop, and a crop
      // after that only moves the box. Times as UTC, as Wander keeps them)
      prisma.$executeRaw`INSERT INTO trip_photo_originals (photo_id, image, thumb, width, height, box, created_at, changed_at)
        SELECT id, image, thumb, width, height, ${JSON.stringify(box)}::jsonb, now() at time zone 'utc', now() at time zone 'utc' FROM trip_photos WHERE id = ${id}
        ON CONFLICT (photo_id) DO UPDATE SET box = EXCLUDED.box, changed_at = EXCLUDED.changed_at`,
      prisma.tripPhoto.update({ where: { id }, data: { image, thumb, width: size(input.width), height: size(input.height) } }),
    ]);
  } catch { return null; }   // (deleted meanwhile)
  return { tripId: row.tripId, others: row.shared };
}

/** "Back to the whole photo": the first picture back on the photo, by its taker; it stays kept. A photo never cropped, or
 *  already whole, is left as it is. null: not this person's photo. */
export async function wholePhoto(id: string, me: string): Promise<Touched | null> {
  if (typeof id !== "string" || !id || id.length > 64) return null;
  const row = await prisma.tripPhoto.findFirst({ where: { id, travelerId: me }, select: { id: true, tripId: true, shared: true, original: { select: { box: true } } } });
  if (!row) return null;
  if (!row.original || row.original.box === null) return { tripId: row.tripId, others: false };
  await prisma.$transaction([
    prisma.$executeRaw`UPDATE trip_photos AS p SET image = o.image, thumb = o.thumb, width = o.width, height = o.height
      FROM trip_photo_originals AS o WHERE o.photo_id = p.id AND p.id = ${id}`,
    prisma.$executeRaw`UPDATE trip_photo_originals SET box = NULL, changed_at = now() at time zone 'utc' WHERE photo_id = ${id}`,
  ]);
  return { tripId: row.tripId, others: row.shared };
}

/** A box as the phone sends it: four numbers from 0 to 1, left of right and top above bottom, at least a hundredth across.
 *  Kept to four places. null for anything else (and for the database's "no box") */
export function boxOf(v: unknown): CropBox | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const { l, t, r, b } = v as Record<string, unknown>;
  const n = [l, t, r, b];
  if (!n.every((x) => typeof x === "number" && Number.isFinite(x) && x >= 0 && x <= 1)) return null;
  const [L, T, R, B] = (n as number[]).map((x) => Math.round(x * 10_000) / 10_000);
  return R - L >= 0.01 && B - T >= 0.01 ? { l: L, t: T, r: R, b: B } : null;
}
const isWholeBox = (x: CropBox) => x.l <= 0.001 && x.t <= 0.001 && x.r >= 0.999 && x.b >= 0.999;

/** Each person's last choice, offered as their next default */
async function rememberShare(travelerId: string, share: boolean) {
  const t = await prisma.traveler.findUnique({ where: { id: travelerId }, select: { preferences: true } });
  const prefs = (t?.preferences as any) || {};
  if (prefs.photos?.share === share) return;
  await prisma.traveler.update({ where: { id: travelerId }, data: { preferences: { ...prefs, photos: { ...(prefs.photos || {}), share } } } });
}
export async function shareDefault(travelerId: string): Promise<boolean> {
  const t = await prisma.traveler.findUnique({ where: { id: travelerId }, select: { preferences: true } });
  return ((t?.preferences as any) || {}).photos?.share === true;
}
