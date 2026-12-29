/**
 * The ways into a trip summary (Batch 259, plan 3.6 D). Nothing new on Home.
 *  - Notes, above the notes, in place of the old promise line: "Write a summary of your trip ›" and what it is, or, once
 *    one is written, "Your trip summary ›" and when it was written or what is new since.
 *  - Photos, one quiet row after the last photo: "A summary of your trip, with these photos ›".
 * Each goes to the summary opened last when there is one, else to the first screen of choices. With no signal the row
 * still shows and opens the choices.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { listSummaries, whenWords, type SummaryRow } from "../../lib/tripSummaries";

const plural = (n: number, w: string) => `${n} new ${w}${n === 1 ? "" : "s"}`;
function sinceWords(s: SummaryRow): string {
  const a = s.changed?.added;
  if (s.changed?.changed) return "Your notes or photos have changed since it was written.";
  if (a && (a.notes || a.photos)) return `${[a.notes ? plural(a.notes, "note") : "", a.photos ? plural(a.photos, "photo") : ""].filter(Boolean).join(" and ")} since it was written.`;
  return s.writtenAt ? `Written ${whenWords(s.writtenAt)}.` : "Scout is writing it.";
}

export default function SummaryWayIn({ tripId, where }: { tripId: string | null; where: "notes" | "photos" }) {
  const navigate = useNavigate();
  const [latest, setLatest] = useState<SummaryRow | null>(null);
  useEffect(() => {
    if (!tripId) return;
    let live = true;
    listSummaries(tripId).then((r) => { if (live) setLatest(r.summaries[0] || null); }).catch(() => { /* the row still opens the choices */ });
    return () => { live = false; };
  }, [tripId]);
  const go = () => navigate(latest ? `/summaries/${latest.id}` : "/summaries");
  if (where === "photos") {
    return (
      <button type="button" data-summary-way-in="photos" onClick={go} className="mt-8 w-full min-h-[48px] text-left text-[15px] text-[#514636] underline underline-offset-2 decoration-[#c8bba8]">
        A summary of your trip, with these photos ›
      </button>
    );
  }
  return (
    <button type="button" data-summary-way-in="notes" onClick={go} className="mb-3 w-full min-h-[56px] text-left rounded-xl bg-white border border-[#e0d8cc] px-3 py-2.5">
      <span className="block text-[16px] font-medium text-[#3a3128]">{latest ? "Your trip summary ›" : "Write a summary of your trip ›"}</span>
      <span className="block text-[14px] leading-snug text-[#6b5d4a] mt-0.5">{latest ? sinceWords(latest) : "From your notes, in your own words, with your photos."}</span>
    </button>
  );
}
