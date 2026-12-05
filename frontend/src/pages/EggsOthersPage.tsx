/**
 * What the others see today, for Ken (Dec 5 2026). His words: "Make sure I know exactly when these will show up, because
 * I can't see other people's phones" and "give me a way afterwards to check whether/when they saw eggs. They might not
 * open the app or the app may fail, and both are identifiable reasons they did not see something."
 * Each person on the trip's list: today's story and what happened to it, then their earlier days. The organizer only.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { eggToday } from "../lib/eggs";

type Ev = { kind: string; at: string; reason: string | null };
type Day = { day: string; text: string | null; more?: string | null; events: Ev[] };
// (Ken, Dec 5 2026: "keep only the more button next to each. Even inline")
const More = ({ d }: { d: Day }) => (/^https:\/\//.test(d.more || "")
  ? <> <a href={d.more!} target="_blank" rel="noopener noreferrer" className="font-medium text-[#514636] underline underline-offset-2">More?</a></>
  : null);
type Person = { name: string; joined: boolean; off: boolean; days: Day[]; next: string | null };

const time = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
const date = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

/** What happened to one day's card, in a few words */
export function eggWords(d: Day): string {
  const first = (k: string) => d.events.find((e) => e.kind === k);
  const opened = first("opened"), shown = first("shown"), failed = first("failed");
  if (!opened && !shown) return "Not opened";
  if (!shown) return failed ? `Opened ${time(failed.at)}, no story: ${failed.reason}` : `Opened ${time(opened!.at)}, story not shown`;
  const parts = [`Shown ${time(shown.at)}`];
  if (first("held")) parts.push("held to read");
  if (first("later")) parts.push(first("reshown") ? `back again ${time(first("reshown")!.at)}` : "put off till later");
  if (first("more")) parts.push("opened More");
  if (first("stopped")) parts.push("asked to stop them");
  else if (first("closed") && !first("held")) {
    const secs = Math.round((new Date(first("closed")!.at).getTime() - new Date(shown.at).getTime()) / 1000);
    if (secs <= 2) parts.push("closed at once");
  }
  return parts.join(", ");
}

export default function EggsOthersPage() {
  const navigate = useNavigate();
  const [people, setPeople] = useState<Person[] | null>(null);
  const [err, setErr] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    let tripId: string | null = null; try { tripId = localStorage.getItem("wander:last-trip-id"); } catch { /* none */ }
    if (!tripId) { setErr(true); return; }
    api.get<{ people: Person[] }>(`/eggs/trip/${tripId}/others?today=${eggToday()}`).then((r) => setPeople(r.people || [])).catch(() => setErr(true));
  }, []);
  const today = eggToday();
  return (
    <div className="max-w-2xl mx-auto px-4 pt-4 pb-36">
      <button onClick={() => navigate(-1)} className="min-h-[44px] text-[#6b5d4a]">‹ Back</button>
      <h1 className="text-2xl font-light text-[#3a3128] mt-1">Everyone's WanderMints today</h1>
      <p className="text-sm text-[#6b5d4a] mt-1">Each person's WanderMint, the first time they open Wander each day. Only you see this page.</p>
      {err && <p className="mt-6 text-[#6b5d4a]">This needs a signal. Try again in a moment.</p>}
      {!err && !people && <p className="mt-6 text-[#6b5d4a]">Loading…</p>}
      <ul className="mt-4 space-y-3">
        {people?.map((p) => {
          const t = p.days.find((d) => d.day === today);
          return (
            <li key={p.name} className="rounded-xl bg-white border border-[#e0d8cc] p-4">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-medium text-[#3a3128]">{p.name}</span>
                <span className="text-xs text-[#6b5d4a] text-right">{!p.joined ? "Not in Wander yet" : p.off ? "Asked to stop them" : t ? eggWords(t) : ""}</span>
              </div>
              {t?.text
                ? <p className="text-[15px] text-[#3a3128] mt-1.5 leading-snug">{t.text}<More d={t} /></p>
                : <p className="text-sm text-[#6b5d4a] mt-1.5">{p.next ? `No WanderMint today. The next one is ${date(p.next)}.` : "No more WanderMints on this trip."}</p>}
              {p.days.some((d) => d.day < today) && (
                <button onClick={() => setOpen(open === p.name ? null : p.name)} className="mt-2 min-h-[36px] text-sm text-[#6b5d4a] underline underline-offset-2">
                  {open === p.name ? "Hide earlier days" : "Earlier days"}
                </button>
              )}
              {open === p.name && (
                <ul className="mt-1 divide-y divide-[#f0ebe3]">
                  {p.days.filter((d) => d.day < today).map((d) => (
                    <li key={d.day} className="py-2">
                      <div className="text-xs text-[#6b5d4a]">{date(d.day)} · {eggWords(d)}</div>
                      {d.text && <p className="text-sm text-[#3a3128] mt-0.5">{d.text}<More d={d} /></p>}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
