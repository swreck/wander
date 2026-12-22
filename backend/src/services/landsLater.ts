/**
 * Who on the trip today has not landed yet (Batch 239, the lead's ruling, Dec 21 2026). A dinner kept at 9:00 PM on a
 * person's first day was split among everyone on the trip that day, the tenth person included, whose flight the plan
 * has landing at 11:05 PM: his family was charged for a meal he was in the air for, and the tie that followed came only
 * from that. A payment for today kept with no one named now leaves out each person whose own landing today is later
 * than now; one line says so with the landing time, and one tap (or one word to Scout) counts them.
 *
 * The landing is the plan's own flight line on the person's first day abroad: kind "flight", its words "Land at …",
 * with its hour and its clock, for that person. That is the line Home reads for "was due to land". A person with no
 * such line, or one with no hour, counts as on the trip all day, as before.
 */
import prisma from "./db.js";
import { isFor, nowMinutesOn } from "./planUnderWay.js";

export type Landing = { name: string; time: string; at: string };

const mins = (t: string | null | undefined) => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ""); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const clock = (m: number) => { const h = Math.floor(m / 60), mm = m % 60; return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`; };

/** The people whose first day abroad is `today` and whose plan has them landing later than `now` */
export async function landsLaterToday(tripId: string, people: { name: string; abroadFrom: string }[], today: string, zone: string, now: Date = new Date()): Promise<Landing[]> {
  const first = people.filter((p) => p.abroadFrom.slice(0, 10) === today);
  if (!first.length) return [];
  const flights = await prisma.guideItem.findMany({ where: { tripId, kind: "flight", date: new Date(`${today}T00:00:00.000Z`), time: { not: null } }, select: { title: true, time: true, timeZone: true, forWhom: true } });
  const out: Landing[] = [];
  for (const p of first) {
    const land = flights.find((f) => /^Land at\b/i.test(f.title) && !!f.forWhom && isFor(f, p.name));
    const at = mins(land?.time);
    if (!land || at === null) continue;
    if (nowMinutesOn(today, land.timeZone || zone, now) < at) out.push({ name: p.name, time: land.time!, at: clock(at) });
  }
  return out;
}

/** "Rae lands at 11:05 PM, so isn't counted." / "Rae and Sam land later today (Rae at 9:40 PM, Sam at 11:05 PM), so aren't counted." */
export function landingWords(late: Landing[]): string {
  if (!late.length) return "";
  if (late.length === 1) return `${late[0].name} lands at ${late[0].at}, so isn't counted.`;
  const names = late.map((l) => l.name);
  const said = `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return `${said} land later today (${late.map((l) => `${l.name} at ${l.at}`).join(", ")}), so aren't counted.`;
}
