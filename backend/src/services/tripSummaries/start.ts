/**
 * A new summary asked for, by the screen (routes/tripSummaries.ts POST /trip/:tripId) or by Scout (trip_summary): the
 * choices checked, the summary with the same choices opened (never written twice), or a new one started. A double tap
 * is one summary: the same choices asked while they are being started wait for that one.
 */
import prisma from "../db.js";
import { loadAll, inSpan, startWriting } from "./write.js";
import { readable, statusOf } from "./view.js";

const YMD = /^\d{4}-\d{2}-\d{2}$/;
export const NOT_SENT = "That didn't go through. Try again.";
export const NONE_IN_DAYS = "A summary is written from your notes and photos. You have none in these days.";
export const NO_NOTES = "No notes in these days.";

export type Asked = { spanKind?: unknown; spanCity?: unknown; spanFrom?: unknown; spanTo?: unknown; kind?: unknown; ownWords?: unknown; everything?: unknown };
export type Started = { id: string; created: boolean; title?: string } | { error: string; status: number; none?: boolean };

/** Names compared without case or accents ("Hue" is "Hué") */
export const sameName = (a: string | null | undefined, b: string | null | undefined) => {
  const k = (s: string | null | undefined) => (s || "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
  return !!k(a) && k(a) === k(b);
};

const starting = new Map<string, Promise<Started>>();

export async function openOrWrite(tripId: string, me: string, b: Asked): Promise<Started> {
  const spanKind = ["trip", "city", "day", "days"].includes(b.spanKind as string) ? b.spanKind as string : null;
  const kind = ["facts", "themes", "own"].includes(b.kind as string) ? b.kind as string : null;
  const ownWords = kind === "own" && typeof b.ownWords === "string" ? b.ownWords.trim().slice(0, 500) : null;
  const everything = b.everything === true;
  if (!spanKind || !kind) return { error: NOT_SENT, status: 400 };
  if (kind === "own" && !ownWords) return { error: "Say in a few words what you'd like.", status: 400 };
  const all = await loadAll(tripId, me);
  let spanFrom = "", spanTo = "", spanCity: string | null = null;
  if (spanKind === "trip") { spanFrom = all.days[0] || ""; spanTo = all.days[all.days.length - 1] || ""; }
  else if (spanKind === "city") {
    const asked = typeof b.spanCity === "string" ? b.spanCity : "";
    // (the plan's own spelling of the city, whatever accents the asker used)
    spanCity = all.days.map((d) => all.plan.get(d)?.city || null).find((c) => sameName(c, asked)) || asked.trim() || null;
    const days = all.days.filter((d) => spanCity && all.plan.get(d)?.city === spanCity);
    spanFrom = days[0] || ""; spanTo = days[days.length - 1] || "";
  } else {
    spanFrom = YMD.test(String(b.spanFrom || "")) ? String(b.spanFrom) : "";
    spanTo = spanKind === "day" ? spanFrom : YMD.test(String(b.spanTo || "")) ? String(b.spanTo) : "";
    if (spanFrom && spanTo && spanTo < spanFrom) [spanFrom, spanTo] = [spanTo, spanFrom];
  }
  const span = { spanKind: spanKind as "trip", spanCity, spanFrom, spanTo };
  const m = spanFrom && spanTo ? inSpan(all, span) : null;
  if (!m || (!m.notes.length && !m.photos.length)) return { error: NONE_IN_DAYS, status: 400, none: true };
  if (kind !== "facts" && !m.notes.some((n) => everything || n.source !== "scout-answer")) return { error: NO_NOTES, status: 400, none: true };
  const key = JSON.stringify([me, tripId, spanKind, spanCity, spanKind === "trip" ? "" : spanFrom, spanKind === "trip" || spanKind === "city" ? "" : spanTo, kind, ownWords, everything]);
  const busy = starting.get(key);
  if (busy) return busy;
  const job = (async (): Promise<Started> => {
    const same = await prisma.tripSummary.findFirst({ where: { tripId, travelerId: me, kind, ownWords, everything, spanKind, spanCity,
      ...(spanKind === "trip" || spanKind === "city" ? {} : { spanFrom, spanTo }) }, include: { versions: { orderBy: { number: "asc" } } } });
    if (same) {
      // (one that only ever failed is written again, as its next version)
      const live = same.versions.some((v) => readable(same, v) || ["writing", "stopped"].includes(statusOf(v)));
      if (!live) await startWriting(same, "first");
      await prisma.tripSummary.update({ where: { id: same.id }, data: { openedAt: new Date() } });
      return { id: same.id, created: !live };
    }
    const s = await prisma.tripSummary.create({ data: { tripId, travelerId: me, kind, ownWords, spanKind, spanCity, spanFrom, spanTo, everything } });
    await startWriting(s, "first");
    return { id: s.id, created: true };
  })().catch((e): Started => { console.warn("[trip-summary] start:", e?.message || e); return { error: NOT_SENT, status: 500 }; })
    .finally(() => setTimeout(() => starting.delete(key), 2000));
  starting.set(key, job);
  return job;
}
