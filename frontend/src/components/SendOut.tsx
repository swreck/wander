/**
 * Sending one piece of the trip to someone outside the four — the Shigaraki day to Kimiko, a booking to a hotel
 * concierge, the Mashiko timing to Kenji (round 16: the sheet could share a block; Wander could only invite someone
 * into the whole trip). The phone's share sheet (Messages, Mail, WhatsApp), or a copy where there's none. Her words,
 * as she wrote them; the person sending decides who gets it.
 */
import { useState } from "react";
import { sendCopy } from "../lib/tripNotes";
import { clock, tabsDiffer, zoneWords, mapsQueryFor, type voiceFor } from "../lib/guideDisplay";
import type { GuideItem } from "../lib/guideData";
import { isPlanTrip } from "../lib/planTrip";

const longDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });

/** A day as text: her plan in her order, with its times as she wrote them and whose each line is; the bookings that
 *  day; where they sleep. No confirmation numbers — a day goes to friends, not front desks. */
/** Where the night is slept, each hotel named once: two bookings at one hotel (two families) are one line. "(tentative)"
 *  when every booking there is; when only some are, whose ("Hanoi Solis Hotel (tentative for …)"). */
export function sleepNames(stays: { stay: { name: string; tentative?: boolean }; who: string | null }[]): string[] {
  const byName = new Map<string, typeof stays>();
  for (const s of stays) { const k = s.stay.name.trim().replace(/\s+/g, " ").toLowerCase(); byName.set(k, [...(byName.get(k) || []), s]); }
  return [...byName.values()].map((list) => {
    const name = list[0].stay.name.trim();
    const unsure = list.filter((s) => s.stay.tentative);
    if (!unsure.length) return name;
    if (unsure.length === list.length) return `${name} (tentative)`;
    const who = unsure.map((s) => s.who).filter((w): w is string => !!w);
    // (whose, only when every tentative booking says whose: a name beside an unnamed one would read as the only one)
    if (who.length === unsure.length) return `${name} (tentative for ${who.length > 2 ? `${who.slice(0, -1).join(", ")} and ${who[who.length - 1]}` : who.join(" and ")})`;
    return `${name} (${unsure.length === 1 ? "one booking tentative" : "some bookings tentative"})`;
  });
}

/** A line of the day a person sends: one of the plan's lines, or a plan someone added in Wander */
export type SendLine = { item: GuideItem } | { added: { text: string; time?: string | null; addedBy: string } };

/** "Send this day ›" (Batch 232q, Q2): every line the sender's day page shows as theirs, in the page's order: the plan's
 *  timed and untimed lines and the plans people added ("added by Julie"); the booked trains at their times; where they
 *  sleep. The date and the city once (the share sheet is handed no title: it said them twice). A reader walking as a
 *  traveler added "2:30 PM Egg coffee at Cafe Giang" and sent the day: it was left out, and so was the morning's line. */
export function dayMessage({ date, city, lines, sleep, owner, trains = [], tripZone = "Asia/Tokyo", fromPlan = isPlanTrip() }: {
  date: string; city: string; lines: SendLine[]; sleep: string[]; owner: string; tripZone?: string; fromPlan?: boolean;
  trains?: { time: string; text: string }[];
}): string {
  const elsewhere = (i: GuideItem) => !!i.time && !!i.timeZone && i.timeZone !== tripZone;
  const line = (i: GuideItem) => {
    const t = elsewhere(i) ? `${clock(i.time!)} ${zoneWords(i.timeZone!)}` : i.timeText || (i.time ? clock(i.time) : "");
    const who = i.forWhom && !/^everyone$/i.test(i.forWhom) ? ` (${i.forWhom})` : "";
    const doubt = !fromPlan && tabsDiffer(i).length ? " (her tabs differ on this; check before relying on it)" : "";
    return `${t ? `${t}  ` : ""}${i.title}${who}${doubt}`;
  };
  const firstName = (n: string) => n.trim().split(/\s+/)[0] || n;
  // (the page's order; a booked train joins at its time, and a line with no time keeps its place after the one before)
  let carry = "";
  const keyed = [
    ...lines.map((l) => ("item" in l
      ? { key: elsewhere(l.item) ? "99:99" : (carry = l.item.time || carry), text: line(l.item) }
      : { key: (carry = l.added.time || carry), text: `${l.added.time ? `${clock(l.added.time)}  ` : ""}${l.added.text} (added by ${firstName(l.added.addedBy)})` })),
    ...trains.map((t) => ({ key: t.time.padStart(5, "0"), text: `${clock(t.time.padStart(5, "0"))}  ${t.text}` })),
  ];
  const ordered = !trains.length && !lines.some((l) => "item" in l && elsewhere(l.item)) ? keyed : keyed.map((k, n) => ({ ...k, n })).sort((a, b) => a.key.localeCompare(b.key) || a.n - b.n);
  const out = [`${longDay(date)}: ${city}`];
  if (ordered.length) out.push("", ...ordered.map((k) => k.text));
  if (sleep.length) out.push("", `Sleeping at: ${sleep.join(" / ")}`);
  out.push("", fromPlan ? "— from the plan for the trip" : `— from ${owner}'s plan for the trip`);
  return out.join("\n");
}

export function dayText({ date, city, overview, plan, others, sleep, owner, trains = [], tripZone = "Asia/Tokyo", fromPlan = isPlanTrip() }: {
  date: string; city: string; overview: GuideItem[]; plan: GuideItem[]; others: GuideItem[]; sleep: string[]; owner: string;
  tripZone?: string;
  /** a trip built from a plan: its words say "the plan", never a tab or a sheet (S2d) */
  fromPlan?: boolean;
  /** the day's booked trains from the rail sheet ("HH:MM" and its words) — in time order with the rest (Sweep C: Oct 11's
   *  message was only "Sleeping at: Nagoya Marriott"; the 10:36 NOZOMI 22 was left out) */
  trains?: { time: string; text: string }[];
}): string {
  // (a time on another clock says which, and goes last — verify 4: Julie & Andy's "12:00 PM" California take-off sat
  // between the 10:36 AM NOZOMI and the 2:00 PM check-in, read as noon in Japan)
  const elsewhere = (i: GuideItem) => !!i.time && !!i.timeZone && i.timeZone !== tripZone;
  const line = (i: GuideItem) => {
    const t = elsewhere(i) ? `${clock(i.time!)} ${zoneWords(i.timeZone!)}` : i.timeText || (i.time ? clock(i.time) : "");
    const who = i.forWhom && !/^everyone$/i.test(i.forWhom) ? ` (${i.forWhom})` : "";
    // (a time her own tabs dispute never goes out as fact — round 16: "8:00 PM Cafe Ensou" vs her 1:00 lunch)
    const doubt = !fromPlan && tabsDiffer(i).length ? " (her tabs differ on this; check before relying on it)" : "";
    return `${t ? `${t}  ` : ""}${i.title}${who}${doubt}`;
  };
  const out = [`${longDay(date)}: ${city}`];
  if (overview.length) out.push("", ...overview.map((o) => o.title));
  const timed = [...plan, ...others.filter((o) => o.time && ["meal", "tour", "flight", "train", "checkin", "meeting"].includes(o.kind))];
  // (her lines in her order; each train at its time among them — a line with no time keeps its place after the one before)
  let carry = "";
  const keyed = [
    ...timed.map((i) => ({ key: elsewhere(i) ? "99:99" : (carry = i.time || carry), text: line(i) })),
    ...trains.map((t) => ({ key: t.time.padStart(5, "0"), text: `${clock(t.time.padStart(5, "0"))}  ${t.text}` })),
  ];
  const ordered = !trains.length && !timed.some(elsewhere) ? keyed : keyed.map((k, n) => ({ ...k, n })).sort((a, b) => a.key.localeCompare(b.key) || a.n - b.n);
  if (ordered.length) out.push("", ...ordered.map((k) => k.text));
  if (sleep.length) out.push("", `Sleeping at: ${sleep.join(" / ")}`);
  out.push("", fromPlan ? "— from the plan for the trip" : `— from ${owner}'s plan for the trip`);
  return out.join("\n");
}

/** A booking as text, for a concierge or a friend: what, when, where, and its confirmation */
export function bookingText(i: GuideItem, date: string): string {
  const address = (i.detail || "").match(/^Address: (.+)$/m)?.[1];
  return [
    i.title,
    `${longDay(date)}${i.time ? `, ${clock(i.time)}` : ""}`,
    address || i.place || "",
    i.forWhom && !/^everyone$/i.test(i.forWhom) ? `For ${i.forWhom}` : "",
    i.confirmation ? `Confirmation: ${i.confirmation}` : "",
  ].filter(Boolean).join("\n");
}

/** A plan someone added in Wander, sent on its own from its "Share ›" (Batch 232r, Q8): its words, then its day and its
 *  time when it has one. What, when; where is in its words. */
export function addedPlanText(c: { text: string; time?: string | null; place?: { name: string | null; address: string | null } | null }, date: string): string {
  // (a real place chosen for it, Batch 254: its address under the words, so the friend it goes to can find it)
  const at = c.place?.address ? (c.place.name && c.place.name.trim().toLowerCase() !== c.text.trim().toLowerCase() ? `${c.place.name}, ${c.place.address}` : c.place.address) : null;
  return [c.text, ...(at ? [at] : []), `${longDay(date)}${c.time ? `, ${clock(c.time)}` : ""}`].join("\n");
}
/** The place an added plan's words name, by the plan's own rule for a line's "at …" (a tour line's: "Egg coffee at Cafe
 *  Giang" → "Cafe Giang"; "Coffee with the kids" → none; "at the hotel" alone names no place). Batch 232r, Q8. */
export function addedPlanPlace(text: string): string | null {
  return mapsQueryFor({ kind: "tour", title: text, detail: null, place: null } as unknown as GuideItem);
}

/** "Send this day ›" / "Send ›": the share sheet, or "Copied. Paste it into a message." */
export default function SendOut({ label, title, text, className = "" }: { label: string; title: string; text: () => string; className?: string; v?: ReturnType<typeof voiceFor> }) {
  const [said, setSaid] = useState<string | null>(null);
  return (
    <span className={className}>
      <button onClick={async () => {
        const r = await sendCopy(text(), title);
        setSaid(r === "copied" ? "Copied. Paste it into a message." : r === "failed" ? "This phone wouldn't share or copy it. Try again?" : null);
      }} className="inline-flex items-center min-h-[44px] text-sm text-[#514636] underline underline-offset-2">{label}</button>
      {said && <span role="status" className="block text-xs text-[#6b5d4a]">{said}</span>}
    </span>
  );
}
